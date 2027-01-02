import { MATCHDAY } from '../../config/matchday.ts';
import { ROLE_OF } from '../../config/roles.ts';
import { HALFTIME_GAIN } from '../../config/halftime.ts';
import { HALFTIME_ODDS } from '../../config/teamtalk.ts';
import type { Attributes, HalftimeId, MatchPlayer, MatchState, Mentality, Side } from '../../types/index.ts';
import { clamp } from '../core/math.ts';

interface Effect { energy?: number; own?: number; trust?: number; coach?: number; mentality?: Mentality }
const everyone = (s: MatchState) => [...s.players, ...s.teams.local.replaced, ...s.teams.visitante.replaced];
/** Goles y asistencias que llevas. */
export const share = (s: MatchState): number => { const p = everyone(s).find((o) => o.id === s.userId); return p ? p.goals + p.assists : 0; };

const guard = (p: MatchPlayer): boolean => ['POR', 'DFC', 'LAT', 'MCD'].includes(ROLE_OF[p.position]);
const conceded = (s: MatchState, side: Side): number => s.teams[side === 'local' ? 'visitante' : 'local'].goals;

function lift(skill: Attributes, gains: (Partial<Attributes> | undefined)[]): Attributes {
  const out = { ...skill };
  for (const g of gains) for (const [k, v] of Object.entries(g ?? {})) out[k as keyof Attributes] = clamp(out[k as keyof Attributes] + v, 1, 99);
  return out;
}
/** ¿Cae bien lo que dices? Sale de la semilla: la misma frase en el mismo partido cae siempre igual. */
export function landsWell(s: MatchState, id: HalftimeId): boolean {
  let h = s.seed ^ 0x9e3779b9;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296 < (HALFTIME_ODDS[id] ?? HALFTIME_ODDS.base);
}
/** Al revés y a la mitad. */
const sour = (n = 0): number => (n > 0 ? -Math.ceil(n / 2) : n);
const against = (g: Partial<Attributes> | undefined): Partial<Attributes> | undefined => g && Object.fromEntries(Object.entries(g).map(([k, v]) => [k, sour(v)]));
/** Lo que dices en el vestuario cambia el segundo tiempo, para bien o para mal. */
export function answerHalftime(s: MatchState, id: HalftimeId): void {
  const me = s.players.find((p) => p.id === s.userId);
  if (!me || s.phase !== 'descanso' || s.said) return;
  const ok = landsWell(s, id);
  const base: Effect = (MATCHDAY.halftime as Partial<Record<HalftimeId, Effect>>)[id] ?? MATCHDAY.found;
  const e: Effect = ok ? base : { energy: sour(base.energy), own: sour(base.own), trust: sour(base.trust), coach: sour(base.coach), ...(base.mentality ? { mentality: base.mentality } : {}) };
  s.said = { id, from: guard(me) ? conceded(s, me.side) : share(s), ...(ok ? {} : { bad: true as const }) };
  for (const p of s.players) if (p.side === me.side) p.energy = clamp(p.energy + (e.energy ?? 0) + (p === me ? e.own ?? 0 : 0), 0, 100);
  const all = HALFTIME_GAIN[id];
  const gain = ok ? all : { me: against(all?.me), team: against(all?.team) };
  // Solo para este partido: se cambia la copia de quien juega, no la ficha de nadie.
  for (const p of s.players) if (p.side === me.side) p.skill = lift(p.skill, p === me ? [gain?.me, gain?.team] : [gain?.team]);
  s.userTrust = clamp(s.userTrust + (e.trust ?? 0), 0, 100);
  if (e.mentality) s.teams[me.side].mentality = e.mentality;
  if (s.coach) {
    s.coach.trust = clamp(s.coach.trust + (e.coach ?? 0), 0, 100);
    if (id === 'aceptar') delete s.coach.warned;
  }
}
/** Prometiste aparecer: ¿lo hiciste? null si no prometiste nada. */
export function pledgeKept(s: MatchState): boolean | null {
  if (s.said?.id !== 'promesa') return null;
  const me = everyone(s).find((o) => o.id === s.userId);
  // Quien defiende promete que no entra ni una más.
  return me && guard(me) ? conceded(s, me.side) <= s.said.from : share(s) > s.said.from;
}
