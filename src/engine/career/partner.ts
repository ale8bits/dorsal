import { BONDS } from '../../config/bonds.ts';
import type { CareerState, MatchState, Partner } from '../../types/index.ts';
import { memoryOf } from './memory.ts';
import { clubOf } from './world.ts';

const P = BONDS.partner;
export interface Together { mates: { id: string; name: string }[]; links: string[] }

export const pointsOf = (p: Partner): number => p.games * P.match + p.links * P.link;
/** 0: compañeros sin más; 1–3: cada vez mejor. */
export const levelOf = (p: Partner): number => P.levels.filter((n) => pointsOf(p) >= n).length;

/** Con quién mejor te entiendes de los que siguen en tu equipo. */
export function partnerOf(st: CareerState): Partner | null {
  const { squad } = clubOf(st, st.player.clubId);
  const list = (memoryOf(st).partners ?? []).filter((p) => squad.some((q) => q.id === p.id));
  return list.reduce<Partner | null>((a, b) => (!a || pointsOf(b) > pointsOf(a) ? b : a), null);
}
/** Lo que el partido necesita saber: solo si ya hay química. */
export function partnerFor(st: CareerState): { partner?: { id: string; level: number } } {
  const p = partnerOf(st);
  const level = p ? levelOf(p) : 0;
  return p && level ? { partner: { id: p.id, level } } : {};
}

/** Con quiénes jugaste y qué goles hicisteis a medias. */
export function togetherIn(m: MatchState, userId: string): Together {
  const all = [...m.players, ...m.teams.local.replaced, ...m.teams.visitante.replaced];
  const me = all.find((p) => p.id === userId);
  if (!me || me.enteredAt === null) return { mates: [], links: [] };
  const goals = m.events.filter((e) => e.type === 'gol' && e.side === me.side);
  return {
    mates: all.filter((p) => p.side === me.side && p !== me && p.enteredAt !== null).map((p) => ({ id: p.id, name: p.name })),
    links: goals.flatMap((e) => (e.playerId === userId && e.assistId ? [e.assistId] : e.assistId === userId && e.playerId ? [e.playerId] : [])),
  };
}

const LEVEL_TEXT = ['', '🤝 Con {who} empieza a haber química: ya te busca.', '🤝 {who} y tú os encontráis sin miraros.', '🤝 {who} es tu socio: jugáis de memoria.'];
/** Apunta el partido. En los simulados cuentan los de siempre. Devuelve lo que merece contarse. */
export function playTogether(st: CareerState, live: Together | undefined, minutes: number): string[] {
  if (minutes < 20) return [];
  const { squad } = clubOf(st, st.player.clubId);
  const met = live?.mates ?? squad.filter((q) => q.id !== 'user').sort((a, b) => b.ovr - a.ovr).slice(0, 10);
  const mates = met.filter((x) => squad.some((q) => q.id === x.id));
  const m = memoryOf(st);
  const list = (m.partners ??= []);
  const notes: string[] = [];
  for (const x of mates) {
    let p = list.find((o) => o.id === x.id);
    if (!p) { p = { id: x.id, name: x.name, games: 0, links: 0 }; list.push(p); }
    const before = levelOf(p);
    p.games++;
    p.links += live?.links.filter((id) => id === x.id).length ?? 0;
    if (levelOf(p) > before && partnerOf(st) === p) notes.push(LEVEL_TEXT[levelOf(p)]!.replace('{who}', x.name));
  }
  // Se olvida antes a quien ya no está y con quien menos jugaste.
  if (list.length > P.keep) m.partners = list.sort((a, b) => Number(squad.some((q) => q.id === b.id)) - Number(squad.some((q) => q.id === a.id)) || pointsOf(b) - pointsOf(a)).slice(0, P.keep);
  return notes;
}
