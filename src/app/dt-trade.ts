import { MANAGER } from '../config/manager.ts';
import { TRADE } from '../config/trade.ts';
import { CATALOG } from '../data/catalog.ts';
import { COUNTRIES, LINES, MOODS, PROFILES, SAID } from '../data/trade.ts';
import { ageAt } from '../engine/core/calendar.ts';
import { clubOf } from '../engine/career/world.ts';
import { lookOf } from '../engine/career/squads.ts';
import { buildCost } from '../engine/manager/academy.ts';
import { mood } from '../engine/manager/bids.ts';
import { tidy } from '../engine/manager/papers.ts';
import { benches, dt, myClub } from '../engine/manager/core.ts';
import { fairWage, valueOf, wealthOf } from '../engine/manager/finance.ts';
import { levelOfStaff } from '../engine/manager/lineup.ts';
import { regionsOf, slotsOf, tripCost } from '../engine/manager/scouts.ts';
import { blocked } from '../engine/manager/bids.ts';
import { findPlayer, interestOf, priceOf, quoteOf, trendOf, untilOf, gateOf, windowOf, type Lead } from '../engine/manager/trade.ts';
import { lineOf } from '../engine/match/formations.ts';
import type { CareerState, Kid, ScoutLine, ScoutProfile, SquadPlayer } from '../types/index.ts';
import { notesOf } from './dt.ts';
import { worldView } from './dt-press.ts';
import { euros, leagueName } from './labels.ts';
import { clubView } from './views.ts';

export const regionName = (id: string): string => COUNTRIES[id] ?? CATALOG.nations.find((n) => n.id.toUpperCase() === id)?.name ?? id;
export interface TradeFilter { text: string; line: ScoutLine; age: 'todas' | '21' | '27' | '40'; league: string; order: 'nivel' | 'precio' | 'edad'; afford: boolean; shown: number }
export const newFilter = (): TradeFilter => ({ text: '', line: 'todas', age: 'todas', league: '', order: 'nivel', afford: true, shown: 10 });
const PAGE = 10;
const plain = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const steps = (ask: number, parts: readonly number[]) => parts.map((p) => ({ value: tidy(ask * p), text: euros(tidy(ask * p)) }));

/** Una fila de jugador ajeno. */
export function leadView(st: CareerState, lead: Lead) {
  const m = dt(st);
  const { q, club } = lead;
  const seen = m.trade.seen.includes(q.id);
  const bid = m.trade.bids.some((b) => b.playerId === q.id);
  return {
    id: q.id, name: q.name, position: q.position, age: ageAt(q.birth, st.date), ovr: q.ovr, look: q.look ?? lookOf(q.id), club: club ? clubView(club) : null, league: club ? leagueName(club.competitionId) : '', until: club ? untilOf(st, q) : 0,
    value: euros(club ? quoteOf(st, q) : valueOf(st, q, st.date.year + 1)), trend: trendOf(st, q), wage: euros(fairWage(st, q)), potential: seen ? q.potential : null, price: seen && club ? euros(priceOf(st, club, q)) : null, watched: m.trade.watch.includes(q.id), bid,
    mood: MOODS[mood(st, lead)], keen: mood(st, lead), buy: blocked(st, lead, club ? 'compra' : 'libre'), loan: club ? blocked(st, lead, 'cesion') : 'libre',
  };
}
export type LeadView = ReturnType<typeof leadView>;

export function searchView(st: CareerState, f: TradeFilter) {
  const m = dt(st);
  const words = plain(f.text.trim());
  const max = f.age === 'todas' ? 99 : Number(f.age);
  const cash = m.money.transfers;
  const list: (Lead & { value: number; age: number })[] = [];
  const take = (q: SquadPlayer, club: Lead['club']) => {
    if (f.line !== 'todas' && lineOf(q.position) !== f.line) return;
    const age = ageAt(q.birth, st.date);
    if (age > max || (words && !plain(q.name).includes(words) && !(club && plain(club.identity.name).includes(words)))) return;
    const value = club ? quoteOf(st, q) : fairWage(st, q) * TRADE.wage.bonus;
    if (f.afford && (value > cash || interestOf(st, { q, club }) < TRADE.interest.refuse)) return;
    list.push({ q, club, value, age });
  };
  if (f.league !== 'libres') for (const c of benches(st)) if (c.id !== m.clubId && (!f.league || c.competitionId === f.league)) for (const q of c.squad) take(q, c);
  if (!f.league || f.league === 'libres') for (const q of m.trade.free) take(q, null);
  list.sort((a, b) => (f.order === 'edad' ? a.age - b.age || b.q.ovr - a.q.ovr : f.order === 'precio' ? a.value - b.value : b.q.ovr - a.q.ovr));
  const ids = [...new Set(benches(st).map((c) => c.competitionId))];
  return {
    total: list.length, more: list.length > f.shown, page: PAGE, rows: list.slice(0, f.shown).map((x) => leadView(st, x)),
    leagues: [{ id: '', name: 'Todas las ligas' }, { id: 'libres', name: 'Sin equipo' }, ...ids.map((id) => ({ id, name: leagueName(id) })).sort((a, b) => a.name.localeCompare(b.name))],
    lines: (Object.keys(LINES) as ScoutLine[]).map((id) => ({ id, name: LINES[id], on: id === f.line })), ages: ([['todas', 'Cualquier edad'], ['21', 'Hasta 21'], ['27', 'Hasta 27']] as const).map(([id, name]) => ({ id, name, on: id === f.age })),
    orders: ([['nivel', 'Por nivel'], ['precio', 'Más baratos'], ['edad', 'Más jóvenes']] as const).map(([id, name]) => ({ id, name, on: id === f.order })),
  };
}
const WHEN = { invierno: 'En el mercado de invierno', verano: 'Al acabar el curso' } as const;
/** Qué pasa si firmas hoy. */
const MOVES = { hoy: 'Quien firme se mueve ya.', invierno: 'Quien firme ahora cambia de club en el mercado de invierno.', verano: 'Quien firme ahora cambia de club al acabar el curso.' } as const;
export function tradeHead(st: CareerState) {
  const m = dt(st);
  const w = windowOf(st);
  const fechas = `${w.left} ${w.left === 1 ? 'fecha' : 'fechas'}`;
  return {
    open: w.open, text: w.open ? `Mercado de ${w.which} abierto: ${w.left === 1 ? 'queda' : 'quedan'} ${fechas}. ${MOVES[gateOf(st)]}` : `Mercado cerrado. Abre en ${w.which}${w.which === 'invierno' ? `, dentro de ${fechas}` : ''}. Los libres pueden firmar siempre.`,
    wealth: euros(wealthOf(m.money)), transfers: euros(m.money.transfers), room: euros(m.money.room), spent: euros(m.trade.spent), sold: euros(m.trade.sold), size: `${myClub(st)!.squad.length}/${TRADE.maxSquad}`, bids: m.trade.bids.length, buyers: m.trade.buyers.length,
  };
}
export function dealsView(st: CareerState, years: Readonly<Record<string, number>>) {
  const m = dt(st);
  const club = myClub(st)!;
  const bids = m.trade.bids.flatMap((b) => {
    const lead = findPlayer(st, b.playerId);
    if (!lead) return [];
    const n = b.kind === 'cesion' ? 1 : years[b.playerId] ?? b.years;
    const atClub = b.stage === 'club';
    // Menos de tres años o más: pide un poco más por la rareza.
    const ask = atClub ? b.fee : tidy(b.wage * (1 + Math.abs(n - 3) * (b.kind === 'cesion' ? 0 : TRADE.wage.year)));
    return [{
      ...leadView(st, lead), kind: b.kind, stage: b.stage, said: SAID[b.stage][b.said], tries: TRADE.tries - b.tries, years: n, ask: euros(ask), askValue: ask, fee: euros(b.fee), fits: atClub ? b.fee <= m.money.transfers : b.fee <= m.money.transfers && ask <= m.money.room,
      offers: b.kind === 'cesion' ? [] : steps(ask, atClub ? [0.75, 0.85, 0.93] : [0.8, 0.88, 0.95]).filter((o) => o.value < ask),
    }];
  });
  const man = (id: string) => club.squad.find((q) => q.id === id)!;
  return {
    bids, buyers: m.trade.buyers.map((b) => { const q = man(b.playerId); return { id: q.id, name: q.name, position: q.position, ovr: q.ovr, club: clubView(clubOf(st, b.clubId)), kind: b.kind, fee: euros(b.fee), value: euros(quoteOf(st, q)), left: b.left, pushed: b.pushed === true }; }),
    listed: club.squad.filter((q) => m.trade.listed[q.id]).map((q) => ({ id: q.id, name: q.name, how: m.trade.listed[q.id]! })), out: m.trade.loans.map((l) => ({ name: l.player.name, ovr: l.player.ovr, club: clubView(clubOf(st, l.clubId)) })),
    coming: (m.trade.coming ?? []).map((c) => { const at = clubOf(st, c.clubId); return { name: c.name, ovr: at.squad.find((q) => q.id === c.playerId)?.ovr ?? 0, club: clubView(at), paid: c.loan !== undefined ? 'Cedido' : c.fee ? euros(c.fee) : 'Libre', when: WHEN[c.at ?? 'verano'] }; }),
    going: (m.trade.going ?? []).map((g) => ({ name: man(g.playerId)?.name ?? '', club: clubView(clubOf(st, g.clubId)), how: g.loan ? 'Cedido' : 'Vendido', when: WHEN[g.at ?? 'verano'] })),
    dues: (m.trade.dues ?? []).map((d) => ({ name: d.name, good: d.amount > 0, amount: `${d.amount > 0 ? '+' : '−'}${euros(Math.abs(d.amount))}`, text: `${d.amount > 0 ? 'Te pagan' : 'Pagas'} cada verano · ${d.left === 1 ? 'queda uno' : `quedan ${d.left}`}` })),
    watch: m.trade.watch.flatMap((id) => { const lead = findPlayer(st, id); return lead ? [leadView(st, lead)] : []; }), news: worldView(st, ['fichaje']).slice(0, 6), mine: notesOf(st, ['firmado', 'firmado-luego', 'sale-luego', 'llegan', 'sale-verano', 'reventa', 'opcion-si', 'llega', 'llega-cedido', 'vendido', 'sale-cedido', 'se-queda']).slice(0, 8),
  };
}
export function scoutsView(st: CareerState, pick: { region: string; line: ScoutLine; profile: ScoutProfile }) {
  const m = dt(st);
  return {
    level: levelOfStaff(m, 'ojeador'), slots: slotsOf(st), cost: euros(tripCost(st)), can: m.trade.missions.length < slotsOf(st) && tripCost(st) <= m.money.transfers, busy: m.trade.missions.length >= slotsOf(st),
    regions: regionsOf(st).map((id) => ({ id, name: regionName(id), on: id === pick.region })).sort((a, b) => (a.id === 'mundo' ? -1 : b.id === 'mundo' ? 1 : a.name.localeCompare(b.name))), lines: (Object.keys(LINES) as ScoutLine[]).map((id) => ({ id, name: LINES[id], on: id === pick.line })),
    profiles: (Object.keys(PROFILES) as ScoutProfile[]).map((id) => ({ id, ...PROFILES[id], on: id === pick.profile })), missions: m.trade.missions.map((t) => ({ text: `${PROFILES[t.profile].name} · ${regionName(t.region)}`, left: t.left })),
    reports: m.trade.reports.map((r) => ({ title: `${PROFILES[r.profile].name} · ${regionName(r.region)}`, when: `Semana ${r.date.week}`, kids: r.kids, rows: r.found.flatMap((id) => { const lead = findPlayer(st, id); return lead ? [leadView(st, lead)] : []; }) })),
  };
}
/** Lo que se sabe del techo de un chico: un margen, más fino cuanto mejor es quien lleva la cantera. */
function guess(st: CareerState, k: Kid): [number, number] {
  const blur = Math.max(1, TRADE.academy.blur - levelOfStaff(dt(st), 'cantera'));
  const off = Math.round((k.gift * 7 % 1 - 0.5) * blur);
  return [Math.max(k.ovr, k.potential + off - Math.ceil(blur / 2)), Math.min(97, k.potential + off + Math.ceil(blur / 2))];
}
export function academyView(st: CareerState) {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return null;
  const { academy } = m;
  return {
    level: academy.level, max: TRADE.academy.max, cost: euros(buildCost(st)), can: academy.level < TRADE.academy.max && academy.built !== st.season.year && buildCost(st) <= m.money.transfers, built: academy.built === st.season.year, budget: euros(m.money.transfers), out: TRADE.academy.out,
    kids: [...academy.kids].sort((a, b) => guess(st, b)[1] - guess(st, a)[1]).map((k) => { const [lo, hi] = guess(st, k); return { id: k.id, name: k.name, position: k.position, age: ageAt(k.birth, st.date), ovr: k.ovr, look: k.look ?? lookOf(k.id), range: `${lo}–${hi}`, gem: hi >= club.ovr + 6, ready: k.ovr >= club.ovr - 8, last: ageAt(k.birth, st.date) >= TRADE.academy.out - 1, wage: euros(fairWage(st, k)), fits: fairWage(st, k) <= m.money.room && club.squad.length < TRADE.maxSquad }; }),
    seniors: club.squad.filter((q) => ageAt(q.birth, st.date) <= MANAGER.squad.youth).length,
  };
}
