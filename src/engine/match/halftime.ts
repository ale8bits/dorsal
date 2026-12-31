import { MATCHDAY } from '../../config/matchday.ts';
import { ROLE_OF } from '../../config/roles.ts';
import type { HalftimeId, MatchPlayer, MatchState, Mentality, Side } from '../../types/index.ts';
import { clamp } from '../core/math.ts';

interface Effect { energy?: number; own?: number; trust?: number; coach?: number; mentality?: Mentality }
const everyone = (s: MatchState) => [...s.players, ...s.teams.local.replaced, ...s.teams.visitante.replaced];
/** Goles y asistencias que llevas. */
export const share = (s: MatchState): number => { const p = everyone(s).find((o) => o.id === s.userId); return p ? p.goals + p.assists : 0; };

const guard = (p: MatchPlayer): boolean => ['POR', 'DFC', 'LAT', 'MCD'].includes(ROLE_OF[p.position]);
const conceded = (s: MatchState, side: Side): number => s.teams[side === 'local' ? 'visitante' : 'local'].goals;

/** Lo que dices en el vestuario cambia el segundo tiempo. */
export function answerHalftime(s: MatchState, id: HalftimeId): void {
  const me = s.players.find((p) => p.id === s.userId);
  if (!me || s.phase !== 'descanso' || s.said) return;
  const e: Effect = MATCHDAY.halftime[id];
  s.said = { id, from: guard(me) ? conceded(s, me.side) : share(s) };
  for (const p of s.players) if (p.side === me.side) p.energy = clamp(p.energy + (e.energy ?? 0) + (p === me ? e.own ?? 0 : 0), 0, 100);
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
