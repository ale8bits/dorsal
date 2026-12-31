import { TRADE } from '../../config/trade.ts';
import type { Buyer, CareerState, Club } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import type { Rng } from '../core/rng.ts';
import { clubOf, pick } from '../career/world.ts';
import { tidy } from './bids.ts';
import { benches, dice, dt, myClub, note, pct } from './core.ts';
import { post, tell } from './social.ts';
import { book, valueOf } from './finance.ts';
import { findPlayer, part, plant, rankIn, reshapeSquad, stuck, untilOf, windowOf } from './trade.ts';

const S = TRADE.sale;
const no = (reason: string): OfferResult => ({ ok: false, reason });
const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + rng() * (hi - lo);

/** Lo pone en el escaparate, o lo quita. */
export function listPlayer(st: CareerState, id: string, how: 'venta' | 'cesion' | 'no'): OfferResult {
  const { listed } = dt(st).trade;
  if (how === 'no') { delete listed[id]; return { ok: true }; }
  const why = stuck(st, id);
  if (why) return no(why);
  listed[id] = how;
  return { ok: true };
}
export function acceptBuyer(st: CareerState, id: string, clubId: string): OfferResult {
  const m = dt(st);
  const b = m.trade.buyers.find((x) => x.playerId === id && x.clubId === clubId);
  if (!b) return no('Esa oferta ya no está sobre la mesa.');
  if (!windowOf(st).open) return no('El mercado está cerrado.');
  const why = stuck(st, id);
  if (why) return no(why);
  const club = clubOf(st, clubId);
  const star = rankIn(myClub(st)!, myClub(st)!.squad.find((q) => q.id === id)!) < 4;
  const deal = m.deals[id]!;
  const q = part(st, id);
  // Su sueldo deja sitio para otro.
  m.money.room += deal.wage;
  if (b.kind === 'cesion') { m.trade.loans.push({ player: q, wage: deal.wage, until: deal.until, clubId }); note(st, 'sale-cedido', { who: q.name, club: club.identity.name }); return { ok: true }; }
  plant(st, club, q);
  m.money.transfers += Math.round(b.fee * S.back);
  book(st, { ventas: b.fee * (1 - S.back) });
  m.trade.sold += b.fee;
  if (star) m.fans = pct(m.fans + S.fans);
  const g = m.goals.find((x) => x.id === 'ventas');
  if (g) g.now = m.trade.sold;
  post(st, 'venta', { who: q.name }, dice(st));
  note(st, 'vendido', { who: q.name, club: club.identity.name, fee: String(b.fee) });
  return { ok: true };
}
export function rejectBuyer(st: CareerState, id: string, clubId: string): void { const { trade } = dt(st); trade.buyers = trade.buyers.filter((b) => b.playerId !== id || b.clubId !== clubId); }
/** Pedir más: una vez por oferta, y pueden marcharse. */
export function pushBuyer(st: CareerState, id: string, clubId: string, rng: Rng): OfferResult {
  const b = dt(st).trade.buyers.find((x) => x.playerId === id && x.clubId === clubId);
  if (!b || b.kind !== 'compra') return no('Esa oferta ya no está sobre la mesa.');
  if (b.pushed) return no('Ya les hiciste subir una vez. Es su última oferta.');
  if (rng() > S.pushChance) { rejectBuyer(st, id, clubId); note(st, 'comprador-fuera', { club: clubOf(st, clubId).identity.name, who: myClub(st)!.squad.find((q) => q.id === id)!.name }); return { ok: true }; }
  b.fee = tidy(b.fee * S.push); b.pushed = true; b.left = Math.max(b.left, 1);
  return { ok: true };
}

/** Quién podría querer a un jugador así: clubes de su nivel. */
function suitor(st: CareerState, ovr: number, up: boolean, rng: Rng): Club | null {
  const mine = myClub(st)!;
  const list = benches(st).filter((c) => c.id !== mine.id && c.ovr >= ovr - (up ? 3 : 5) && c.ovr <= ovr + (up ? 9 : 4) && (!up || c.reputation >= mine.reputation));
  return list.length ? pick(rng, list) : null;
}
function lookAround(st: CareerState, rng: Rng): void {
  const m = dt(st);
  const club = myClub(st)!;
  const { trade } = m;
  const add = (b: Buyer, name: string) => { trade.buyers.push(b); note(st, 'interes', { club: clubOf(st, b.clubId).identity.name, who: name }); };
  for (const q of club.squad) {
    if (m.deals[q.id]?.loan || trade.buyers.filter((b) => b.playerId === q.id).length >= 2) continue;
    const how = trade.listed[q.id];
    const upset = (m.shape[q.id]?.morale ?? 60) < 35;
    const chance = how === 'venta' ? S.listed : how === 'cesion' ? S.loaned : rankIn(club, q) < 8 ? S.surprise + (upset ? S.upset : 0) : 0;
    if (rng() > chance) continue;
    const to = suitor(st, how === 'cesion' ? q.ovr - 1 : q.ovr, !how, rng);
    if (!to || trade.buyers.some((b) => b.playerId === q.id && b.clubId === to.id)) continue;
    const fee = how === 'cesion' ? 0 : tidy(valueOf(st, q, untilOf(st, q)) * between(rng, how ? S.listedFee : S.surpriseFee));
    add({ playerId: q.id, clubId: to.id, kind: how === 'cesion' ? 'cesion' : 'compra', fee, left: S.left }, q.name);
  }
}
/** Traspasos entre los demás: el jugador se muda de verdad y otro de su puesto hace el camino contrario. */
function others(st: CareerState, rng: Rng): void {
  const m = dt(st);
  const list = benches(st).filter((c) => c.id !== m.clubId);
  const busy = new Set(m.trade.bids.map((b) => b.playerId));
  for (let i = 0, done = 0; i < 40 && done < TRADE.world.perRound; i++) {
    const [from, to] = [pick(rng, list), pick(rng, list)];
    if (from === to || to.ovr < from.ovr - 1 || to.ovr > from.ovr + 9) continue;
    const star = [...from.squad].sort((a, b) => b.ovr - a.ovr)[Math.floor(rng() * 5)]!;
    const back = to.squad.filter((q) => q.position === star.position && q.ovr <= star.ovr && !busy.has(q.id)).sort((a, b) => b.ovr - a.ovr)[0];
    if (!back || busy.has(star.id) || star.ovr < to.ovr - 3) continue;
    reshapeSquad(st, from, () => { from.squad[from.squad.indexOf(star)] = { ...back, jersey: star.jersey }; });
    reshapeSquad(st, to, () => { to.squad[to.squad.indexOf(back)] = { ...star, jersey: back.jersey }; });
    if (from.tier <= 2 || from.competitionId === myClub(st)?.competitionId) tell(st, 'fichaje', to.id, { who: star.name, club: to.identity.name, from: from.identity.name });
    done++;
  }
}
/** Lo que se mueve en el mercado tras cada fecha. */
export function turnTrade(st: CareerState, rng: Rng): void {
  const m = dt(st);
  const { trade } = m;
  for (const b of trade.buyers) b.left--;
  trade.buyers = trade.buyers.filter((b) => b.left > 0);
  for (const [id, until] of Object.entries(trade.shut)) if (until <= m.clock) delete trade.shut[id];
  const w = windowOf(st);
  if (!w.open) { trade.buyers = []; trade.bids = trade.bids.filter((b) => b.kind === 'libre'); }
  trade.bids = trade.bids.filter((b) => { const lead = findPlayer(st, b.playerId); return lead !== null && (lead.club?.id ?? null) === b.clubId; });
  if (!w.open) return;
  others(st, rng);
  if (m.clubId) lookAround(st, rng);
}
