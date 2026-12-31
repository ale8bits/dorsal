import { MANAGER } from '../../config/manager.ts';
import type { CareerState, Fixture, MatchState } from '../../types/index.ts';
import { addWeeks } from '../core/calendar.ts';
import type { Rng } from '../core/rng.ts';
import { createMatch } from '../match/setup.ts';
import { closeClubGroups, openClubWorld } from '../career/clubworld.ts';
import { simulateScore } from '../career/matchday.ts';
import { liveSheet, simulatedSheet } from '../career/matchsheet.ts';
import { advanceKnockout, CONTINENTAL, currentSlot, fixturesOf, isKnockout, isNational, nextUserFixture } from '../career/schedule.ts';
import { teamSheet } from '../career/squads.ts';
import { isDerby } from '../career/story.ts';
import { clubOf, draw } from '../career/world.ts';
import { boardReview, judgeMatch, verdict } from './board.ts';
import { dice, dt, myClub } from './core.ts';
import { book, gateFor, weeklyFlows } from './finance.ts';
import { trackGoals, wonRound } from './goals.ts';
import { turnJobs } from './jobs.ts';
import { turnMarket } from './market.ts';
import { countYouth, finishDt, lift, startersOf } from './season.ts';

const TITLE: Record<string, 'copa' | 'continental' | 'europa-league' | 'conference' | 'libertadores' | 'mundial-clubes'> = { copa: 'copa', europa: 'continental', uel: 'europa-league', uecl: 'conference', libertadores: 'libertadores', clubes: 'mundial-clubes' };

/** Nivel de un equipo hoy: en el tuyo cuenta a quién has puesto. */
export function levelOf(st: CareerState, clubId: string): number {
  const club = clubOf(st, clubId);
  const m = dt(st);
  if (m.clubId !== clubId || !m.picks.length) return club.ovr;
  const mean = (ids: string[]) => ids.reduce((sum, id) => sum + club.squad.find((q) => q.id === id)!.ovr, 0) / ids.length;
  const mine = mean(teamSheet(st, club, null, false).starters.map((p) => p.id));
  const picks = m.picks;
  m.picks = [];
  const usual = mean(teamSheet(st, club, null, false).starters.map((p) => p.id));
  m.picks = picks;
  return club.ovr + mine - usual;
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
  if (!isNational(slot)) for (const f of fixturesOf(st, slot)) {
    const [h, a] = [levelOf(st, f.home), levelOf(st, f.away)];
    f.score = f === mine && live ? [live.match.teams.local.goals, live.match.teams.visitante.goals] : simulateScore(rng, h, a);
    if (isKnockout(slot, f) && f.score[0] === f.score[1]) f.penalties = f === mine && live?.shootout ? (live.shootout === 'local' ? f.home : f.away) : rng() < 0.5 + (h - a) * 0.01 ? f.home : f.away;
  }
  if (mine && club) {
    const sheet = live ? liveSheet(live.match) : simulatedSheet(st, mine, { score: mine.score!, minutes: 0, goals: 0, assists: 0, rating: 0, yellow: false, red: false, energy: 100, injured: false, cleanSheet: false }, club.id, 'fuera');
    st.lastReport = { competitionId: mine.competitionId, home: mine.home, away: mine.away, score: mine.score!, penalties: mine.penalties, minutes: 0, goals: 0, assists: 0, rating: null, yellow: false, red: false, ovrBefore: club.ovr, ovrAfter: club.ovr, income: 0, notes: [], sheet };
    judgeMatch(st, mine, slot.kind === 'W');
    countYouth(st, starters);
  }
  const weeks = slot.kind === 'L' ? 2 : 1;
  if (club) {
    const cup = slot.kind !== 'L';
    const won = mine !== undefined && cup && isKnockout(slot, mine) && (mine.penalties ?? (mine.score![0] > mine.score![1] ? mine.home : mine.away)) === club.id;
    if (won) wonRound(st, mine!.competitionId);
    book(st, {
      ...weeklyFlows(st, weeks),
      ...(mine && mine.home === club.id && slot.kind !== 'W' ? { taquilla: gateFor(st, cup) } : {}),
      ...(won ? { premios: m.money.scale * (CONTINENTAL.includes(mine!.competitionId) || mine!.competitionId === 'clubes' ? MANAGER.money.europeRound : MANAGER.money.cupRound) } : {}),
    });
  }
  closeClubGroups(st, slot);
  const champions = slot.kind === 'L' || isNational(slot) ? [] : advanceKnockout(st, slot);
  if (mine && club && champions.includes(club.id)) { lift(st, TITLE[mine.competitionId]!, mine.competitionId); book(st, { premios: m.money.scale * MANAGER.money.title }); }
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
}

/** Avanza hasta tu próximo partido. Sin equipo, una fecha cada vez: puede llegar una oferta. */
export function advanceDt(st: CareerState): void {
  const m = dt(st);
  const idle = m.clubId === null;
  for (let guard = 0; guard < 60; guard++) {
    const slot = currentSlot(st);
    if (!slot) {
      if (openClubWorld(st)) continue;
      finishDt(st);
      return;
    }
    // La ventana de invierno no tiene partidos.
    if (slot.kind === 'I') { st.season.cursor++; continue; }
    if (nextDtFixture(st)) { m.phase = 'despacho'; return; }
    settleDt(st, null);
    if (m.phase === 'despido') return;
    m.phase = 'despacho';
    if (idle) return;
  }
}
