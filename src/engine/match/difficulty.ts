import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { Difficulty, MatchState, Side } from '../../types/index.ts';
import { clamp } from '../core/math.ts';

const D = BALANCE_CONFIG.difficulty;
export const difficultyDelta = (level: Difficulty, tune: number): number => (level === 'auto' ? D.start + tune : D.levels[level]);

/** Sube o baja a los rivales de `side`; los tuyos juegan siempre igual. */
export function applyDifficulty(m: MatchState, side: Side, delta: number): void {
  const rivals = [...m.players.filter((p) => p.side !== side), ...m.teams[side === 'local' ? 'visitante' : 'local'].bench];
  for (const p of rivals) {
    const skill = { ...p.skill };
    for (const key of Object.keys(skill) as (keyof typeof skill)[]) skill[key] = clamp(skill[key] + delta, 15, 99);
    p.skill = skill;
  }
  m.bite = { side: side === 'local' ? 'visitante' : 'local', rate: clamp(1 + delta * D.bitePerPoint, 0.5, 1.6), gloves: delta * D.keeperPerPoint };
}
/** Tras cada partido jugado: si te sobra, sube; si te ahogas, baja. */
export function retune(tune: number, goalDiff: number, rating: number, own = 0): number {
  const ease = clamp(goalDiff, -3, 3) * D.perGoal + clamp(rating - 6.9, -2, 2) * D.perRating + clamp(own - D.usual, 0, 3) * D.perOwn;
  return clamp(tune + ease, -D.maxTune, D.maxTune);
}
