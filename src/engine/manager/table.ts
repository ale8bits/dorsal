import { TRADE } from '../../config/trade.ts';
import type { Answer, Bid, Buyer, CareerState, DealTerms, Euros, Move, SquadPlayer, TableMood, Taste, TradeKind } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { blocked, cancelBid, floorWage, openBid, walk } from './bids.ts';
import { dt, myClub, note } from './core.ts';
import { fairWage } from './finance.ts';
import { sell, sign, tidy, tooDear } from './papers.ts';
import { rejectBuyer } from './sales.ts';
import { findPlayer, gateOf, priceOf, quoteOf, rankIn, steady, stuck, windowOf, type Lead } from './trade.ts';

const X = TRADE.table;
const NO_CREDIT = 'La directiva no aprueba esas cuotas: el club no podría pagarlas los próximos veranos. Baja el precio o vende a alguien.';
const TASTES: readonly Taste[] = ['contado', 'futuro', 'prisa', 'sueldo'];
/** Las dos mesas hablan igual: `give` es lo que gana quien tienes delante y `need`, lo que exige para firmar. */
interface Side { q: SquadPlayer; taste: Taste; money(t: DealTerms): number; need(t: DealTerms): number; option: Euros; lend: 'si' | 'opcion' | 'no' }

export const tasteOf = (st: CareerState, playerId: string, clubId: string): Taste => TASTES[Math.floor(steady(st, playerId, `gusto${clubId}`) * TASTES.length)]!;
export const freshMood = (st: CareerState, id: string): TableMood => ({ patience: Math.round(X.patience[0] + (X.patience[1] - X.patience[0]) * steady(st, id, 'aguante')), asked: 0, rested: false, bluffed: false, quiz: false, rounds: 0 });
export const newTerms = (kind: TradeKind): DealTerms => ({ kind: kind === 'compra' ? 'compra' : 'cesion', fee: 0, option: 0, parts: 1, resale: 0, share: 100, now: kind !== 'compra' });

/** Lo que valen los plazos, el porcentaje y la fecha para quien vende. */
const extras = (t: DealTerms, base: Euros, taste: Taste): { cut: number; plus: number } => ({
  cut: (t.parts - 1) * X.parts * (taste === 'contado' ? 2.2 : 1), plus: base * t.resale / 100 * X.resale * (taste === 'futuro' ? 1.9 : 1),
});
function buying(st: CareerState, { q, club }: Lead): Side {
  const price = priceOf(st, club!, q);
  const taste = tasteOf(st, q.id, club!.id);
  const wage = fairWage(st, q) * X.loan.weeks;
  const rank = rankIn(club!, q);
  return {
    q, taste, option: tidy(quoteOf(st, q) * X.loan.option), lend: rank > X.loan.rank ? 'si' : rank >= X.loan.optionRank ? 'opcion' : 'no',
    money: (t) => { if (t.kind === 'cesion') return t.fee + wage * t.share / 100 * (taste === 'sueldo' ? 1.3 : 1); const e = extras(t, price, taste); return t.fee * (1 - e.cut) + e.plus; },
    need: (t) => (t.kind === 'cesion' ? price * (t.option ? X.loan.buy : X.loan.fee) + wage * 0.75 : price * (t.now ? 1 + X.now * (taste === 'prisa' ? -0.3 : 1) : 1)),
  };
}
/** Quien viene a por uno de los tuyos: `need` es lo que le cuesta tu papel y `money`, hasta dónde llega. */
function selling(st: CareerState, b: Buyer): Side {
  const q = myClub(st)!.squad.find((x) => x.id === b.playerId)!;
  const quote = quoteOf(st, q);
  const taste = tasteOf(st, q.id, b.clubId);
  const wage = (dt(st).deals[q.id]?.wage ?? 0) * X.loan.weeks;
  const [lo, hi] = X.ceiling;
  const top = Math.max(b.fee, quote * 0.8) * (lo + (hi - lo) * steady(st, q.id, `techo${b.clubId}`));
  return {
    q, taste, option: tidy(quote * 1.2), lend: 'si',
    money: (t) => (t.kind === 'cesion' ? wage * 0.9 + quote * (t.option ? 0.08 : 0.05) : top * (1 + (t.now ? 0 : taste === 'prisa' ? -0.12 : -0.03)) * (b.kind === 'cesion' ? 0.85 : 1)),
    need: (t) => { if (t.kind === 'cesion') return t.fee + wage * t.share / 100; const e = extras(t, quote, taste); return t.fee * (1 - e.cut * 0.8) + e.plus; },
  };
}
const ratioOf = (s: Side, t: DealTerms): number => s.money(t) / Math.max(1, s.need(t));
/** Lo que piden (o dan) ahora mismo con esas condiciones. Baja con cada ronda. */
function askFee(s: Side, t: DealTerms, greed: number, sale: boolean): Euros {
  const free = { ...t, fee: 0 };
  const one = 1e6;
  const [fn, goal] = sale ? [s.need, s.money(t) / greed] as const : [s.money, s.need(t) * greed] as const;
  const slope = (fn({ ...t, fee: one }) - fn(free)) / one;
  const fee = (goal - fn(free)) / slope;
  return fee <= 0 ? 0 : tidy(fee);
}
const greedOf = (mood: TableMood, start: number): number => 1 + (start - 1) * (1 - X.give) ** mood.rounds;

/* ---------- Comprar ---------- */
export const bidAt = (st: CareerState, id: string): Bid | undefined => dt(st).trade.bids.find((b) => b.playerId === id);
/** Te sientas con su club (o con su agente, si está libre). */
export function sit(st: CareerState, id: string, kind: TradeKind): OfferResult {
  const now = bidAt(st, id);
  if (!now) {
    const lead = findPlayer(st, id);
    // Pedir una cesión siempre se puede; que la den es otra cosa.
    const why = lead?.club && kind === 'cesion' ? blocked(st, lead, 'compra') : null;
    if (why) return { ok: false, reason: why };
    const r = openBid(st, id, kind === 'cesion' ? 'compra' : kind);
    if (!r.ok) return r;
  }
  const bid = bidAt(st, id)!;
  bid.mood ??= freshMood(st, id);
  bid.terms ??= newTerms(kind);
  if (bid.stage === 'club' && !now) bid.terms = newTerms(kind);
  return { ok: true };
}
export function askNow(st: CareerState, bid: Bid, t: DealTerms): { fee: Euros; option: Euros; lend: Side['lend'] } | null {
  const lead = findPlayer(st, bid.playerId);
  if (!lead?.club) return null;
  const s = buying(st, lead);
  const greed = greedOf(bid.mood!, TRADE.price.open);
  return { fee: askFee(s, t, greed, false), option: tidy(s.option * greed), lend: s.lend };
}
const costOf = (r: number): number => X.steps.find(([from]) => r >= from)![1];
const nameOf = (r: number): Answer => (r >= 0.93 ? 'cerca' : r >= 0.82 ? 'sube' : r >= 0.5 ? 'lejos' : 'insulto');
function refuse(mood: TableMood, r: number): Answer {
  mood.rounds++;
  mood.patience = clamp(mood.patience - costOf(r), 0, 100);
  return mood.patience <= X.shut ? 'fuera' : nameOf(r);
}
/** Pones un papel sobre la mesa. */
export function propose(st: CareerState, id: string, t: DealTerms, rng: Rng): { how: Answer; reason?: string } {
  const bid = bidAt(st, id);
  const lead = findPlayer(st, id);
  const m = dt(st);
  if (!bid?.mood || !lead?.club || bid.stage !== 'club') return { how: 'fuera', reason: 'Ya no hay nada que hablar.' };
  if (!windowOf(st).open) return { how: 'fuera', reason: 'El mercado está cerrado.' };
  const dear = tooDear(st, t.fee, t.parts);
  if (dear) return { how: 'sube', reason: dear === 'hoy' ? 'No tienes tanto dinero para fichar. Vende a alguien o prueba a pagarlo en plazos.' : NO_CREDIT };
  const s = buying(st, lead);
  if (t.kind === 'cesion') {
    if (s.lend === 'no' || (s.lend === 'opcion' && !t.option)) { bid.mood.patience = Math.max(0, bid.mood.patience - 10); if (!bid.mood.patience) walk(st, bid, 'club'); return { how: bid.mood.patience ? 'no-cede' : 'fuera' }; }
    if (t.option && t.option < s.option) { const r = refuse(bid.mood, Math.max(0.5, t.option / s.option)); if (r === 'fuera') walk(st, bid, 'club'); return { how: r === 'fuera' ? r : 'opcion-baja' }; }
    const wage = Math.round(fairWage(st, lead.q) * t.share / 100);
    if (wage > m.money.room) return { how: 'sube', reason: 'Su sueldo no cabe en tu presupuesto salarial. Pídeles que paguen una parte.' };
  }
  const r = ratioOf(s, t);
  if (r < 1) { const how = refuse(bid.mood, r); if (how === 'fuera') walk(st, bid, 'club'); return { how }; }
  Object.assign(bid, { terms: { ...t }, fee: t.fee, kind: t.kind, said: 'pactado' });
  if (t.kind === 'cesion') { sign(st, bid, lead, { wage: Math.round(fairWage(st, lead.q) * t.share / 100), years: 1, bonus: 0 }, rng); cancelBid(st, id); }
  else Object.assign(bid, { stage: 'jugador', tries: 0, mood: { ...freshMood(st, `${id}j`) } });
  return { how: 'trato' };
}

/* ---------- El jugador y su agente ---------- */
export interface Pay { wage: Euros; years: number; bonus: 0 | 1 | 2 }
const least = (st: CareerState, lead: Lead, p: Pick<Pay, 'years' | 'bonus'>): Euros => floorWage(st, lead, p.years) * (1 - p.bonus * X.wage.perBonus);
export const bonusOf = (p: Pay): Euros => Math.round(p.wage * X.wage.bonus[p.bonus]!);
export function wageAsk(st: CareerState, bid: Bid, p: Pick<Pay, 'years' | 'bonus'>): Euros {
  const lead = findPlayer(st, bid.playerId);
  return lead ? tidy(least(st, lead, p) * greedOf(bid.mood!, TRADE.wage.open)) : 0;
}
export function proposePay(st: CareerState, id: string, p: Pay, rng: Rng): { how: Answer; reason?: string } {
  const bid = bidAt(st, id);
  const lead = findPlayer(st, id);
  const m = dt(st);
  if (!bid?.mood || bid.stage !== 'jugador' || !lead) return { how: 'fuera', reason: 'Ya no hay nada que hablar.' };
  if (bid.kind === 'compra' && !windowOf(st).open) return { how: 'fuera', reason: 'El mercado está cerrado.' };
  const today = bid.kind === 'libre' || (bid.terms?.now === true && gateOf(st) !== 'verano');
  if (today && p.wage > m.money.room) return { how: 'sube', reason: 'No cabe en tu presupuesto salarial. Mueve fondos hacia sueldos en Dinero, o baja la cifra.' };
  const dear = tooDear(st, bid.kind === 'libre' ? 0 : bid.fee, bid.terms?.parts ?? 1, bonusOf(p));
  if (dear) return { how: 'sube', reason: dear === 'cuotas' ? NO_CREDIT : p.bonus ? 'Con esa prima no te alcanza el dinero para fichar.' : 'Ya no te alcanza el dinero para pagar el traspaso.' };
  const r = p.wage / least(st, lead, p);
  if (r < 1) { const how = refuse(bid.mood, r); if (how === 'fuera') walk(st, bid, 'jugador'); return { how }; }
  if (bid.kind === 'libre') bid.fee = 0;
  sign(st, bid, lead, { wage: Math.round(p.wage), years: p.years, bonus: bonusOf(p) }, rng);
  cancelBid(st, id);
  return { how: 'trato' };
}

/* ---------- Vender ---------- */
export const buyerAt = (st: CareerState, id: string, clubId: string): Buyer | undefined => dt(st).trade.buyers.find((b) => b.playerId === id && b.clubId === clubId);
export function receive(st: CareerState, b: Buyer): void { b.mood ??= freshMood(st, b.playerId + b.clubId); b.terms ??= { ...newTerms(b.kind), fee: b.fee, now: true }; }
/** Cuánto ponen con esas condiciones. */
export function theyGive(st: CareerState, b: Buyer, t: DealTerms): { fee: Euros; option: Euros } {
  const s = selling(st, b);
  const plain = { ...newTerms(b.kind), now: true };
  const start = Math.max(1.02, b.kind === 'compra' ? s.money(plain) / Math.max(1, s.need({ ...plain, fee: b.fee })) : 1.15);
  const greed = greedOf(b.mood!, start);
  return { fee: askFee(s, t, greed, true), option: tidy(s.option / Math.max(1, greed * 0.95)) };
}
/** Lo que les pides. `mine`: aceptas lo que ellos ponen. */
export function demand(st: CareerState, b: Buyer, t: DealTerms): { how: Answer; reason?: string } {
  const why = windowOf(st).open ? stuck(st, b.playerId) : 'El mercado está cerrado.';
  if (why) return { how: 'fuera', reason: why };
  const s = selling(st, b);
  const name = s.q.name;
  if (t.kind === 'cesion' && t.option > s.option) { const how = refuse(b.mood!, Math.max(0.5, s.option / t.option)); if (how === 'fuera') gone(st, b, name); return { how: how === 'fuera' ? how : 'opcion-baja' }; }
  const r = ratioOf(s, t);
  if (r < 1) { const how = refuse(b.mood!, r); if (how === 'fuera') gone(st, b, name); return { how }; }
  sell(st, b, t);
  return { how: 'trato' };
}
function gone(st: CareerState, b: Buyer, who: string): void {
  rejectBuyer(st, b.playerId, b.clubId);
  note(st, 'comprador-fuera', { club: st.clubs.find((c) => c.id === b.clubId)!.identity.name, who });
}

/* ---------- Lo que se hace en una mesa, aparte de poner números ---------- */
/** `ok`: ha salido bien. `gone`: se han levantado. */
export function gesture(st: CareerState, at: Bid | Buyer, move: Move, rng: Rng): { ok: boolean; gone: boolean } {
  const mood = at.mood!;
  const cost = (n: number) => { mood.patience = clamp(mood.patience - n, 0, 100); };
  let ok = true;
  if (move === 'gusto') { mood.asked++; cost(X.ask); }
  else if (move === 'limite') { mood.asked++; cost(X.ask * 3); }
  else if (move === 'descanso') { ok = !mood.rested; if (ok) { mood.rested = true; mood.patience = clamp(mood.patience + X.rest, 0, 100); } }
  else {
    // Apretar, o levantarse esperando que te llamen.
    const [chance, give] = move === 'apretar' ? [X.push.chance, X.push.give] : [X.bluff.chance, X.bluff.give];
    if (move === 'farol') { if (mood.bluffed) return { ok: false, gone: false }; mood.bluffed = true; }
    ok = rng() < chance + mood.patience / 400;
    if (ok) mood.rounds += give / X.give; else cost(X.push.cost);
  }
  const out = mood.patience <= X.shut;
  if (out) { if ('stage' in at) walk(st, at, at.stage === 'club' ? 'club' : 'jugador'); else gone(st, at, myClub(st)!.squad.find((q) => q.id === at.playerId)!.name); }
  return { ok, gone: out };
}
/** Una pregunta que te hacen: acertar el tono les ablanda; fallarlo cansa. */
export function quiz(at: Bid | Buyer, good: -1 | 0 | 1): void {
  const mood = at.mood!;
  mood.quiz = true;
  mood.patience = clamp(mood.patience + (good > 0 ? 12 : good < 0 ? -12 : 0), 1, 100);
  if (good > 0) mood.rounds += 0.6;
}
/** Hasta dónde llegan, dicho a medias. */
export function limitOf(st: CareerState, at: Bid | Buyer, t: DealTerms): Euros {
  if ('stage' in at) { const lead = findPlayer(st, at.playerId)!; return tidy(askFee(buying(st, lead), t, 1.04, false)); }
  return tidy(askFee(selling(st, at), t, 1.04, true));
}
