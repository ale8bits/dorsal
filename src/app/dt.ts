import { anyName } from './origin.ts';
import { MANAGER } from '../config/manager.ts';
import { CATALOG } from '../data/catalog.ts';
import { DT_STYLES, FAMES, FITS, FLOWS, GOAL_KINDS, GOALS, NOTES, PRIORITIES } from '../data/manager.ts';
import { SITUATIONS } from '../data/situation.ts';
import { STYLES } from '../data/styles.ts';
import { KNOCKS, STAFF } from '../data/team.ts';
import { ageAt } from '../engine/core/calendar.ts';
import { currentSlot } from '../engine/career/schedule.ts';
import { lookOf, styleOf, teamSheet } from '../engine/career/squads.ts';
import { clubOf, FIRST_YEAR, isNationId } from '../engine/career/world.ts';
import { benches, dt, expected, myClub } from '../engine/manager/core.ts';
import { managerWorld, type ManagerOptions } from '../engine/manager/create.ts';
import { billOf, crowdOf, fairWage, renewalOf, severanceOf, shareOf, splitOf, potOf, valueOf, wealthOf } from '../engine/manager/finance.ts';
import { outlook, reached } from '../engine/manager/goals.ts';
import { coachable, isNation } from '../engine/manager/nation.ts';
import { fitOf } from '../engine/manager/jobs.ts';
import { coachOf, schoolOf } from '../engine/manager/market.ts';
import { shapeOf } from '../engine/manager/lineup.ts';
import { nextDtFixture } from '../engine/manager/week.ts';
import type { CareerState, Club, DtGoal, DtNote, DtStyle, FameId, FlowId, Flows, KnockId, StaffRole } from '../types/index.ts';
import { competitionName, euros, leagueName, roundName } from './labels.ts';
import { reportView } from './report.ts';
import { chatOptions, shapeView } from './dt-team.ts';
import { pressView, unread } from './dt-press.ts';
import { regionName } from './dt-trade.ts';
import { clubView } from './views.ts';

export interface DtDraft { name: string; nationId: string; style: DtStyle; start: FameId; seed: number; aliases: boolean; look: ManagerOptions['look']; league: string; clubId: string; jobless: boolean }
/** Media estrella por cada tres puntos de nivel: 5 para los mejores del mundo. */
export const starsOf = (ovr: number): number => Math.max(0.5, Math.min(5, Math.round((ovr - 60) / 3) / 2));
const LEVELS = ['Cómodo', 'Normal', 'Difícil', 'Muy difícil'] as const;
/** Lo cuesta arriba que se hace un club: cuánto prestigio te falta y qué te van a pedir. */
function hardness(fame: number, club: Club, place: number): number {
  const now = club.now ?? { mood: 0, purse: 1 };
  const gap = (club.reputation - fame) / 22 + (place === 1 ? 0.8 : 0) + Math.max(0, -now.mood) * 1.2 + Math.max(0, 1 - now.purse) * 1.5;
  return gap < -0.5 ? 0 : gap < 1 ? 1 : gap < 2.2 ? 2 : 3;
}

/** La situación real con la que se abre la carrera: solo cuenta el primer curso. */
export function realView(st: CareerState, club: Club) {
  const s = SITUATIONS[club.id];
  if (!s || !club.now || st.season.year !== FIRST_YEAR) return null;
  return {
    table: s.place ? `${s.place}.º de ${s.teams} en ${s.league}, con ${s.points} puntos en ${s.played} partidos` : '', note: s.note,
    mood: s.mood > 0.45 ? 'Muy por encima de lo esperado' : s.mood > 0.12 ? 'Mejor de lo esperado' : s.mood >= -0.12 ? 'Donde se esperaba' : s.mood >= -0.45 ? 'Peor de lo esperado' : 'En crisis', tone: s.mood > 0.12 ? 'up' : s.mood < -0.12 ? 'dn' : '',
    cash: s.purse >= 1.15 ? 'Con dinero para su nivel' : s.purse <= 0.7 ? 'Con las cuentas ahogadas' : s.purse < 0.88 ? 'Con menos dinero que sus rivales' : '',
  };
}
let preview: { key: string; st: CareerState } | null = null;
const optionsOf = (d: DtDraft): ManagerOptions => ({ name: d.name.trim() || anyName(d.nationId, d.seed), nationId: d.nationId, style: d.style, start: d.start, seed: d.seed, aliases: d.aliases, look: d.look, clubId: d.jobless ? null : d.clubId });
export const managerSetup = (d: DtDraft): ManagerOptions => { createView(d); return optionsOf(d); };
/** Pantalla para crear al DT. El mundo que se enseña es el mismo en el que se va a jugar. */
export function createView(d: DtDraft) {
  const key = `${d.nationId}|${d.seed}|${d.aliases}`;
  if (preview?.key !== key) preview = { key, st: managerWorld(CATALOG, optionsOf(d)) };
  const { st } = preview;
  const list = [...benches(st), ...coachable(st)];
  const leagues = [...new Set(list.map((c) => c.competitionId))].map((id) => ({ id, name: leagueName(id), ovr: Math.max(...list.filter((c) => c.competitionId === id).map((c) => c.ovr)) })).sort((a, b) => Number(a.id === 'seleccion') - Number(b.id === 'seleccion') || b.ovr - a.ovr);
  if (!leagues.some((l) => l.id === d.league)) { d.league = benches(st).find((c) => c.identity.country.toLowerCase() === d.nationId)?.competitionId ?? leagues[0]!.id; d.clubId = ''; }
  const here = list.filter((c) => c.competitionId === d.league).sort((a, b) => b.ovr - a.ovr);
  if (!here.some((c) => c.id === d.clubId)) d.clubId = here[Math.floor(here.length / 2)]!.id;
  const clubs = here.map((c) => {
    const o = outlook(st, c);
    const hard = hardness(MANAGER.fame[d.start], c, o.place);
    const nation = isNationId(c.id);
    return { nation, club: clubView(c), on: !d.jobless && c.id === d.clubId, stars: starsOf(c.ovr), transfers: euros(o.money.transfers), bill: euros(o.money.scale), room: euros(o.money.room), ask: placeText(o.place, o.teams), school: DT_STYLES[schoolOf(c)].name, real: realView(st, c), hard, level: LEVELS[hard]! };
  });
  return {
    styles: (Object.keys(DT_STYLES) as DtStyle[]).map((id) => ({ id, ...DT_STYLES[id], on: id === d.style })), fames: (Object.keys(FAMES) as FameId[]).map((id) => ({ id, ...FAMES[id], on: id === d.start })),
    leagues: leagues.map((l) => ({ ...l, on: l.id === d.league })), clubs, chosen: clubs.find((c) => c.on) ?? null, fallback: clubs.find((c) => c.club.id === d.clubId)!.club, jobless: d.jobless,
  };
}
export type CreateView = ReturnType<typeof createView>;

const placeText = (place: number, teams: number): string => (place === 1 ? 'Ganar la liga' : place >= teams - 1 ? 'No acabar último' : `Acabar entre los ${place} primeros`);
const isMoney = (g: Pick<DtGoal, 'id'>): boolean => g.id === 'saldo' || g.id === 'masa' || g.id === 'ventas';
export function goalText(g: Pick<DtGoal, 'id' | 'target'>): string {
  if (g.id === 'grupo' && g.target === 1) return 'Ganar el grupo';
  if (g.id === 'torneo' && g.target === 1) return 'Pasar del grupo en el torneo de verano';
  if (g.id === 'liga' && g.target === 1) return 'Ganar la liga';
  if (g.target === 1 && (g.id === 'copa' || g.id === 'europa')) return g.id === 'copa' ? 'Pasar una ronda de copa' : 'Pasar una ronda en el torneo continental';
  return GOALS[g.id].replace('{n}', isMoney(g) ? euros(g.target) : String(g.target)).replace('ronda(s)', 'rondas').replace('chico(s)', g.target === 1 ? 'chico' : 'chicos');
}
const ORDER = { critica: 0, alta: 1, media: 2, baja: 3 } as const;
const goalView = (g: DtGoal, started: boolean) => {
  const down = g.id === 'liga' || g.id === 'grupo' || g.id === 'masa';
  const share = g.id === 'masa' ? (g.from! - g.now) / Math.max(1, g.from! - g.target) : down ? g.target / Math.max(1, g.now) : g.now / Math.max(1, g.target);
  return {
    text: goalText(g), kind: GOAL_KINDS[g.kind], priority: PRIORITIES[g.priority], level: g.priority, state: g.state, ok: g.state === 'cumplido' || (g.state === 'abierto' && started && reached(g)),
    now: g.id === 'clasificar' ? (g.now ? 'Ahora mismo, dentro' : 'Ahora mismo, fuera') : g.id === 'grupo' ? `Vas ${g.now}.º` : g.id === 'liga' ? (started ? `Vas ${g.now}.º` : 'Aún sin jugar') : g.id === 'estrella' ? (g.now ? `Tu mejor fichaje, ${g.now}` : 'Aún sin fichar') : isMoney(g) ? `Ahora, ${euros(g.now)}` : g.id === 'grada' ? `Ahora, ${g.now} %` : `Llevas ${g.now} de ${g.target}`,
    share: Math.round(Math.max(0, Math.min(1, started || g.id !== 'liga' ? share : 0)) * 100),
  };
};
export function noteText(st: CareerState, n: DtNote): string {
  const v: Record<string, string> = { ...n.vars };
  if (v.style) v.style = DT_STYLES[v.style as DtStyle].name;
  if (v.goal) v.goal = goalText({ id: v.goal as DtGoal['id'], target: Number(v.target) }).replace(/^./, (c) => c.toLowerCase());
  if (v.role) v.role = STAFF[v.role as StaffRole].name.toLowerCase();
  if (v.what && v.what in KNOCKS) v.what = KNOCKS[v.what as KnockId];
  if (v.fee) v.fee = euros(Number(v.fee));
  if (v.region) v.region = regionName(v.region);
  if (v.competition) v.competition = competitionName(st, v.competition);
  return NOTES[n.id].text.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '').replace(/(\d+) nombre\(s\)/, (_, n: string) => `${n} ${n === '1' ? 'nombre' : 'nombres'}`).replace(/(\d+) (fecha|partido)\(s\)/g, (_, n: string, w: string) => `${n} ${w}${n === '1' ? '' : 's'}`);
}
export const notesOf = (st: CareerState, only?: readonly string[]) => dt(st).notes.filter((n) => !only || only.includes(n.id)).map((n) => ({ id: n.id, icon: NOTES[n.id].icon, tone: NOTES[n.id].tone ?? '', text: noteText(st, n), when: `Semana ${n.date.week}` }));
const COACH_NOTES = ['dt-fuera', 'dt-nuevo', 'dt-robado', 'dt-interino', 'dt-se-va'];
const mood = (v: number): string => (v < 20 ? 'Se acabó la paciencia' : v < 35 ? 'Muy preocupada' : v < 50 ? 'Con dudas' : v < 70 ? 'Conforme' : v < 88 ? 'Contenta' : 'Encantada');

/** Lo de arriba en todas las pantallas. */
export function headView(st: CareerState) {
  const m = dt(st);
  const club = myClub(st);
  return {
    name: m.name, club: club ? clubView(club) : null, colors: clubView(club ?? clubOf(st, st.player.clubId)), style: DT_STYLES[m.style].name, fame: Math.round(m.fame), jobless: !club, nation: isNation(st), look: st.player.appearance,
    season: `${st.season.year}/${String((st.season.year + 1) % 100).padStart(2, '0')}`, cash: euros(wealthOf(m.money)), offers: m.offers.length, buyers: m.trade.buyers.length, mail: unread(st),
  };
}
export function deskView(st: CareerState) {
  const m = dt(st);
  const club = myClub(st);
  const f = nextDtFixture(st);
  const started = (m.stints.at(-1)?.played ?? 0) > 0 && st.season.cursor > 0;
  const next = f && club ? (() => {
    const home = f.home === club.id;
    const other = clubOf(st, home ? f.away : f.home);
    const e = expected(club.ovr, other.ovr, home);
    return {
      competition: competitionName(st, f.competitionId), round: roundName(st, f.competitionId, f.round), home: clubView(clubOf(st, f.home)), away: clubView(clubOf(st, f.away)), rival: STYLES[styleOf(other)], coach: other.coachName,
      odds: e > 0.72 ? 'Sales de claro favorito' : e > 0.56 ? 'Partes con ventaja' : e > 0.44 ? 'Partido igualado' : e > 0.28 ? 'El favorito es el rival' : 'Tienes todo que ganar',
    };
  })() : null;
  return {
    next, progress: `${Math.min(st.season.cursor + 1, st.season.slots.length)}/${st.season.slots.length}`, board: Math.round(m.board), fans: Math.round(m.fans), boardMood: mood(m.board), fansMood: mood(m.fans),
    real: club ? realView(st, club) : null, limits: { ultimatum: MANAGER.board.ultimatum, sack: MANAGER.board.sack }, ultimatum: m.ultimatum ? { ...m.ultimatum } : null,
    goals: [...m.goals].sort((a, b) => ORDER[a.priority] - ORDER[b.priority]).map((g) => goalView(g, started)), form: m.form.slice(0, 5).map((r) => (r > 0 ? 'V' : r < 0 ? 'D' : 'E')), notes: notesOf(st).slice(0, 7), mail: pressView(st), offers: offersView(st),
  };
}
/** Un club que busca entrenador, o que te busca a ti. */
function jobView(st: CareerState, club: Club) {
  const fit = fitOf(st, club);
  const o = outlook(st, club);
  return {
    club: clubView(club), league: competitionName(st, club.competitionId), stars: starsOf(club.ovr), fit: fit.score, chance: fit.score >= MANAGER.jobs.hire + 12 ? 'Alto' : fit.score >= MANAGER.jobs.hire ? 'Medio' : fit.score >= MANAGER.jobs.hire - 12 ? 'Bajo' : 'Muy bajo', good: fit.score >= MANAGER.jobs.hire,
    reasons: fit.reasons.map((r) => ({ text: FITS[r], ok: !['fama-corta', 'estilo-no', 'directiva-mal'].includes(r) })), nation: isNationId(club.id), ask: isNationId(club.id) ? 'Clasificarse y llegar lejos' : placeText(o.place, o.teams), transfers: euros(o.money.transfers), school: DT_STYLES[schoolOf(club)].name, real: realView(st, club),
  };
}
export const offersView = (st: CareerState) => dt(st).offers.map((o) => ({ ...jobView(st, clubOf(st, o.clubId)), left: o.left }));
export function marketView(st: CareerState) {
  const m = dt(st);
  const open = m.openings.filter((o) => !m.offers.some((x) => x.clubId === o.clubId)).map((o) => ({ ...jobView(st, clubOf(st, o.clubId)), left: o.left, applied: m.applied.includes(o.clubId), interim: coachOf(st, o.clubId)?.name ?? '' }));
  const league = clubOf(st, st.player.clubId).competitionId;
  const rows = benches(st).filter((c) => c.competitionId === league).map((c) => {
    const mine = c.id === m.clubId;
    const coach = coachOf(st, c.id);
    const safe = mine ? m.board : coach?.security ?? 50;
    return { club: clubView(c), name: c.coachName, mine, style: DT_STYLES[mine ? m.style : coach?.style ?? schoolOf(c)].name, safe: Math.round(safe), state: coach?.interim ? 'Interino' : safe < 35 ? 'En la cuerda floja' : safe < 55 ? 'Discutido' : 'Seguro' };
  }).sort((a, b) => a.safe - b.safe);
  return { offers: offersView(st), open: open.sort((a, b) => b.fit - a.fit), left: MANAGER.jobs.applications - m.applied.length, league: competitionName(st, league), rows, notes: notesOf(st, COACH_NOTES).slice(0, 8), stints: stintsOf(st) };
}
const stintsOf = (st: CareerState) => dt(st).stints.map((s) => ({
  club: clubView(clubOf(st, s.clubId)), years: `${s.from.year}–${s.to ? s.to.year : 'hoy'}`, played: s.played, won: s.won, drawn: s.drawn, lost: s.lost, titles: s.titles, why: s.why === 'despedido' ? 'Destituido' : s.why === 'dimision' ? 'Dimisión' : s.why ? 'Otro club' : '',
})).reverse();

const sheetOf = (flows: Flows) => (Object.keys(FLOWS) as FlowId[]).filter((id) => flows[id]).map((id) => ({ name: FLOWS[id], value: flows[id]!, text: `${flows[id]! > 0 ? '+' : '−'}${euros(Math.abs(flows[id]!))}` }));
export function moneyView(st: CareerState) {
  const { money } = dt(st);
  const { min, max, step } = MANAGER.money.split;
  const pot = potOf(money);
  const bill = billOf(st);
  const total = Object.values(money.season).reduce((n, v) => n + v, 0);
  return {
    wealth: euros(wealthOf(money)), balance: euros(money.balance), red: money.balance < 0, transfers: euros(money.transfers), room: euros(money.room), bill: euros(bill), wageBudget: euros(bill + money.room), used: Math.round(bill / Math.max(1, bill + money.room) * 100),
    split: { min, max, step, share: Math.max(min, Math.min(max, shareOf(money))) }, pot, crowd: Math.round(crowdOf(st) * 100),
    season: sheetOf(money.season), total: `${total >= 0 ? '+' : '−'}${euros(Math.abs(total))}`, good: total >= 0,
    last: money.sheets.slice(0, 6).map((s) => ({ when: `Semana ${s.date.week}`, total: `${s.total >= 0 ? '+' : '−'}${euros(Math.abs(s.total))}`, good: s.total >= 0, home: (s.flows.taquilla ?? 0) > 0 })),
  };
}
/** Cómo quedaría el reparto, mientras mueves el deslizador. */
export const splitPreview = (pot: number, share: number) => { const s = splitOf(pot, share); return { transfers: euros(s.transfers), room: euros(s.room) }; };

const LINES = ['POR', 'LI', 'DFC', 'LD', 'MCD', 'MC', 'MCO', 'EI', 'ED', 'DC'];
export function squadView(st: CareerState) {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return null;
  const eleven = new Set(teamSheet(st, club, null, false).starters.map((p) => p.id));
  const rows = [...club.squad].sort((a, b) => LINES.indexOf(a.position) - LINES.indexOf(b.position) || b.ovr - a.ovr).map((q) => {
    const deal = m.deals[q.id]!;
    const ask = renewalOf(st, q.id);
    const age = ageAt(q.birth, st.date);
    return {
      shape: shapeView(shapeOf(m, q.id)), look: q.look ?? lookOf(q.id), id: q.id, name: q.name, jersey: q.jersey, position: q.position, age, ovr: q.ovr, young: age <= MANAGER.squad.youth, starts: eleven.has(q.id), pinned: m.picks.includes(q.id), wage: euros(deal.wage), until: deal.until, ending: !deal.loan && deal.until <= st.season.year + 1, loan: deal.loan ? { from: clubOf(st, deal.loan.from).identity.name, option: euros(deal.loan.option), fits: deal.loan.option <= m.money.transfers } : null, listed: m.trade.listed[q.id] ?? null,
      value: euros(valueOf(st, q, deal.until)), dear: deal.wage > fairWage(st, q) * 1.25, out: euros(severanceOf(st, q.id)), renew: ask && ask.until > deal.until ? { wage: euros(ask.wage), until: ask.until, fits: ask.extra <= m.money.room } : null,
    };
  });
  return { club: clubView(club), formation: club.formation, style: DT_STYLES[m.style].name, rows, picks: m.picks.length, maxPicks: MANAGER.squad.picks, auto: m.plan.auto, chats: chatOptions(st), ending: rows.filter((r) => r.ending).length, bill: euros(billOf(st)) };
}

const signed = (v: number): string => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0).replace('.', ',')}`;
export function dtReportView(st: CareerState) {
  const m = dt(st);
  const r = reportView(st);
  if (!r) return null;
  const s = m.swing;
  return { report: r, board: Math.round(m.board), fans: Math.round(m.fans), swing: s ? { board: signed(s.board), boardUp: s.board >= 0, fans: signed(s.fans), fansUp: s.fans >= 0, money: `${s.money >= 0 ? '+' : '−'}${euros(Math.abs(s.money))}`, moneyUp: s.money >= 0 } : null, notes: notesOf(st).filter((n, i) => i < 4 && n.when === `Semana ${st.date.week}`) , ultimatum: m.ultimatum, press: pressView(st).press };
}
export function dtReviewView(st: CareerState) {
  const m = dt(st);
  const r = m.review;
  if (!r) return null;
  const club = r.clubId ? clubOf(st, r.clubId) : null;
  return {
    nation: r.clubId ? isNationId(r.clubId) : false, season: `${r.year}/${String((r.year + 1) % 100).padStart(2, '0')}`, club: club ? clubView(club) : null, position: r.position, competition: club ? competitionName(st, r.competitionId) : '', board: r.board, fans: r.fans, fame: r.fame, prize: euros(r.prize),
    goals: [...r.goals].sort((a, b) => ORDER[a.priority] - ORDER[b.priority]).map((g) => goalView(g, true)), flows: sheetOf(r.flows), notes: r.notes, leavers: r.leavers, grant: { transfers: euros(r.grant.transfers), room: euros(r.grant.room) }, fired: m.clubId === null && club !== null,
    honours: st.honours.filter((h) => h.year === r.year + 1).map((h) => competitionName(st, h.competitionId ?? 'liga')),
  };
}
/** Clasificaciones y cuadros: hay partida que enseñar aunque no tengas equipo. */
export const seasonOver = (st: CareerState): boolean => currentSlot(st) === undefined;
