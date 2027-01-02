import { MANAGER } from '../../config/manager.ts';
import { TEAM } from '../../config/team.ts';
import type { CareerState, Fixture, MatchState } from '../../types/index.ts';
import { addWeeks } from '../core/calendar.ts';
import type { Rng } from '../core/rng.ts';
import { createMatch } from '../match/setup.ts';
import { closeClubGroups, openClubWorld } from '../career/clubworld.ts';
import { crestOf } from '../../config/giants.ts';
import { simulateScore } from '../career/matchday.ts';
import { liveSheet, simulatedSheet } from '../career/matchsheet.ts';
import { advanceKnockout, CONTINENTAL, currentSlot, fixturesOf, isKnockout, isNational, nextUserFixture, weeksOf } from '../career/schedule.ts';
import { closePhase } from '../career/continental.ts';
import { styleOf, teamSheet } from '../career/squads.ts';
import { isDerby } from '../career/story.ts';
import { clubOf, draw } from '../career/world.ts';
import { boardReview, judgeMatch, verdict } from './board.ts';
import { dice, dt, myClub, note } from './core.ts';
import { growKids } from './academy.ts';
import { turnTrade } from './sales.ts';
import { turnScouts } from './scouts.ts';
import { closeMatch, openWeek, turnPress, worldNews } from './press.ts';
import { crossings } from './papers.ts';
import { windowOf } from './trade.ts';
import { book, gateFor, weeklyFlows } from './finance.ts';
import { trackGoals, wonRound } from './goals.ts';
import { edgeOf, lineupBoost } from './lineup.ts';
import { playedLive, playedSim, turnShape } from './shape.ts';
import { freshCandidates } from './staff.ts';
import { isNation, leagueChampion } from './nation.ts';
import { closeGroups, openTournament } from '../career/national.ts';
import { learn } from './tactics.ts';
import { turnJobs } from './jobs.ts';
import { turnMarket } from './market.ts';
import { countYouth, finishDt, lift, startersOf } from './season.ts';

const TITLE: Record<string, 'copa' | 'continental' | 'europa-league' | 'conference' | 'libertadores' | 'mundial-clubes'> = { copa: 'copa', europa: 'continental', uel: 'europa-league', uecl: 'conference', libertadores: 'libertadores', clubes: 'mundial-clubes' };

/** Nivel de un equipo hoy: en el tuyo cuenta a quién has puesto, cómo están y la pizarra contra ese rival. */
export function levelOf(st: CareerState, clubId: string, rivalId?: string): number {
  const club = clubOf(st, clubId);
  const m = dt(st);
  if (m.clubId !== clubId) return club.ovr;
  const other = rivalId === undefined ? null : clubOf(st, rivalId);
  return club.ovr + lineupBoost(m, club) + (other ? edgeOf(m, club, { ovr: other.ovr, style: styleOf(other) }).total : 0);
}
export const nextDtFixture = (st: CareerState): Fixture | undefined => (dt(st).clubId ? nextUserFixture(st) : undefined);

/** Tu partido, listo para jugarlo llevando a todo el equipo. */
export function dtMatch(st: CareerState, halfSeconds: number, offside: boolean): MatchState | null {
  const f = nextDtFixture(st);
  const mine = dt(st).clubId;
  if (!f || !mine) return null;
  const rng = draw(st, 'match');
  const sheet = (id: string) => teamSheet(st, clubOf(st, id), null, false);
  const m = createMatch({
    official: true, id: `${st.season.year}-${st.season.cursor}`, competitionId: f.competitionId, seed: Math.floor(rng() * 2 ** 31),
    home: sheet(f.home), away: sheet(f.away), street: false, halfSeconds, offside, spicy: isDerby(f.home, f.away),
  });
  m.humans = [f.home === mine ? 'local' : 'visitante'];
  return m;
}
/** Cierra la fecha: todos los partidos, la caja, tus dos medidores y el mercado de banquillos. */
export function settleDt(st: CareerState, live: { match: MatchState; shootout?: 'local' | 'visitante' } | null): void {
  const slot = currentSlot(st);
  if (!slot) return;
  const m = dt(st);
  const mine = nextDtFixture(st);
  const rng = draw(st, 'match');
  const before = { board: m.board, fans: m.fans, money: m.money.balance };
  const club = myClub(st);
  let starters: string[] = [];
  if (mine && club) starters = live ? startersOf(live.match, mine.home === club.id ? 'local' : 'visitante') : teamSheet(st, club, null, false).starters.map((p) => p.id);
  for (const f of fixturesOf(st, slot)) {
    const [h, a] = [levelOf(st, f.home, f.away), levelOf(st, f.away, f.home)];
    f.score = f === mine && live ? [live.match.teams.local.goals, live.match.teams.visitante.goals] : simulateScore(rng, h + crestOf(f.home), a + crestOf(f.away), f === mine ? TEAM.open[m.plan.mentality] : 1);
    if (isKnockout(slot, f) && f.score[0] === f.score[1]) f.penalties = f === mine && live?.shootout ? (live.shootout === 'local' ? f.home : f.away) : rng() < 0.5 + (h - a) * 0.01 ? f.home : f.away;
  }
  const weeks = weeksOf(st, slot);
  if (mine && club) {
    const sheet = live ? liveSheet(live.match) : simulatedSheet(st, mine, { score: mine.score!, minutes: 0, goals: 0, assists: 0, rating: 0, yellow: false, red: false, energy: 100, injured: false, cleanSheet: false }, club.id, 'fuera');
    st.lastReport = { competitionId: mine.competitionId, home: mine.home, away: mine.away, score: mine.score!, penalties: mine.penalties, minutes: 0, goals: 0, assists: 0, rating: null, yellow: false, red: false, ovrBefore: club.ovr, ovrAfter: club.ovr, income: 0, notes: [], sheet };
    judgeMatch(st, mine, slot.kind === 'W');
    const side = mine.home === club.id ? 'local' : 'visitante';
    const sign = Math.sign(mine.score![0] - mine.score![1]) * (side === 'local' ? 1 : -1);
    const who = live ? playedLive(live.match, side) : playedSim(club, starters, sheet, side, sign, rng);
    turnShape(st, who, sheet, side, sign, weeks, dice(st));
    closeMatch(st, mine, sign, who, sheet, side, dice(st));
    countYouth(st, starters);
  }
  else if (club) turnShape(st, null, [], 'local', 0, weeks, dice(st));
  if (club) {
    learn(m, mine !== undefined);
    if (!isNation(st) && m.clock % TEAM.staff.every === TEAM.staff.every - 1) freshCandidates(st, dice(st));
    const cup = slot.kind !== 'L';
    const won3 = mine !== undefined && (mine.home === club.id ? 1 : -1) * (mine.score![0] - mine.score![1]) > 0;
    const won = mine !== undefined && cup && isKnockout(slot, mine) && (mine.penalties ?? (mine.score![0] > mine.score![1] ? mine.home : mine.away)) === club.id;
    if (won) wonRound(st, mine!.competitionId);
    book(st, {
      ...weeklyFlows(st, weeks),
      ...(mine && mine.home === club.id && slot.kind !== 'W' ? { taquilla: gateFor(st, cup) } : {}),
      // Ganar en la fase de liga también paga, aunque menos que pasar una ronda.
      ...(mine?.group && slot.kind === 'E' && won3 ? { premios: m.money.scale * MANAGER.money.europeWin } : {}),
      ...(won ? { premios: m.money.scale * (CONTINENTAL.includes(mine!.competitionId) || mine!.competitionId === 'clubes' ? MANAGER.money.europeRound : MANAGER.money.cupRound) } : {}),
    });
  }
  if (!isNational(slot)) worldNews(st, fixturesOf(st, slot), slot.kind === 'L');
  closeGroups(st, slot);
  closeClubGroups(st, slot);
  const alive = closePhase(st, slot);
  if (club && alive.includes(club.id)) { wonRound(st, st.season.fixtures.findLast((f) => f.home === club.id || f.away === club.id)!.competitionId); note(st, 'pasa'); }
  const champions = slot.kind === 'L' || slot.kind === 'Q' ? [] : advanceKnockout(st, slot);
  if (slot.kind === 'Q' && mine && leagueChampion(st) === club?.id) champions.push(mine.competitionId === 'naciones' ? club!.id : '');
  if (mine && club && champions.includes(club.id)) { lift(st, TITLE[mine.competitionId] ?? 'seleccion', mine.competitionId); book(st, { premios: m.money.scale * MANAGER.money.title }); }
  st.date = addWeeks(st.date, weeks);
  st.season.cursor++;
  m.clock++;
  if (slot.kind === 'L' && club) boardReview(st);
  trackGoals(st);
  m.swing = mine ? { board: m.board - before.board, fans: m.fans - before.fans, money: m.money.balance - before.money } : null;
  turn(st);
  if (m.phase === 'despido') return;
  m.phase = mine ? 'informe' : 'despacho';
}
/** Lo que pasa fuera del campo: banquillos, candidaturas y el veredicto de tu directiva. */
function turn(st: CareerState): void {
  const rng: Rng = dice(st);
  verdict(st, rng);
  turnJobs(st, rng);
  turnMarket(st, rng);
  turnScouts(st, rng);
  if (!isNation(st)) turnTrade(st, rng);
  if (!myClub(st)) return;
  if (!isNation(st)) growKids(st, rng);
  turnPress(st, rng);
  if (!isNation(st) && windowOf(st, st.season.cursor - 1).open && !windowOf(st).open) note(st, 'mercado-cierra');
}

/** Avanza hasta tu próximo partido. Sin equipo, una fecha cada vez: puede llegar una oferta. */
export function advanceDt(st: CareerState): void {
  const m = dt(st);
  const idle = m.clubId === null;
  for (let guard = 0; guard < 60; guard++) {
    const slot = currentSlot(st);
    if (!slot) {
      if (isNation(st) && openTournament(st)) continue;
      if (openClubWorld(st)) continue;
      finishDt(st);
      return;
    }
    // La ventana de invierno no tiene partidos.
    if (slot.kind === 'I') { st.season.cursor++; if (m.clubId && !isNation(st)) { note(st, 'mercado-abre'); crossings(st, dice(st), true); } continue; }
    const next = nextDtFixture(st);
    if (next) { m.phase = 'despacho'; openWeek(st, next, dice(st)); return; }
    settleDt(st, null);
    if (m.phase === 'despido') return;
    m.phase = 'despacho';
    if (idle) return;
  }
}
