import { namesAt, unused } from '../career/locals.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import { MANAGER } from '../../config/manager.ts';
import type { CareerState, Club, Honour, MatchState } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { ageClubs, promoteAndRelegate, qualifyEurope } from '../career/season.ts';
import { openSeason } from '../career/continental.ts';
import { standings } from '../career/schedule.ts';
import { clubOf, makeSquadPlayer, pick } from '../career/world.ts';
import { dice, dt, myClub, note, pct } from './core.ts';
import { book, moneyFor, signSquad, splitOf, shareOf, potOf, weeklyFlows } from './finance.ts';
import { closeGoals, openGoals, trackGoals } from './goals.ts';
import { callNations, callUp, closeCalls, groupPlace, isNation, openNation } from './nation.ts';
import { summerMarket } from './market.ts';
import { verdict } from './board.ts';
import { resetShape, syncShape } from './shape.ts';
import { freshCandidates } from './staff.ts';
import { letter } from './events.ts';
import { post, tell } from './social.ts';
import { crossings, settleDues } from './papers.ts';
import { summerAcademy } from './academy.ts';
import { endLoans, part, stockFree, toFree } from './trade.ts';


/** Cubre los huecos de la plantilla con chicos del club, en los puestos que más faltan. */
export function fillSquad(st: CareerState, club: Club): string[] {
  const rng = dice(st);
  const added: string[] = [];
  const taken = new Set(st.clubs.flatMap((c) => c.squad.map((q) => q.name)));
  const want = ['POR', 'POR', 'DFC', 'DFC', 'DFC', 'DFC', 'LI', 'LD', 'MCD', 'MCD', 'MC', 'MC', 'MC', 'EI', 'EI', 'ED', 'ED', 'DC', 'DC', 'DC'] as const;
  const missing = [...want] as Club['squad'][number]['position'][];
  for (const q of club.squad) { const at = missing.indexOf(q.position); if (at >= 0) missing.splice(at, 1); }
  while (club.squad.length < want.length) {
    const used = new Set(club.squad.map((q) => q.jersey));
    let jersey = 2;
    while (used.has(jersey)) jersey++;
    const age = 17 + Math.floor(rng() * 3);
    const names = namesAt(club, rng);
    const q = makeSquadPlayer(`${club.id}-c${st.date.year}-${jersey}`, missing.shift() ?? 'MC', club.baseOvr + MANAGER.squad.filler + (rng() - 0.5) * 5, age, st.date.year, jersey, names, rng);
    q.name = unused(q.name, names, taken, rng);
    q.potential = clamp(q.potential + Math.round(rng() * 8), q.ovr, 97);
    club.squad.push(q);
    added.push(q.name);
  }
  return added;
}

/** Cierra el curso: cuentas del verano, premios, objetivos, ascensos y contratos que se acaban. */
export function finishDt(st: CareerState): void {
  const m = dt(st);
  const year = st.season.year;
  const rng = dice(st);
  const club = myClub(st);
  const fameBefore = m.fame;
  const summer = MANAGER.money.weeksPerYear - (st.date.year * 52 + st.date.week - (year * 52 + BALANCE_CONFIG.career.seasonStartWeek));
  const country = isNation(st);
  const table = club && !country ? standings(st, club.competitionId) : [];
  const position = country ? groupPlace(st).place : club ? table.findIndex((r) => r.clubId === club.id) + 1 : 0;
  const places = new Map<string, { position: number; teams: number }>();
  for (const id of new Set(m.coaches.filter((c) => c.clubId).map((c) => clubOf(st, c.clubId!).competitionId))) {
    const rows = standings(st, id);
    rows.forEach((r, i) => places.set(r.clubId, { position: i + 1, teams: rows.length }));
    if (rows[0] && clubOf(st, rows[0].clubId).tier <= 2) tell(st, 'campeon', rows[0].clubId, { club: clubOf(st, rows[0].clubId).identity.name, competition: id });
  }
  let prize = 0;
  let goals = m.goals;
  const competitionId = country ? groupPlace(st).competitionId : club?.competitionId ?? '';
  const notes: string[] = [];
  if (club) {
    if (!country) prize = Math.round(m.money.scale * MANAGER.money.leaguePrize * (table.length - position) / Math.max(1, table.length - 1));
    if (position === 1 && !country) lift(st, 'liga', club.competitionId);
    book(st, { ...weeklyFlows(st, Math.max(0, summer)), premios: prize });
    goals = structuredClone(closeGoals(st));
    // Quien llegó a mitad de curso responde solo por su parte.
    const part = Math.min(1, m.stints.at(-1)!.played / MANAGER.board.whole);
    const failed = goals.some((g) => (g.id === 'liga' || g.id === 'grupo') && g.state === 'fallido');
    for (const g of goals) {
      const [won, lost] = MANAGER.board.goals[g.priority];
      const [up, down] = MANAGER.fameMoves.goals[g.priority];
      const ok = g.state === 'cumplido';
      const near = MANAGER.board.close;
      const hit = ok || g.id !== 'liga' ? 1 : Math.min(1, near.least + (1 - near.least) * (position - g.target - 1) / (near.share * table.length));
      m.board = pct(m.board + (ok ? won : lost) * part * hit);
      // Con la liga perdida, el resto no da nombre a nadie.
      m.fame = pct(m.fame + (ok ? (failed ? 0 : up) : down) * part * hit);
      if (g.kind === 'aficion' || g.id === 'liga') m.fans = pct(m.fans + (ok ? 5 : -5));
    }
    // El prestigio tira hacia el del club que diriges.
    const pull = (club.reputation - m.fame) * MANAGER.fameMoves.pull;
    m.fame = pct(m.fame + (failed ? Math.min(0, pull) : pull));
    if (failed && !country && position > table.length - 2) {
      m.board = pct(m.board + MANAGER.board.sunk.board * part);
      m.fame = pct(m.fame + MANAGER.board.sunk.fame * part);
    }
  }
  summerMarket(st, (c) => places.get(c.id) ?? { position: 1, teams: 1 }, rng);
  st.date = { year: year + 1, week: 30 };
  qualifyEurope(st);
  notes.push(...promoteAndRelegate(st, club ?? st.clubs[0]!).filter(() => club !== null));
  // Los cedidos vuelven antes de hacer cuentas, y lo que hayas fichado cuenta como el nivel del club.
  if (club) {
    const back = endLoans(st, rng);
    if (back.length) note(st, 'vuelven', { list: back.join(', ') });
    crossings(st, rng);
    club.baseOvr = clamp(Math.round(club.baseOvr + (club.ovr - club.baseOvr) * 0.7), 50, 94);
  }
  const keep = new Map(club?.squad.map((q) => [q.id, q.name]) ?? []);
  ageClubs(st);
  const leavers: string[] = [];
  let grant = { transfers: 0, room: 0 };
  const flows = { ...m.money.season };
  const [board, fans] = [m.board, m.fans];
  if (club) {
    // Los que se retiran ya no están; los que acaban contrato se van libres.
    const ended = club.squad.filter((q) => m.deals[q.id] && m.deals[q.id]!.until <= st.date.year);
    leavers.push(...[...keep].filter(([id]) => !club.squad.some((q) => q.id === id)).map(([, name]) => `${name} (${country ? 'deja la selección' : 'se retira'})`));
    for (const q of ended) {
      toFree(st, part(st, q.id));
      leavers.push(q.name);
    }
    if (leavers.length) note(st, 'se-van', { list: leavers.slice(0, 3).join(', '), n: String(leavers.length) });
    fillSquad(st, club);
    if (country) callUp(st, club); else signSquad(st, club);
    syncShape(st);
    resetShape(st);
    const stint = m.stints.at(-1)!;
    stint.level = (stint.level ?? club.ovr) + (club.ovr - (stint.level ?? club.ovr)) * (club.ovr > (stint.level ?? 0) ? 1 : MANAGER.board.adapt);
    if (!country) {
      freshCandidates(st, rng);
      leavers.push(...summerAcademy(st, rng).map((name) => `${name} (cantera)`));
      grant = newBudget(st, club);
    }
  }
  m.review = { year, clubId: club?.id ?? '', competitionId, position, goals, board: Math.round(board), fans: Math.round(fans), fame: [Math.round(fameBefore), Math.round(m.fame)], prize, flows, notes, leavers, grant };
  m.phase = 'cierre';
  st.phase = 'fin-temporada';
  // Con el curso cerrado, la directiva decide.
  if (club && verdict(st, rng)) m.phase = 'cierre';
  callNations(st, rng);
}
/** Lo que la directiva pone para el curso que empieza: según el tamaño del club, su saldo y lo contenta que esté contigo. */
function newBudget(st: CareerState, club: Club): { transfers: number; room: number } {
  const m = dt(st);
  const F = MANAGER.money;
  const fresh = moneyFor(st, club);
  const [lo, hi] = F.grant.board;
  const share = clamp(shareOf(m.money), F.split.min, F.split.max);
  const pot = potOf(fresh) * (lo + (hi - lo) * m.board / 100);
  const extra = Math.max(0, m.money.balance - fresh.balance) * F.grant.fromBalance;
  const next = splitOf(Math.round(pot + extra + potOf(m.money) * F.grant.carry), share);
  // Las cuotas se pagan siempre: lo que no cubra el presupuesto nuevo sale de la caja del club.
  const left = next.transfers + settleDues(st);
  next.transfers = Math.max(0, left);
  Object.assign(m.money, next, { scale: Math.round((m.money.scale + fresh.scale) / 2), balance: Math.round(m.money.balance - extra + Math.min(0, left)), season: {} });
  return next;
}
export function lift(st: CareerState, type: Honour['type'], competitionId: string): void {
  const m = dt(st);
  if (!m.clubId) return;
  st.honours.push({ type, competitionId, clubId: m.clubId, year: st.season.year + 1 });
  m.fame = pct(m.fame + MANAGER.fameMoves.title);
  m.fans = pct(m.fans + 8);
  m.board = pct(m.board + 6);
  m.stints.at(-1)!.titles++;
  post(st, 'titulo', {}, dice(st));
  letter(st, 'campeon', { club: clubOf(st, m.clubId).identity.name });
  note(st, 'titulo', { competition: competitionId, club: clubOf(st, m.clubId).identity.name });
}

/** Abre un curso nuevo, con o sin equipo. */
export function openDt(st: CareerState): void {
  const m = dt(st);
  const [mood, purse] = MANAGER.market.fade;
  for (const c of st.clubs) if (c.now) c.now = { mood: c.now.mood * mood, purse: 1 + (c.now.purse - 1) * purse };
  st.date = { year: st.date.year, week: BALANCE_CONFIG.career.seasonStartWeek };
  closeCalls(st);
  openSeason(st);
  openNation(st);
  st.phase = 'semana';
  m.review = null;
  m.form = [];
  m.homeRun = 0;
  const settle = MANAGER.board.settle;
  m.board += (MANAGER.board.start - m.board) * settle;
  m.fans += (MANAGER.board.fansStart - m.fans) * settle;
  Object.assign(m.trade, { bids: [], buyers: [], shut: {}, sold: 0, spent: 0 });
  Object.assign(m.press, { press: null, vow: null, leaders: {} });
  stockFree(st, dice(st));
  openGoals(st);
  trackGoals(st);
  m.phase = 'despacho';
}
/** Juveniles que salieron de inicio. */
export function countYouth(st: CareerState, starters: readonly string[]): void {
  const g = dt(st).goals.find((x) => x.id === 'jovenes');
  const club = myClub(st);
  if (!g || !club) return;
  g.now += starters.filter((id) => { const q = club.squad.find((x) => x.id === id); return q !== undefined && ageAt(q.birth, st.date) <= MANAGER.squad.youth; }).length;
}
/** Quién salió de inicio por ese lado en un partido jugado. */
export const startersOf = (m: MatchState, side: 'local' | 'visitante'): string[] =>
  [...m.players, ...m.teams[side].replaced].filter((p) => p.side === side && p.enteredAt === 0).map((p) => p.id);
