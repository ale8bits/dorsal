import { MATCHDAY } from '../../config/matchday.ts';
import type { MatchState, RefereeStyle, Side } from '../../types/index.ts';

const STYLES = Object.keys(MATCHDAY.referees) as RefereeStyle[];
/** Sale de la semilla del partido: el mismo partido lo pita siempre la misma persona. */
export function refereeOf(seed: number): NonNullable<MatchState['referee']> {
  const n = Math.imul(seed ^ 0x5bd1e995, 0x2c1b3c6d) >>> 0;
  return { style: STYLES[(n >>> 8) % STYLES.length]!, who: (n >>> 13) % 997 };
}
export const whistle = (s: MatchState): (typeof MATCHDAY.referees)[RefereeStyle] => MATCHDAY.referees[s.referee?.style ?? 'normal'];
/** Cuánto pita a `side`: cada quien tiene su vara, y alguno barre para casa. */
export const strictness = (s: MatchState, side: Side): number => { const w = whistle(s); return w.fouls * (s.captain?.mood[side].fouls ?? 1) * (1 + (side === 'local' ? -w.home : w.home)); };
