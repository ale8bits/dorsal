import { JOURNEY } from '../../config/journey.ts';
import { DEED_NEED, ROLE_OF } from '../../config/roles.ts';
import type { Dare, DareId, MatchState } from '../../types/index.ts';
import { streamRng } from '../core/rng.ts';
import { minuteOf } from './kicks.ts';

const D = JOURNEY.dare;
const me = (s: MatchState) => [...s.players, ...s.teams.local.replaced, ...s.teams.visitante.replaced].find((p) => p.id === s.userId);
function scoreOf(s: MatchState): [number, number] {
  const side = me(s)?.side ?? 'local';
  return [s.teams[side].goals, s.teams[side === 'local' ? 'visitante' : 'local'].goals];
}
/** Lo que se cuenta: goles y pases de gol, o lo propio de quien defiende. */
const part = (s: MatchState, id: DareId): number => { const p = me(s); return !p ? 0 : id === 'para' ? s.flow?.deeds.saves ?? 0 : id === 'roba' ? s.flow?.deeds.steals ?? 0 : p.goals + p.assists; };
const need = (id: DareId): number => (id === 'para' ? DEED_NEED.saves.dare : id === 'roba' ? DEED_NEED.steals.dare : 1);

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
  const role = ROLE_OF[p.position];
  const keeper = role === 'POR';
  const back = keeper || role === 'DFC' || role === 'LAT' || role === 'MCD';
  const own: DareId = keeper ? 'para' : 'roba';
  let id: DareId;
  if (from < 45) id = !back ? 'marca' : s.seed % 2 ? own : 'aguanta';
  else if (lead < 0) id = back ? own : lead === -1 ? 'remonta' : 'brilla';
  else id = lead === 0 ? 'desempata' : lead === 1 ? 'aguanta' : back ? own : 'brilla';
  return { id, from, until: from < 45 ? 45 : 90, state: 'vivo', mine: part(s, id), score };
}
/** Resuelve el reto si ya se sabe. `over`: el partido, o tu parte en él, ha terminado. */
export function checkDare(s: MatchState, d: Dare, over = false): void {
  if (d.state !== 'vivo') return;
  const [mine, other] = scoreOf(s);
  const lead = mine - other;
  const late = over || s.phase === 'final' || (d.until === 45 && (s.half === 2 || s.phase === 'descanso'));
  const done = d.id === 'marca' || d.id === 'para' || d.id === 'roba' ? part(s, d.id) >= d.mine + need(d.id) : d.id === 'remonta' ? lead >= 0 && part(s, d.id) > d.mine
    : late && (d.id === 'desempata' ? lead > 0 : d.id === 'aguanta' ? other === d.score[1] : (me(s)?.rating ?? 0) >= D.rating);
  if (done) d.state = 'hecho';
  else if (late || (d.id === 'aguanta' && other > d.score[1])) d.state = 'fallado';
}
