import { MATCHDAY } from '../../config/matchday.ts';
import type { MatchPlayer, MatchState, UserTrack } from '../../types/index.ts';
import { clamp } from '../core/math.ts';

const T = MATCHDAY.track;
export const newTrack = (): UserTrack => ({ cells: Array.from({ length: T.cols * T.rows }, () => 0), shots: [], touches: 0, passes: 0, completed: 0, steals: 0 });
/** Lo tuyo se apunta; lo de los demás, no. */
export const trackOf = (s: MatchState, p: MatchPlayer | undefined): UserTrack | null => (s.track && p && p.id === s.userId ? s.track : null);

/** Por dónde andas mientras se juega. */
export function trackStep(s: MatchState): void {
  if (!s.track || s.phase !== 'en-juego' || s.tick % T.every) return;
  const p = s.players.find((o) => o.id === s.userId);
  if (!p) return;
  const col = clamp(Math.floor((p.pos.x / s.pitch.length + 0.5) * T.cols), 0, T.cols - 1);
  const row = clamp(Math.floor((p.pos.y / s.pitch.width + 0.5) * T.rows), 0, T.rows - 1);
  s.track.cells[row * T.cols + col]!++;
}
/** Cómo acabó tu último tiro. */
export function shotEnded(s: MatchState, result: UserTrack['shots'][number]['result']): void {
  const last = s.track?.shots.at(-1);
  if (last && s.shot?.shooterId === s.userId && last.result !== 'gol') last.result = result;
}
