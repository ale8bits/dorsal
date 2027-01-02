import { SPEECH, SPEECH_RULES, type SpeechEffect } from '../../config/teamtalk.ts';
import type { AttributeKey, MatchPlayer, MatchState, Side, SpeechId } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { rival, rnd } from './geometry.ts';

const squad = (s: MatchState, side: Side): MatchPlayer[] => s.players.filter((p) => p.side === side && !p.sentOff);
/** Quien peor lo está pasando: a esa persona se le habla a solas. */
export const lowest = (s: MatchState, side: Side): MatchPlayer => squad(s, side).reduce((a, b) => (b.rating < a.rating ? b : a));
export const highest = (s: MatchState, side: Side): MatchPlayer => squad(s, side).reduce((a, b) => (b.rating > a.rating ? b : a));

/** Probabilidad de que la charla caiga bien: cuenta el marcador, cómo juegan y si ya la han oído. */
export function speechOdds(s: MatchState, side: Side, id: SpeechId, recent: readonly SpeechId[] = []): number {
  const lead = Math.sign(s.teams[side].goals - s.teams[rival(side)].goals);
  const men = squad(s, side);
  const mean = men.reduce((n, p) => n + p.rating, 0) / Math.max(1, men.length);
  const [lo, hi] = SPEECH_RULES.limits;
  return clamp(SPEECH[id].odds[1 - lead]! + clamp(mean - 6.2, -1, 1) * SPEECH_RULES.mood - recent.filter((x) => x === id).length * SPEECH_RULES.repeat, lo, hi);
}
const shift = (p: MatchPlayer, gain: SpeechEffect['team']): void => { const skill = { ...p.skill }; for (const [k, v] of Object.entries(gain ?? {}) as [AttributeKey, number][]) skill[k] = clamp(skill[k] + v, 1, 99); p.skill = skill; };
/** El entrenador habla al descanso: cambia lo que queda, para bien o para mal. Solo una vez. */
export function teamTalk(s: MatchState, side: Side, id: SpeechId, recent: readonly SpeechId[] = []): boolean | null {
  if (s.phase !== 'descanso' || s.speech) return null;
  const good = rnd(s) < speechOdds(s, side, id, recent);
  const e = good ? SPEECH[id].good : SPEECH[id].bad;
  const one = lowest(s, side);
  s.speech = { id, side, good, ...(e.one ? { who: one.id } : {}) };
  for (const p of s.players) if (p.side === side) { shift(p, e.team); p.energy = clamp(p.energy + (e.energy ?? 0), 5, 100); }
  if (e.one) shift(one, e.one);
  return good;
}
