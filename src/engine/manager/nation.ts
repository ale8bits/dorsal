import { BALANCE_CONFIG } from '../../config/balance.ts';
import { MANAGER } from '../../config/manager.ts';
import type { CareerState, Club, DtGoal } from '../../types/index.ts';
import type { Rng } from '../core/rng.ts';
import { groupTable, hasSummerCup, openLeague, openQualifiers, qualified, summerCup } from '../career/national.ts';
import { isNationId } from '../career/world.ts';
import { dt, note, pct } from './core.ts';

const N = MANAGER.nations;
/** ¿Diriges una selección? */
export const isNation = (st: CareerState): boolean => isNationId(dt(st).clubId);
/** Las que se pueden dirigir: las de Europa y América. */
export const coachable = (st: CareerState): Club[] => {
  const ids = [...BALANCE_CONFIG.national.europe, ...BALANCE_CONFIG.national.america];
  return st.clubs.filter((c) => isNationId(c.id) && ids.includes(c.id.slice(4)));
};
/** En una selección no hay contratos ni caja: los jugadores son de sus clubes. */
export function callUp(st: CareerState, club: Club): void {
  dt(st).deals = Object.fromEntries(club.squad.map((q) => [q.id, { wage: 0, until: 9999 }]));
}
/** Las fechas de selecciones del curso: clasificación si en verano hay torneo; si no, Liga de Naciones. */
export function openNation(st: CareerState): void {
  if (!isNation(st)) return;
  if (hasSummerCup(st.season.year)) openQualifiers(st); else openLeague(st);
}
const groupOf = (st: CareerState, competitionId: string): string | undefined => {
  const id = dt(st).clubId;
  return st.season.fixtures.find((f) => f.competitionId === competitionId && f.group && (f.home === id || f.away === id))?.group;
};
/** Tu puesto en el último grupo que juegas, y cuál es. */
export function groupPlace(st: CareerState): { competitionId: string; place: number } {
  const id = dt(st).clubId!;
  const last = st.season.fixtures.findLast((f) => f.group && (f.home === id || f.away === id));
  if (!last) return { competitionId: 'seleccion', place: 0 };
  return { competitionId: last.competitionId, place: groupTable(st, last.competitionId, last.group!).findIndex((r) => r.clubId === id) + 1 };
}
/** Campeón de la Liga de Naciones: el primero del grupo A, el de los mejores. */
export function leagueChampion(st: CareerState): string | null {
  const games = st.season.fixtures.filter((f) => f.competitionId === 'naciones' && f.group === 'A');
  return games.length && games.every((f) => f.score) ? groupTable(st, 'naciones', 'A')[0]!.clubId : null;
}
/** Rondas pasadas en el torneo de verano: salir del grupo es la primera y ganar la final, la última. */
function rounds(st: CareerState): number {
  const id = dt(st).clubId!;
  const cup = summerCup(st.season.year);
  const ties = st.season.fixtures.filter((f) => f.competitionId === cup && !f.group && (f.home === id || f.away === id));
  const last = ties.at(-1);
  const won = last?.score && (last.penalties ?? (last.score[0] > last.score[1] ? last.home : last.away)) === id;
  return ties.length + (won && st.season.fixtures.filter((f) => f.competitionId === cup && f.round === last.round).length === 1 ? 1 : 0);
}
/** Lo que se le pide a una selección según dónde está entre las suyas. */
export function nationGoals(st: CareerState, club: Club): DtGoal[] {
  const make = (id: DtGoal['id'], priority: DtGoal['priority'], target: number, kind: DtGoal['kind'] = 'deportivo'): DtGoal => ({ id, kind, priority, target, now: 0, state: 'abierto' });
  const rank = coachable(st).filter((c) => c.ovr > club.ovr).length + 1;
  const list: DtGoal[] = [];
  if (hasSummerCup(st.season.year)) {
    list.push(make('clasificar', 'critica', 1), make('torneo', rank <= 8 ? 'alta' : 'baja', rank <= 4 ? 2 : 1));
  } else {
    const group = groupOf(st, 'naciones');
    const mates = group ? groupTable(st, 'naciones', group).map((r) => st.clubs.find((c) => c.id === r.clubId)!.ovr) : [];
    const place = mates.filter((o) => o > club.ovr).length + 1;
    list.push(make('grupo', 'critica', Math.min(5, Math.max(1, place + (place > 1 ? 1 : 0)))));
  }
  list.push(make('racha-casa', 'baja', 2, 'aficion'), make('grada', 'baja', MANAGER.goals.fans, 'aficion'));
  return list;
}
export function trackNation(st: CareerState): void {
  const id = dt(st).clubId!;
  for (const g of dt(st).goals) {
    if (g.id === 'clasificar') g.now = qualified(st).includes(id) ? 1 : 0;
    if (g.id === 'torneo') g.now = rounds(st);
    if (g.id === 'grupo') g.now = groupPlace(st).place;
  }
}
/** En verano te llama alguna selección: las que están a tu altura, y mejor la de tu país. Esperan hasta que abra el curso. */
export function callNations(st: CareerState, rng: Rng): void {
  const m = dt(st);
  const last = m.stints.at(-1)?.clubId;
  const fits = coachable(st).filter((c) => c.id !== m.clubId && c.id !== last && c.reputation <= Math.max(N.floor, m.fame + N.reach + (c.id.slice(4) === m.nation ? N.home : 0)));
  const mine = fits.find((c) => c.id.slice(4) === m.nation);
  const rest = fits.filter((c) => c !== mine).map((c) => ({ c, v: c.reputation + rng() * N.noise })).sort((a, b) => b.v - a.v).map((x) => x.c);
  for (const c of [...(mine ? [mine] : []), ...rest].slice(0, m.clubId ? N.calls : N.calls + 1)) {
    m.offers.push({ clubId: c.id, left: 1 });
    note(st, 'oferta', { club: c.identity.name });
  }
}
/** Con el curso en marcha ya han elegido a otro. */
export const closeCalls = (st: CareerState): void => { const m = dt(st); m.offers = m.offers.filter((o) => !isNationId(o.clubId)); };
/** Lo que encajas con una selección. */
export const nationFit = (st: CareerState, club: Club): number => Math.round(pct(60 + (dt(st).fame - club.reputation) * 0.6 + (club.id.slice(4) === dt(st).nation ? 20 : 0)));
