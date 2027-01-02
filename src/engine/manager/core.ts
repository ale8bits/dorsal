import { MANAGER } from '../../config/manager.ts';
import type { CareerState, Club, Coach, DtNote, ManagerState, NoteId } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { clubOf, draw, inLeague, isMinor } from '../career/world.ts';

/** La parte de mánager de la partida. Solo se llama cuando la carrera es de ese tipo. */
export function dt(st: CareerState): ManagerState {
  if (!st.manager) throw new Error('Esta carrera no es de mánager');
  return st.manager;
}
export const myClub = (st: CareerState): Club | null => { const id = dt(st).clubId; return id === null ? null : clubOf(st, id); };
/** El azar del mánager va por su flujo: no cambia los resultados. */
export const dice = (st: CareerState): Rng => draw(st, 'market');
/** Clubes con banquillo: los de liga, sin filiales. */
export const benches = (st: CareerState): Club[] => st.clubs.filter((c) => inLeague(c) && !isMinor(c));
export const pct = (v: number): number => clamp(v, 0, 100);
export const nameOf = (st: CareerState, id: string): string => clubOf(st, id).identity.name;

export function note(st: CareerState, id: NoteId, vars: Record<string, string> = {}): void {
  const m = dt(st);
  const item: DtNote = { id, date: { ...st.date }, vars };
  m.notes = [item, ...m.notes].slice(0, MANAGER.notes);
}
/** Lo que el equipo juega cambia con quien lo dirige. */
export function imprint(club: Club, who: Pick<Coach, 'name' | 'style'>): void {
  const rule = MANAGER.styles[who.style];
  club.coachName = who.name;
  club.style = rule.play;
  club.formation = rule.formation;
  club.mentality = rule.mentality;
}
/** Probabilidad de puntuar que se le da a `a` contra `b`, de 0 a 1. */
export const expected = (a: number, b: number, home: boolean | null): number => {
  const B = MANAGER.board;
  return 1 / (1 + Math.exp(-(a - b + (home === null ? 0 : home ? B.homeEdge : -B.homeEdge)) * 2.2 / B.spread));
};
/** Nivel con el que la directiva juzga a un club: el tuyo no baja el listón porque hayas dejado caer la plantilla. */
export function standing(st: CareerState, club: Club): number {
  const level = st.manager?.clubId === club.id ? st.manager.stints.at(-1)?.level : undefined;
  return Math.max(club.ovr, (level ?? club.ovr) - MANAGER.board.slip);
}
/** Puesto que le toca por plantilla en su liga. */
export function rankOf(st: CareerState, club: Club): number {
  const own = standing(st, club);
  return 1 + st.clubs.filter((c) => c.id !== club.id && c.competitionId === club.competitionId && (c.ovr > own || (c.ovr === own && c.id < club.id))).length;
}
