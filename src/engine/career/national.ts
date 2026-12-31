import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, Club, Fixture, National, Slot, StandingRow } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { knockout, roundRobin, shuffled, tally } from './schedule.ts';
import type { UserRole } from './squads.ts';
import { draw, nationClubId, userOvr } from './world.ts';

const N = BALANCE_CONFIG.national;
export const nationalOf = (st: CareerState): National => (st.national ??= { standing: N.standing, called: false, caps: 0, goals: 0 });
const nation = (st: CareerState) => st.clubs.find((c) => c.id === nationClubId(st.player.nationality));

/** Nivel con el que te ve el seleccionador: tu OVR más lo que hayas hecho con la camiseta. */
const seen = (st: CareerState): number => userOvr(st) + (nationalOf(st).standing - 50) / N.standingPerOvr + st.player.form * 2;

/** La lista se decide al llegar la fecha, no antes. */
export function selection(st: CareerState): boolean {
  const n = nation(st);
  const n0 = nationalOf(st);
  n0.called = n !== undefined && !st.player.injury && seen(st) >= Math.min(BALANCE_CONFIG.season.nationalMinOvr, n.ovr - 4);
  return n0.called;
}
/** Titular si de verdad mejoras lo que hay; si no, a esperar en el banquillo. */
export function nationalRole(st: CareerState): UserRole {
  const n = nation(st);
  if (!n || !nationalOf(st).called) return 'fuera';
  return seen(st) >= n.ovr - 1.5 ? 'titular' : 'banquillo';
}
export function afterCap(st: CareerState, rating: number, goals: number): void {
  const n = nationalOf(st);
  n.caps++;
  n.goals += goals;
  n.standing = clamp(n.standing + (rating - 6.4) * N.perRating + goals * 2, 0, 100);
}

export const hasSummerCup = (year: number): boolean => (year + 1) % 2 === 0;
export const grouped = (competitionId: string, group: string, ids: string[], half: boolean): Fixture[] => {
  const all = roundRobin(competitionId, ids).map((f) => ({ ...f, group }));
  return half ? all.filter((f) => f.round < ids.length) : all;
};
export const summerCup = (year: number): 'mundial' | 'continental' => ((year + 1) % 4 === 2 ? 'mundial' : 'continental');
export const isEuropean = (nationId: string): boolean => N.europe.includes(nationId);
const nations = (st: CareerState): Club[] => st.clubs.filter((c) => c.competitionId === 'seleccion').sort((a, b) => b.ovr - a.ovr || a.id.localeCompare(b.id));
const confederation = (st: CareerState): Club[] => nations(st).filter((c) => isEuropean(c.id.slice(4)) === isEuropean(st.player.nationality));

/** Clasificación a una vuelta en grupos de seis: al Mundial optan todas; al torneo continental, solo las de tu continente. */
export function openQualifiers(st: CareerState): void {
  const rng = draw(st, 'career');
  const near = confederation(st);
  // Las partidas antiguas tienen menos selecciones y mezclan continentes.
  const teams = summerCup(st.season.year) === 'continental' && near.length === 12 ? near : nations(st);
  const groups: string[][] = Array.from({ length: Math.floor(teams.length / 6) }, () => []);
  for (let i = 0; i < teams.length; i += groups.length) shuffled(rng, teams.slice(i, i + groups.length)).forEach((t, k) => groups[k]!.push(t.id));
  groups.forEach((ids, i) => st.season.fixtures.push(...grouped('clasificacion', 'ABCD'[i]!, shuffled(rng, ids), true)));
}

export function groupTable(st: CareerState, competitionId: string, group: string): StandingRow[] {
  const list = st.season.fixtures.filter((f) => f.competitionId === competitionId && f.group === group);
  return tally([...new Set(list.flatMap((f) => [f.home, f.away]))], list);
}
/** Ocho plazas a partes iguales entre los grupos; si no cuadra, entran los mejores siguientes. */
export function qualified(st: CareerState): string[] {
  const names = [...new Set(st.season.fixtures.filter((f) => f.competitionId === 'clasificacion').map((f) => f.group!))];
  const tables = names.map((g) => groupTable(st, 'clasificacion', g));
  if (!tables.length || tables.some((t) => t.length < 6)) return [];
  const direct = Math.floor(8 / tables.length);
  const next = tables.map((t) => t[direct]!).sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst)).slice(0, 8 - direct * tables.length);
  return [...tables.flatMap((t) => t.slice(0, direct)), ...next].map((r) => r.clubId);
}

/** Abre el torneo de verano: dos grupos de cuatro, semifinales y final. false si este año no toca o ya está abierto. */
export function openTournament(st: CareerState): boolean {
  if (!hasSummerCup(st.season.year) || st.season.slots.some((s) => s.kind === 'N')) return false;
  let teams = qualified(st);
  const id = summerCup(st.season.year);
  const near = confederation(st).map((c) => c.id);
  // Partidas antiguas: al continental van las de tu continente y, si no llegan a ocho, alguna invitada.
  if (id === 'continental' && teams.some((t) => !near.includes(t))) teams = [];
  if (teams.length !== 8) teams = [...new Set([...(id === 'continental' ? near : []), ...nations(st).map((c) => c.id)])].slice(0, 8);
  if (teams.length !== 8) return false;
  const rng = draw(st, 'career');
  const mixed = shuffled(rng, teams);
  st.season.fixtures.push(...grouped(id, 'A', mixed.slice(0, 4), true), ...grouped(id, 'B', mixed.slice(4), true));
  st.season.slots.push(...[1, 2, 3, 4, 5].map((round): Slot => ({ kind: 'N', round })));
  return true;
}
/** Tras la tercera jornada, cruza primeros con segundos. */
export function closeGroups(st: CareerState, slot: Slot): void {
  if (slot.kind !== 'N' || slot.round !== 3) return;
  const id = summerCup(st.season.year);
  const [a, b] = [groupTable(st, id, 'A'), groupTable(st, id, 'B')];
  if (a.length < 2 || b.length < 2) return;
  st.season.fixtures.push(...knockout(id, 4, [a[0]!.clubId, b[1]!.clubId, b[0]!.clubId, a[1]!.clubId]));
}
