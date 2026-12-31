import { JOURNEY } from '../../config/journey.ts';
import type { Dare, DareId, MatchState } from '../../types/index.ts';
import { streamRng } from '../core/rng.ts';
import { minuteOf } from './kicks.ts';

const D = JOURNEY.dare;
const me = (s: MatchState) => [...s.players, ...s.teams.local.replaced, ...s.teams.visitante.replaced].find((p) => p.id === s.userId);
function scoreOf(s: MatchState): [number, number] {
  const side = me(s)?.side ?? 'local';
  return [s.teams[side].goals, s.teams[side === 'local' ? 'visitante' : 'local'].goals];
}
const part = (s: MatchState): number => { const p = me(s); return p ? p.goals + p.assists : 0; };

/** Minuto en el que salta el reto de este partido; null si hoy no hay. */
export function dareMinute(s: MatchState): number | null {
  const rng = streamRng(s.seed, 'drama', 31);
  if (rng() >= D.chance || s.pitch.boundary === 'muros') return null;
  const [from, to] = rng() < 0.4 ? D.early : D.late;
  return Math.round(from + rng() * (to - from));
}
/** El reto que pide este momento del partido. */
export function openDare(s: MatchState): Dare | null {
  const p = s.players.find((x) => x.id === s.userId);
  if (!p) return null;
  const from = minuteOf(s);
  const score = scoreOf(s);
  const lead = score[0] - score[1];
  const keeper = p.position === 'POR';
  let id: DareId;
  if (from < 45) id = keeper ? 'aguanta' : 'marca';
  else if (lead < 0) id = lead === -1 && !keeper ? 'remonta' : 'brilla';
  else id = lead === 0 ? 'desempata' : lead === 1 ? 'aguanta' : 'brilla';
  return { id, from, until: from < 45 ? 45 : 90, state: 'vivo', mine: part(s), score };
}
/** Resuelve el reto si ya se sabe. `over`: el partido, o tu parte en él, ha terminado. */
export function checkDare(s: MatchState, d: Dare, over = false): void {
  if (d.state !== 'vivo') return;
  const [mine, other] = scoreOf(s);
  const lead = mine - other;
  const late = over || s.phase === 'final' || (d.until === 45 && (s.half === 2 || s.phase === 'descanso'));
  const done = d.id === 'marca' ? part(s) > d.mine : d.id === 'remonta' ? lead >= 0 && part(s) > d.mine
    : late && (d.id === 'desempata' ? lead > 0 : d.id === 'aguanta' ? other === d.score[1] : (me(s)?.rating ?? 0) >= D.rating);
  if (done) d.state = 'hecho';
  else if (late || (d.id === 'aguanta' && other > d.score[1])) d.state = 'fallado';
}
