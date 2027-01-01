import { MANAGER } from '../../config/manager.ts';
import type { CareerState, Club, DtGoal, DtGoalId, GoalKind, GoalPriority } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { CONTINENTAL, standings } from '../career/schedule.ts';
import { TRADE } from '../../config/trade.ts';
import { tidy } from './papers.ts';
import { benches, dice, dt, myClub, note, rankOf } from './core.ts';
import { isNation, nationGoals, trackNation } from './nation.ts';
import { interestOf, priceOf } from './trade.ts';
import { billOf, moneyFor, valueOf } from './finance.ts';

const G = MANAGER.goals;
const between = (rng: () => number, [lo, hi]: readonly [number, number]): number => lo + rng() * (hi - lo);

/** Puesto que la directiva espera en liga: el de su plantilla, con un poco de margen. */
export function targetPlace(st: CareerState, club: Club): number {
  const teams = st.clubs.filter((c) => c.competitionId === club.competitionId).length;
  const rank = rankOf(st, club);
  // Al mejor se le pide ganar; al peor, no quedar último. Quien viene lanzado pide más, y quien está hundido, menos.
  const now = Math.round((club.now?.mood ?? 0) * G.now);
  return rank === 1 ? 1 : clamp(rank + (rank > 2 ? G.slack : 0) - now, rank > 2 ? 2 : 1, teams - 1);
}
const KIND: Record<DtGoalId, GoalKind> = { liga: 'deportivo', copa: 'deportivo', europa: 'deportivo', saldo: 'financiero', masa: 'financiero', jovenes: 'cantera', ventas: 'financiero', estrella: 'deportivo', subir: 'cantera', clasificar: 'deportivo', torneo: 'deportivo', grupo: 'deportivo', 'racha-casa': 'aficion', grada: 'aficion' };
const goal = (id: DtGoalId, priority: GoalPriority, target: number, now = 0, from?: number): DtGoal =>
  ({ id, kind: KIND[id], priority, target, now, ...(from === undefined ? {} : { from }), state: 'abierto' });
const isYoung = (st: CareerState, birth: Club['squad'][number]['birth']): boolean => ageAt(birth, st.date) <= MANAGER.squad.youth;
export const youngsters = (st: CareerState, club: Club) => club.squad.filter((q) => isYoung(st, q.birth));

/** El mejor nivel que puedes traer con lo que hay. */
function reachable(st: CareerState, club: Club): number {
  const cash = dt(st).money.transfers;
  const can = benches(st).filter((c) => c.id !== club.id).flatMap((from) => from.squad.filter((q) => q.ovr >= club.ovr - 3 && priceOf(st, from, q) <= cash * 0.8 && interestOf(st, { q, club: from }) > -8).map((q) => q.ovr)).sort((a, b) => b - a);
  return clamp(can[Math.min(4, can.length - 1)] ?? club.ovr - 2, club.ovr - 3, club.ovr + 4);
}
/** Lo que te pide la directiva este curso, de lo imprescindible a lo que suma. */
export function openGoals(st: CareerState): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club) { m.goals = []; return; }
  if (isNation(st)) { m.goals = nationGoals(st, club); return; }
  const rng = dice(st);
  const rank = rankOf(st, club);
  const plays = (ids: readonly string[]) => st.season.fixtures.some((f) => ids.includes(f.competitionId) && (f.home === club.id || f.away === club.id));
  const list = [goal('liga', 'critica', targetPlace(st, club))];
  if (plays(CONTINENTAL)) list.push(goal('europa', rank <= 2 ? 'alta' : 'media', rank === 1 ? 2 : 1));
  if (plays(['copa'])) list.push(goal('copa', rank <= 2 ? 'media' : 'baja', rank <= 2 ? 2 : 1));
  // Los que gastan de más tienen que recortar; a los demás se les pide no quemar la caja.
  if (rng() < 0.35) list.push(goal('masa', 'media', Math.round(billOf(st) * (1 - between(rng, G.trim))), billOf(st), billOf(st)));
  else list.push(goal('saldo', 'alta', Math.round(Math.max(0, m.money.balance) * 0.9), m.money.balance, m.money.balance));
  const wealth = club.squad.reduce((sum, q) => sum + valueOf(st, q, m.deals[q.id]?.until ?? st.date.year + 2), 0);
  if (rng() < 0.35) list.push(goal('ventas', 'media', tidy(wealth * TRADE.goals.sales)));
  else if (rank <= 4 && rng() < 0.5) list.push(goal('estrella', 'media', reachable(st, club)));
  if (m.academy.kids.length && rng() < 0.45) list.push(goal('subir', 'media', Math.round(between(rng, TRADE.goals.raise))));
  else if (youngsters(st, club).length) list.push(goal('jovenes', rank > 4 ? 'media' : 'baja', Math.round(between(rng, G.youth))));
  const crowd = [goal('racha-casa', 'baja', Math.round(between(rng, G.homeRun))), goal('grada', 'baja', G.fans, Math.round(m.fans))];
  if (rng() < 0.5) crowd.reverse();
  // Quien no juega copas ni tiene chicos recibe las dos de la grada: siempre hay al menos cuatro.
  list.push(...crowd.slice(0, Math.max(1, 4 - list.length)));
  m.goals = list;
}
/** Los que se miden al momento. */
export function trackGoals(st: CareerState): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return;
  if (isNation(st)) trackNation(st);
  for (const g of m.goals) {
    if (g.id === 'liga') g.now = standings(st, club.competitionId).findIndex((r) => r.clubId === club.id) + 1;
    if (g.id === 'saldo') g.now = m.money.balance;
    if (g.id === 'masa') g.now = billOf(st);
    if (g.id === 'grada') g.now = Math.round(m.fans);
    if (g.id === 'racha-casa') g.now = Math.max(g.now, m.homeRun);
    // Estos ya no se pueden perder.
    if (g.state === 'abierto' && ['copa', 'europa', 'torneo', 'jovenes', 'racha-casa', 'ventas', 'estrella', 'subir'].includes(g.id) && g.now >= g.target) { g.state = 'cumplido'; note(st, 'meta-ok', { goal: g.id, target: String(g.target) }); }
  }
}
/** Suma una ronda ganada en copa o en Europa. */
export function wonRound(st: CareerState, competitionId: string): void {
  const id = competitionId === 'copa' ? 'copa' : CONTINENTAL.includes(competitionId) ? 'europa' : null;
  const g = dt(st).goals.find((x) => x.id === id);
  if (g) g.now++;
}
export const reached = (g: DtGoal): boolean => (g.id === 'liga' || g.id === 'masa' || g.id === 'grupo' ? g.now <= g.target : g.now >= g.target);
/** Fin de curso: se dan por cumplidos o fallados. */
export function closeGoals(st: CareerState): DtGoal[] {
  trackGoals(st);
  for (const g of dt(st).goals) if (g.state === 'abierto') g.state = reached(g) ? 'cumplido' : 'fallido';
  return dt(st).goals;
}
/** Lo que pide y ofrece un club, antes de firmar. */
export function outlook(st: CareerState, club: Club) {
  const teams = st.clubs.filter((c) => c.competitionId === club.competitionId).length;
  return { place: targetPlace(st, club), teams, money: moneyFor(st, club) };
}
