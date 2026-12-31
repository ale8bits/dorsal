import { PRESS } from '../../config/press.ts';
import type { CareerState, PostId, Scoop, ScoopId } from '../../types/index.ts';
import type { Rng } from '../core/rng.ts';
import { dt } from './core.ts';

/** Una publicación. El texto se elige después, de los que hay para ese tema. */
export function post(st: CareerState, id: PostId, vars: Record<string, string>, rng: Rng): void {
  const { press } = dt(st);
  const [lo, hi] = PRESS.likes;
  press.feed = [{ id, n: Math.floor(rng() * 1000), by: Math.floor(rng() * 1000), likes: Math.round(lo + (hi - lo) * rng() ** 3), date: { ...st.date }, vars }, ...press.feed].slice(0, PRESS.feed);
}
/** Una noticia de los demás. */
export function tell(st: CareerState, id: ScoopId, clubId: string | undefined, vars: Record<string, string>): void {
  const { press } = dt(st);
  const item: Scoop = { id, date: { ...st.date }, vars, ...(clubId ? { clubId } : {}) };
  press.world = [item, ...press.world].slice(0, PRESS.world);
}
interface Result { sign: number; gap: number; rival: string; score: string; best: string | null; worst: string | null; scorer: { name: string; goals: number } | null }
/** La grada opina tras el partido. */
export function crowdTalks(st: CareerState, r: Result, rng: Rng): void {
  const m = dt(st);
  const v = { rival: r.rival, score: r.score };
  post(st, r.sign > 0 ? (r.gap >= PRESS.rout ? 'triunfazo' : 'triunfo') : r.sign < 0 ? (r.gap >= PRESS.rout ? 'desastre' : 'derrota') : 'empate', v, rng);
  if (r.scorer) post(st, 'goleador', { ...v, who: r.scorer.name, n: r.scorer.goals === 1 ? 'un gol' : `${r.scorer.goals} goles` }, rng);
  if (r.sign > 0 && r.best && r.best !== r.scorer?.name) post(st, 'figura', { ...v, who: r.best }, rng);
  if (r.sign < 0 && r.worst && rng() < 0.6) post(st, 'flojo', { ...v, who: r.worst }, rng);
  if (rng() < 0.45) { if (m.fans < 38) post(st, 'dt-fuera', { dt: m.name }, rng); else if (m.fans > 66) post(st, 'dt-dentro', { dt: m.name }, rng); }
}
