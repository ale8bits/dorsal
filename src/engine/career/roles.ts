import { DEED_NEED, DEED_OF, ROLE_OF, ROLES } from '../../config/roles.ts';
import type { CareerState, DeedId, Deeds, DrillType, Focus, MissionId, RoleId, StatLine } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';

export const DEEDS: readonly DeedId[] = ['saves', 'steals', 'made', 'beats'];
export const noDeeds = (): Deeds => ({ saves: 0, steals: 0, made: 0, beats: 0 });
export const roleOf = (st: CareerState): RoleId => ROLE_OF[st.player.position] ?? st.player.archetype;
/** Tu trabajo es que no os marquen. */
export const guards = (role: RoleId): boolean => role === 'POR' || role === 'DFC' || role === 'LAT' || role === 'MCD';
export const trainingOf = (st: CareerState, focus: Focus) => ROLES[roleOf(st)].train[focus];
/** El ejercicio de hoy: si hay varios, se turnan. */
export function drillOf(st: CareerState, focus: Focus): DrillType {
  const { drills } = trainingOf(st, focus);
  return drills[(st.season.year + st.season.cursor) % drills.length]!;
}
/** Cuántas paradas, robos… hacen falta para cumplir algo así; null si no va de contar. */
export function needOf(role: RoleId, id: string): number | null {
  const deed = DEED_OF[id];
  if (!deed) return null;
  const { match } = DEED_NEED[deed];
  return match[role] ?? match.any;
}
/** ¿Hiciste las que pedía? null si no va de contar. */
export function deedDone(role: RoleId, id: string, deeds: Deeds | undefined): boolean | null {
  const need = needOf(role, id);
  return need === null ? null : (deeds?.[DEED_OF[id]!] ?? 0) >= need;
}
/** La misión de esta historia, traída a tu puesto. */
export function missionOf(role: RoleId, id: MissionId, bench: boolean, rng: Rng): MissionId {
  const swap = ROLES[role].missions[id];
  const mine = swap ? swap[Math.floor(rng() * swap.length)]! : id;
  if (!bench) return mine;
  if (needOf(role, mine) !== null || mine === 'candado' || mine === 'muro') return 'nota';
  return mine === 'doble' || mine === 'repertorio' || mine === 'gol' || mine === 'asistencia' ? 'participar' : mine;
}

/** Sorteo de Poisson: cuántas veces pasa algo que de media pasa `mean`. */
export function count(rng: Rng, mean: number, most = 14): number {
  const limit = Math.exp(-mean);
  let k = 0;
  for (let p = rng(); p > limit && k < most; p *= rng()) k++;
  return k;
}
/** Un partido simulado: lo que hiciste de lo tuyo y cuánto te mueve la nota. `gap`: lo que el rival te saca. */
export function simulateDeeds(rng: Rng, role: RoleId, edge: number, gap: number, minutes: number): { deeds: Deeds; rating: number } {
  const { usual, weight } = ROLES[role];
  const deeds = noDeeds();
  let rating = 0;
  for (const id of DEEDS) {
    // Las paradas dependen de cuánto te tiran; el resto, de lo que vales tú.
    const mean = usual[id] * minutes / 90 * (id === 'saves' ? clamp(1 + gap * 0.05, 0.5, 2) : clamp(1 + edge * 0.25, 0.4, 1.6));
    deeds[id] = mean > 0 ? count(rng, mean) : 0;
    rating += (deeds[id] - mean) * (weight[id] ?? 0);
  }
  return { deeds, rating };
}
export function addDeeds(line: StatLine, deeds: Deeds | undefined): void {
  if (!deeds) return;
  line.deeds ??= noDeeds();
  for (const id of DEEDS) line.deeds[id] += deeds[id];
}
