import { liveSheet } from '../engine/career/matchsheet.ts';
import type { CareerState, MatchPlayer, MatchState } from '../types/index.ts';
import { halftimeDue } from './halftime.ts';
import { speechTags } from './teamtalk.ts';

const ICON = { gol: '⚽', amarilla: '🟨', roja: '🟥', cambio: '🔁' } as const;
/** El resumen que separa los dos tiempos: lo que ha pasado, quién destaca y qué puedes hacer. */
export function breakView(st: CareerState, m: MatchState, quick: boolean) {
  const boss = !quick && st.manager !== undefined;
  const card = (p: MatchPlayer) => ({ name: p.name, rating: Math.min(10, p.rating).toFixed(1), side: p.side, energy: Math.round(p.energy), me: p.id === m.userId });
  const men = m.players.filter((p) => !p.sentOff);
  const best = (side: 'local' | 'visitante') => men.filter((p) => p.side === side).reduce((a, b) => (b.rating > a.rating ? b : a));
  const mine = men.find((p) => p.id === m.userId);
  return {
    boss, events: liveSheet(m).filter((e) => e.type !== 'cambio').map((e) => ({ minute: e.minute, side: e.side, icon: ICON[e.type], who: e.who, other: e.type === 'gol' && e.other ? e.other : '' })),
    best: [card(best('local')), card(best('visitante'))] as const, mine: !quick && mine ? { ...card(mine), goals: mine.goals, assists: mine.assists } : null,
    talk: boss ? !m.speech : !quick && halftimeDue(st, m), tags: boss ? speechTags(m) : '', good: m.speech?.good ?? false,
  };
}
export type BreakView = ReturnType<typeof breakView>;
