import { ROLE_OF } from '../config/roles.ts';
import { PLOT_TEXT, PREP_TEXT } from '../data/plots.ts';
import { PLOT_ROLE_TEXT, TRAIN_TEXT, type TrainText } from '../data/roles.ts';
import { guards, needOf, roleOf } from '../engine/career/roles.ts';
import type { CareerState, Deeds, Focus, PlotId, Position, PrepId, RoleId } from '../types/index.ts';

const FOCUSES: readonly Focus[] = ['fisico', 'tecnica', 'tactica', 'balon-parado'];
const isFocus = (id: string): id is Focus => (FOCUSES as readonly string[]).includes(id);
/** Los cuatro entrenamientos de tu puesto. */
export const trainings = (st: CareerState): (TrainText & { id: Focus })[] => FOCUSES.map((id) => ({ id, ...TRAIN_TEXT[roleOf(st)][id] }));
/** Cómo se llama algo que preparas y qué se nota en el partido. */
export function prepText(st: CareerState, id: PrepId): { name: string; gives: string } {
  return isFocus(id) ? TRAIN_TEXT[roleOf(st)][id] : PREP_TEXT[id];
}
/** La historia del partido contada desde tu puesto. */
export const plotText = (st: CareerState, id: PlotId) => ({ ...PLOT_TEXT[id], ...PLOT_ROLE_TEXT[roleOf(st)]?.[id] });
/** Pone el número que toca a tu puesto donde el texto dice {n}. */
export const withNeed = (st: CareerState, id: string, text: string): string => text.replaceAll('{n}', String(needOf(roleOf(st), id) ?? ''));

interface Line { goals: number; assists: number; cleanSheets?: number; deeds?: Deeds | undefined; conceded?: number }
/** Los números que importan en tu puesto, los primeros los tuyos. */
export function roleFacts(position: Position, x: Line): [string, string | number][] {
  const role: RoleId = ROLE_OF[position];
  const n = (v: number | undefined) => v ?? '–';
  const goals: [string, number][] = [['Goles', x.goals], ['Asistencias', x.assists]];
  const back: [string, string | number][] = x.conceded === undefined ? [['Porterías a cero', n(x.cleanSheets)]] : [['Goles encajados', x.conceded]];
  if (role === 'POR') return [['Paradas', n(x.deeds?.saves)], ...back, ...goals.filter(([, v]) => v > 0)];
  if (guards(role)) return [['Robos', n(x.deeds?.steals)], ...back, ...goals];
  if (role === 'EXT') return [...goals, ['Regates', n(x.deeds?.beats)]];
  return role === 'DC' ? goals : [...goals, ['Pases que hacen daño', n(x.deeds?.made)]];
}
