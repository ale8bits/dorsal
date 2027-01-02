import { TRADE } from '../../config/trade.ts';
import type { Bid, Buyer, CareerState, Euros, FlowId, DealTerms, Going } from '../../types/index.ts';
import type { Rng } from '../core/rng.ts';
import { clubOf } from '../career/world.ts';
import { dice, dt, myClub, note, pct } from './core.ts';
import { fairWage, ledger, moneyFor, valueOf } from './finance.ts';
import { syncShape } from './shape.ts';
import { post } from './social.ts';
import { findPlayer, gateOf, join, leavingSoon, part, plant, pluck, rankIn, untilOf, type Lead } from './trade.ts';

/** Tres cifras: importes que se leen bien. */
export const tidy = (v: Euros): Euros => { const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 2); return Math.max(1, Math.round(v / step) * step); };
/** Sale de lo que hay para fichar, y queda apuntado en las cuentas del curso. */
export function spend(st: CareerState, id: FlowId, amount: Euros): void {
  dt(st).money.transfers -= Math.round(amount);
  ledger(st, { [id]: -amount });
}
export const owned = (st: CareerState, id: string): boolean => (dt(st).trade.coming ?? []).some((c) => c.playerId === id);
/** Sitios libres en la plantilla, hoy o para el curso que viene. */
export function seats(st: CareerState, later: boolean): number {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return 0;
  if (!later) return TRADE.maxSquad - club.squad.length - (m.trade.coming ?? []).filter((c) => c.at === 'invierno').length + leavingSoon(st).length;
  const stay = club.squad.filter((q) => !m.deals[q.id]?.loan && (m.deals[q.id]?.until ?? 9999) > st.season.year + 1 && !m.trade.going?.some((g) => g.playerId === q.id)).length;
  return TRADE.maxSquad - stay - m.trade.loans.length - (m.trade.coming?.length ?? 0);
}
/** Lo que sale de caja el día de la firma. */
export const upfront = (fee: Euros, parts: number): Euros => Math.round(fee / parts);

/** Lo que te queda por comprometer en cuotas para el curso que viene: lo que ya debes cuenta, y lo que te deben también. */
export function credit(st: CareerState): Euros {
  const club = myClub(st);
  if (!club) return 0;
  return Math.max(0, Math.round(moneyFor(st, club).transfers * TRADE.table.credit + (dt(st).trade.dues ?? []).reduce((n, d) => n + d.amount, 0)));
}
/** Por qué no puedes pagar eso; `null` si puedes. A plazos cuentan todas las cuotas, no solo la de hoy. */
export function tooDear(st: CareerState, fee: Euros, parts: number, bonus: Euros = 0): 'hoy' | 'cuotas' | null {
  const each = upfront(fee, parts);
  if (each + bonus > dt(st).money.transfers) return 'hoy';
  // Si ya tienes todo el dinero, aplazarlo no te endeuda.
  return parts > 1 && fee + bonus > dt(st).money.transfers && each > credit(st) ? 'cuotas' : null;
}

const WHEN = { invierno: 'cuando abra el mercado de invierno', verano: 'al acabar el curso' } as const;
/** Firma quien llega. Un traspaso se incorpora al acabar el curso, salvo que se pacte el primer mercado que haya; los cedidos, en ese mercado; los libres, hoy. */
export function sign(st: CareerState, bid: Bid, lead: Lead, pay: { wage: Euros; years: number; bonus: Euros }, rng: Rng): void {
  const m = dt(st);
  const { q, club } = lead;
  const { terms } = bid;
  const star = rankIn(myClub(st)!, q) < 3;
  const gate = bid.kind === 'libre' ? 'hoy' : bid.kind === 'compra' && !terms?.now ? 'verano' : gateOf(st);
  const parts = terms?.parts ?? 1;
  const first = upfront(bid.fee, parts);
  spend(st, 'fichajes', first + pay.bonus);
  if (parts > 1) (m.trade.dues ??= []).push({ name: q.name, amount: -first, left: parts - 1 });
  m.trade.spent += bid.fee;
  if (gate !== 'verano') m.money.room -= pay.wage;
  m.trade.watch = m.trade.watch.filter((x) => x !== q.id);
  if (bid.kind !== 'libre' || star) post(st, 'fichaje', { who: q.name }, rng);
  if (star) m.fans = pct(m.fans + 4);
  const g = m.goals.find((x) => x.id === 'estrella');
  if (g && bid.kind !== 'cesion') g.now = Math.max(g.now, q.ovr);
  const vars = { who: q.name, from: club?.identity.name ?? 'libre', ovr: String(q.ovr) };
  const option = terms ? terms.option : tidy(valueOf(st, q, untilOf(st, q)) * TRADE.loan.option);
  if (gate !== 'hoy') {
    (m.trade.coming ??= []).push({ playerId: q.id, name: q.name, clubId: club!.id, wage: pay.wage, years: pay.years, fee: bid.fee, resale: terms?.resale ?? 0, ...(gate === 'invierno' ? { at: gate } : {}), ...(bid.kind === 'cesion' ? { loan: option } : {}) });
    if (gate === 'verano' && bid.kind === 'compra') note(st, 'firmado', vars); else note(st, 'firmado-luego', { ...vars, when: WHEN[gate] });
    return;
  }
  if (club) pluck(st, club, q.id, rng); else m.trade.free = m.trade.free.filter((x) => x.id !== q.id);
  join(st, q, { wage: pay.wage, until: bid.kind === 'cesion' ? st.season.year + 1 : st.season.year + pay.years, ...(bid.kind === 'cesion' ? { loan: { from: club!.id, option } } : terms?.resale ? { resale: { to: club!.id, pct: terms.resale } } : {}) });
  syncShape(st);
  note(st, bid.kind === 'cesion' ? 'llega-cedido' : 'llega', vars);
}

/** Ya tiene club, pero se queda hasta que abra el mercado. */
function leaveLater(st: CareerState, g: Going): void {
  const { trade } = dt(st);
  (trade.going ??= []).push(g);
  delete trade.listed[g.playerId];
  trade.buyers = trade.buyers.filter((x) => x.playerId !== g.playerId);
}
/** Se marcha cedido: el otro club paga su parte del sueldo. */
function lend(st: CareerState, id: string, clubId: string, loan: NonNullable<Going['loan']>): void {
  const m = dt(st);
  const deal = m.deals[id]!;
  const player = part(st, id);
  m.money.room += Math.round(deal.wage * loan.share / 100);
  m.trade.loans.push({ player, wage: deal.wage, until: deal.until, clubId, ...(loan.option ? { option: loan.option } : {}) });
}
/** Se cierra la salida de uno de los tuyos. */
export function sell(st: CareerState, b: Buyer, terms: DealTerms): void {
  const m = dt(st);
  const club = clubOf(st, b.clubId);
  const mine = myClub(st)!;
  const q = mine.squad.find((x) => x.id === b.playerId)!;
  const deal = m.deals[q.id]!;
  const star = rankIn(mine, q) < 4;
  const { fee, parts, resale } = terms;
  // Si al ficharle prometiste una parte, sale de aquí.
  const cut = terms.kind === 'compra' && deal.resale ? fee * deal.resale.pct / 100 : 0;
  const first = upfront(fee, parts);
  const net = first - cut;
  if (fee) {
    m.money.transfers += Math.round(net * TRADE.sale.back);
    m.money.balance += Math.round(net * (1 - TRADE.sale.back));
    ledger(st, { ventas: net });
  }
  if (parts > 1) (m.trade.dues ??= []).push({ name: q.name, amount: first, left: parts - 1 });
  if (terms.kind === 'cesion') {
    const gate = gateOf(st);
    const loan = { share: terms.share, option: terms.option };
    if (gate !== 'hoy') { leaveLater(st, { playerId: q.id, clubId: b.clubId, loan, ...(gate === 'invierno' ? { at: gate } : {}) }); note(st, 'sale-luego', { who: q.name, club: club.identity.name, when: WHEN[gate] }); return; }
    lend(st, q.id, b.clubId, loan);
    note(st, 'sale-cedido', { who: q.name, club: club.identity.name });
    return;
  }
  m.trade.sold += fee;
  if (star) m.fans = pct(m.fans + TRADE.sale.fans);
  const g = m.goals.find((x) => x.id === 'ventas');
  if (g) g.now = m.trade.sold;
  if (resale) (m.trade.cuts ??= {})[q.id] = resale;
  post(st, 'venta', { who: q.name }, dice(st));
  const vars = { who: q.name, club: club.identity.name, fee: String(fee) };
  const gate = terms.now ? gateOf(st) : 'verano';
  if (gate !== 'hoy') {
    leaveLater(st, { playerId: q.id, clubId: b.clubId, ...(gate === 'invierno' ? { at: gate } : {}) });
    if (gate === 'verano') note(st, 'sale-verano', vars); else note(st, 'sale-luego', { ...vars, when: WHEN[gate] });
    return;
  }
  part(st, q.id);
  // Su sueldo deja sitio para otro.
  m.money.room += deal.wage;
  plant(st, club, q);
  note(st, 'vendido', vars);
}

/** Abre un mercado: se van los que habías vendido y llegan los que habías firmado. En invierno, solo los que lo pactaron así. */
export function crossings(st: CareerState, rng: Rng, winter = false): void {
  const m = dt(st);
  const mine = myClub(st);
  if (!mine) return;
  const due = (x: { at?: 'invierno' }): boolean => !winter || x.at === 'invierno';
  for (const g of (m.trade.going ?? []).filter(due)) {
    if (!mine.squad.some((q) => q.id === g.playerId)) continue;
    if (g.loan) { lend(st, g.playerId, g.clubId, g.loan); continue; }
    if (winter) m.money.room += m.deals[g.playerId]!.wage;
    plant(st, clubOf(st, g.clubId), part(st, g.playerId));
  }
  const came: string[] = [];
  for (const c of (m.trade.coming ?? []).filter(due)) {
    const lead = findPlayer(st, c.playerId);
    if (!lead) continue;
    const { q } = lead;
    if (lead.club) pluck(st, lead.club, q.id, rng); else m.trade.free = m.trade.free.filter((x) => x.id !== q.id);
    // Los años se cuentan desde el verano en que empieza o empezó el curso que juega.
    const from = winter ? st.season.year : st.season.year + 1;
    if (c.loan !== undefined) { join(st, q, { wage: c.wage, until: from + 1, loan: { from: lead.club?.id ?? c.clubId, option: c.loan } }); came.push(q.name); continue; }
    join(st, q, { wage: Math.max(c.wage, Math.round(fairWage(st, q) * 0.5)), until: from + c.years, ...(c.resale ? { resale: { to: c.clubId, pct: c.resale } } : {}) });
    came.push(q.name);
  }
  if (came.length) note(st, 'llegan', { list: came.join(', ') });
  m.trade.going = (m.trade.going ?? []).filter((g) => !due(g)); m.trade.coming = (m.trade.coming ?? []).filter((c) => !due(c));
  syncShape(st);
}
/** Plazos que vencen con el curso nuevo. Devuelve lo que suma o resta a lo que hay para fichar. */
export function settleDues(st: CareerState): Euros {
  const m = dt(st);
  const dues = m.trade.dues ?? [];
  const total = dues.reduce((n, d) => n + d.amount, 0);
  m.trade.dues = dues.map((d) => ({ ...d, left: d.left - 1 })).filter((d) => d.left > 0);
  return Math.round(total);
}
