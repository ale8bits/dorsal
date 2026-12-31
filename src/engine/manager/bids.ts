import { TRADE } from '../../config/trade.ts';
import type { Bid, CareerState, Euros, TradeKind } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { dt, myClub, note, pct } from './core.ts';
import { fairWage, valueOf } from './finance.ts';
import { post } from './social.ts';
import { syncShape } from './shape.ts';
import { findPlayer, interestOf, join, pluck, priceOf, rankIn, untilOf, wageFor, windowOf, type Lead } from './trade.ts';

const no = (reason: string): OfferResult => ({ ok: false, reason });
const W = TRADE.wage;
const bidOf = (st: CareerState, id: string): Bid | undefined => dt(st).trade.bids.find((b) => b.playerId === id);
const drop = (st: CareerState, id: string): void => { const t = dt(st).trade; t.bids = t.bids.filter((b) => b.playerId !== id); };
/** Se rompe la negociación y no quieren oír hablar de ti en un tiempo. */
function walk(st: CareerState, bid: Bid, why: 'club' | 'jugador'): void {
  const m = dt(st);
  drop(st, bid.playerId);
  m.trade.shut[bid.playerId] = m.clock + TRADE.sulk;
  note(st, why === 'club' ? 'trato-roto' : 'trato-no', { who: bid.name });
}
/** Por qué no se puede empezar a negociar; `null` si se puede. */
export function blocked(st: CareerState, lead: Lead, kind: TradeKind): string | null {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return 'No diriges ningún club.';
  if (kind !== 'libre' && !windowOf(st).open) return 'El mercado está cerrado. Solo puedes firmar a jugadores libres.';
  if (club.squad.length >= TRADE.maxSquad) return `No caben más de ${TRADE.maxSquad} jugadores.`;
  if ((m.trade.shut[lead.q.id] ?? 0) > m.clock) return 'Se levantaron de la mesa. Deja pasar un tiempo.';
  if (interestOf(st, lead) < TRADE.interest.refuse) return 'No le interesa tu club: apunta más alto.';
  if (kind === 'cesion' && lead.club && rankIn(lead.club, lead.q) < 9) return 'Es importante para su club: no lo ceden.';
  return null;
}
export function openBid(st: CareerState, id: string, kind: TradeKind): OfferResult {
  const { trade } = dt(st);
  const lead = findPlayer(st, id);
  if (!lead || (kind === 'libre') !== (lead.club === null)) return no('Ese jugador ya no está disponible.');
  if (bidOf(st, id)) return no('Ya estás negociando por él.');
  if (trade.bids.length >= TRADE.maxBids) return no(`Solo puedes llevar ${TRADE.maxBids} negociaciones a la vez.`);
  const why = blocked(st, lead, kind);
  if (why) return no(why);
  const { q, club } = lead;
  const wage = Math.round(wageFor(st, lead) * (kind === 'cesion' ? TRADE.loan.wage : W.open));
  const fee = kind === 'compra' ? priceOf(st, club!, q) * TRADE.price.open : kind === 'cesion' ? valueOf(st, q, untilOf(st, q)) * TRADE.loan.fee : fairWage(st, q) * W.bonus;
  trade.bids.push({ playerId: id, name: q.name, clubId: club?.id ?? null, kind, stage: kind === 'compra' ? 'club' : 'jugador', fee: tidy(fee), wage: tidy(wage), years: kind === 'cesion' ? 1 : 3, tries: 0, said: 'abre' });
  return { ok: true };
}
/** Tres cifras: importes que se leen bien. */
export const tidy = (v: Euros): Euros => { const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 2); return Math.max(1, Math.round(v / step) * step); };

/** Tu oferta al club. */
export function offerFee(st: CareerState, id: string, amount: Euros): OfferResult {
  const m = dt(st);
  const bid = bidOf(st, id);
  const lead = findPlayer(st, id);
  if (!bid || bid.stage !== 'club') return no('No hay nada que hablar con su club.');
  if (!lead?.club) { drop(st, id); return no('Ese jugador ya no está en ese club.'); }
  if (!windowOf(st).open) return no('El mercado está cerrado.');
  if (!Number.isFinite(amount) || amount <= 0) return no('Oferta no válida.');
  if (amount > m.money.transfers) return no('No tienes tanto presupuesto de fichajes.');
  const least = priceOf(st, lead.club, lead.q);
  if (amount >= least) { Object.assign(bid, { stage: 'jugador', fee: Math.round(Math.min(amount, bid.fee)), tries: 0, said: 'pactado' }); return { ok: true }; }
  bid.tries++;
  if (amount < least * TRADE.price.insult || bid.tries >= TRADE.tries) { walk(st, bid, 'club'); return { ok: true }; }
  bid.said = amount > least * 0.88 ? 'cerca' : 'sube';
  bid.fee = tidy(Math.max(least, (bid.fee + Math.max(amount, least * 0.9)) / 2));
  return { ok: true };
}
/** Lo que aceptaría de sueldo por esos años. Los que rinden quieren contrato largo; los mayores también. */
const floorWage = (st: CareerState, lead: Lead, years: number): Euros => wageFor(st, lead) * (1 + Math.abs(years - 3) * W.year);
/** Tu oferta al jugador. Si dice que sí, firma. */
export function offerWage(st: CareerState, id: string, wage: Euros, years: number, rng: Rng): OfferResult {
  const m = dt(st);
  const bid = bidOf(st, id);
  const lead = findPlayer(st, id);
  if (!bid || bid.stage !== 'jugador') return no('Primero hay que cerrar el traspaso con su club.');
  if (!lead) { drop(st, id); return no('Ese jugador ya no está disponible.'); }
  if (bid.kind !== 'libre' && !windowOf(st).open) return no('El mercado está cerrado.');
  if (!Number.isFinite(wage) || wage <= 0 || !Number.isInteger(years) || years < 1 || years > 5) return no('Oferta no válida.');
  if (myClub(st)!.squad.length >= TRADE.maxSquad) return no(`No caben más de ${TRADE.maxSquad} jugadores.`);
  if (bid.fee > m.money.transfers) return no('No te alcanza el presupuesto de fichajes.');
  if (wage > m.money.room) return no('No cabe en tu presupuesto salarial. Mueve fondos hacia sueldos en Finanzas.');
  const least = bid.kind === 'cesion' ? bid.wage * 0.999 : floorWage(st, lead, years);
  if (wage < least) {
    bid.tries++;
    if (wage < least * W.insult || bid.tries >= TRADE.tries) { walk(st, bid, 'jugador'); return { ok: true }; }
    bid.said = wage > least * 0.9 ? 'cerca' : 'sube';
    bid.wage = tidy(Math.max(least, (bid.wage + Math.max(wage, least * 0.9)) / 2));
    return { ok: true };
  }
  sign(st, bid, lead, Math.round(wage), years, rng);
  return { ok: true };
}
function sign(st: CareerState, bid: Bid, lead: Lead, wage: Euros, years: number, rng: Rng): void {
  const m = dt(st);
  const { q, club } = lead;
  const star = rankIn(myClub(st)!, q) < 3;
  const option = tidy(valueOf(st, q, untilOf(st, q)) * TRADE.loan.option);
  m.money.transfers -= bid.fee;
  m.money.room -= wage;
  m.trade.spent += bid.fee;
  if (club) pluck(st, club, q.id, rng); else m.trade.free = m.trade.free.filter((x) => x.id !== q.id);
  const until = bid.kind === 'cesion' ? st.season.year + 1 : st.season.year + years;
  join(st, q, { wage, until, ...(bid.kind === 'cesion' ? { loan: { from: club!.id, option } } : {}) });
  syncShape(st);
  m.trade.watch = m.trade.watch.filter((x) => x !== q.id);
  drop(st, q.id);
  if (bid.kind !== 'libre' || star) post(st, 'fichaje', { who: q.name }, rng);
  if (star) m.fans = pct(m.fans + 4);
  const g = m.goals.find((x) => x.id === 'estrella');
  if (g && bid.kind !== 'cesion') g.now = Math.max(g.now, q.ovr);
  note(st, bid.kind === 'cesion' ? 'llega-cedido' : 'llega', { who: q.name, from: club?.identity.name ?? 'libre', ovr: String(q.ovr) });
}
export function cancelBid(st: CareerState, id: string): void { drop(st, id); }
/** Quedarse a un cedido por lo pactado. */
export function keepLoan(st: CareerState, id: string): OfferResult {
  const m = dt(st);
  const deal = m.deals[id];
  const q = myClub(st)?.squad.find((x) => x.id === id);
  if (!q || !deal?.loan) return no('Ese jugador no está cedido contigo.');
  if (deal.loan.option > m.money.transfers) return no('No te alcanza el presupuesto de fichajes.');
  const wage = Math.max(deal.wage, fairWage(st, q));
  if (wage - deal.wage > m.money.room) return no('Su sueldo completo no cabe en tu presupuesto salarial.');
  m.money.transfers -= deal.loan.option; m.money.room -= wage - deal.wage; m.trade.spent += deal.loan.option;
  m.deals[id] = { wage, until: st.season.year + 3 };
  const g = m.goals.find((x) => x.id === 'estrella');
  if (g) g.now = Math.max(g.now, q.ovr);
  note(st, 'se-queda', { who: q.name });
  return { ok: true };
}
export function toggleWatch(st: CareerState, id: string): OfferResult {
  const { trade } = dt(st);
  if (trade.watch.includes(id)) trade.watch = trade.watch.filter((x) => x !== id);
  else trade.watch = [id, ...trade.watch].slice(0, TRADE.scouts.watch);
  return { ok: true };
}
/** Lo que le gustas, en palabras de su agente. */
export const mood = (st: CareerState, lead: Lead): 'encantado' | 'abierto' | 'dudas' | 'no' => { const v = clamp(interestOf(st, lead), -99, 99); return v >= 8 ? 'encantado' : v >= -8 ? 'abierto' : v >= TRADE.interest.refuse ? 'dudas' : 'no'; };
