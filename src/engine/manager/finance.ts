import { MANAGER } from '../../config/manager.ts';
import { TEAM } from '../../config/team.ts';
import { TRADE } from '../../config/trade.ts';
import type { CareerState, Club, Deal, Euros, FlowId, Flows, Money, SquadPlayer } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { marketValue, weeklyWage } from '../career/market.ts';
import { dice, dt, myClub, note, pct } from './core.ts';
import { staffBill } from './staff.ts';
import { part, stuck, toFree } from './trade.ts';

const F = MANAGER.money;
const Q = MANAGER.squad;

export const valueOf = (st: CareerState, q: SquadPlayer, until: number): Euros =>
  marketValue({ ovr: q.ovr, potential: q.potential, age: ageAt(q.birth, st.date), contractYearsLeft: Math.max(0, until - st.date.year), form: 0 });
/** Sueldo de mercado de un jugador, con un contrato normal por delante. */
export const fairWage = (st: CareerState, q: SquadPlayer): Euros => weeklyWage(valueOf(st, q, st.date.year + 3), 'estandar');
export const billOf = (st: CareerState): Euros => {
  const m = dt(st);
  const club = myClub(st);
  return club ? club.squad.reduce((sum, q) => sum + (m.deals[q.id]?.wage ?? 0), 0) : 0;
};

/** Contratos de quien aún no lo tiene: toda la plantilla al llegar, y los que suben después. */
export function signSquad(st: CareerState, club: Club): void {
  const m = dt(st);
  const rng = dice(st);
  const [lo, hi] = Q.deal;
  const deals: Record<string, Deal> = {};
  for (const q of club.squad) deals[q.id] = m.deals[q.id] ?? { wage: fairWage(st, q), until: st.date.year + lo + Math.floor(rng() * (hi - lo + 1)) };
  m.deals = deals;
  m.picks = m.picks.filter((id) => deals[id]);
}
/** Las cuentas de un club según su tamaño, para enseñarlas antes de firmar y para empezar con ellas. */
export function moneyFor(st: CareerState, club: Club): Money {
  const scale = club.squad.reduce((sum, q) => sum + fairWage(st, q), 0);
  const purse = club.now?.purse ?? 1;
  return { balance: Math.round(scale * F.balance * purse), scale, season: {}, sheets: [], ...splitOf(scale * F.pot * purse, F.split.start) };
}
/** Un mismo dinero, repartido entre traspasos y sueldos de un año. */
export const splitOf = (pot: Euros, share: number): Pick<Money, 'transfers' | 'room'> =>
  ({ transfers: Math.round(pot * share / 100), room: Math.round(pot * (100 - share) / 100 / F.weeksPerYear) });
export const potOf = (money: Pick<Money, 'transfers' | 'room'>): Euros => money.transfers + money.room * F.weeksPerYear;
/** Parte de los fondos que va a traspasos, en %. */
export const shareOf = (money: Pick<Money, 'transfers' | 'room'>): number => { const pot = potOf(money); return pot > 0 ? Math.round(money.transfers / pot * 100) : F.split.start; };
/** El deslizador de la directiva: mueve fondos sin crear ni perder dinero. */
export function setSplit(st: CareerState, share: number): OfferResult {
  const m = dt(st);
  if (!m.clubId) return { ok: false, reason: 'No diriges ningún club.' };
  if (!Number.isFinite(share)) return { ok: false, reason: 'Reparto no válido.' };
  Object.assign(m.money, splitOf(potOf(m.money), clamp(Math.round(share / F.split.step) * F.split.step, F.split.min, F.split.max)));
  return { ok: true };
}

/** Lo que llena el estadio: la grada contigo y la racha. */
export function crowdOf(st: CareerState): number {
  const m = dt(st);
  const [lo, hi] = F.crowd;
  const run = m.form.findIndex((r) => r <= 0);
  return clamp(lo + (hi - lo) * m.fans / 100 + Math.min(F.streakMax, run < 0 ? m.form.length : run) * F.streak, 0, 1);
}
/** Apunta ingresos y gastos de una fecha. Devuelve lo que queda. */
export function book(st: CareerState, flows: Flows): Euros {
  const { money } = dt(st);
  let total = 0;
  const clean: Flows = {};
  for (const [id, v] of Object.entries(flows) as [FlowId, Euros][]) {
    const n = Math.round(v);
    if (!n) continue;
    clean[id] = n;
    money.season[id] = (money.season[id] ?? 0) + n;
    total += n;
  }
  const before = money.balance;
  money.balance += total;
  if (!total && !Object.keys(clean).length) return 0;
  money.sheets = [{ date: { ...st.date }, flows: clean, total }, ...money.sheets].slice(0, F.sheets);
  if (before >= 0 && money.balance < 0) note(st, 'caja-roja');
  return total;
}
/** Apunta en las cuentas del curso algo que ya se ha movido en el presupuesto de fichajes. */
export function ledger(st: CareerState, flows: Flows): void {
  const { money } = dt(st);
  for (const [id, v] of Object.entries(flows) as [FlowId, Euros][]) if (Math.round(v)) money.season[id] = (money.season[id] ?? 0) + Math.round(v);
}
/** Todo el dinero del club: la caja y lo apartado para fichar. */
export const wealthOf = (money: Pick<Money, 'balance' | 'transfers'>): Euros => money.balance + money.transfers;
/** Lo de todas las semanas: patrocinio y televisión contra sueldos, cuerpo técnico e instalaciones. */
export function weeklyFlows(st: CareerState, weeks: number): Flows {
  const { money, fans } = dt(st);
  return {
    patrocinio: money.scale * F.sponsors * (0.85 + fans / 100 * 0.3) * weeks, television: money.scale * F.television * weeks,
    sueldos: -billOf(st) * weeks, 'cuerpo-tecnico': -(money.scale * TEAM.staff.base + staffBill(st)) * weeks, instalaciones: -money.scale * F.upkeep * weeks, cantera: -money.scale * TRADE.academy.keep * dt(st).academy.level * weeks,
  };
}
export const gateFor = (st: CareerState, cup: boolean): Euros => dt(st).money.scale * F.gate * crowdOf(st) * (cup ? F.cupGate : 1);

const find = (st: CareerState, id: string): SquadPlayer | undefined => myClub(st)?.squad.find((q) => q.id === id);
/** Lo que cuesta romper un contrato hoy. */
export function severanceOf(st: CareerState, id: string): Euros {
  const deal = dt(st).deals[id];
  return deal ? Math.round(deal.wage * Math.max(0.5, deal.until - st.date.year) * F.weeksPerYear * Q.severance) : 0;
}
export function release(st: CareerState, id: string): OfferResult {
  const m = dt(st);
  const club = myClub(st);
  const q = find(st, id);
  if (!club || !q) return { ok: false, reason: 'Ese jugador no está en tu plantilla.' };
  const why = stuck(st, id);
  if (why) return { ok: false, reason: why };
  const cost = severanceOf(st, id);
  if (cost > m.money.transfers) return { ok: false, reason: 'No te alcanza el presupuesto de traspasos para pagarle la salida.' };
  const star = [...club.squad].sort((a, b) => b.ovr - a.ovr).findIndex((x) => x.id === id) < 4;
  m.money.transfers -= cost; ledger(st, { sueldos: -cost });
  m.money.room += m.deals[id]!.wage;
  toFree(st, part(st, id));
  if (star) m.fans = pct(m.fans + Q.starFans);
  note(st, 'baja', { who: q.name });
  return { ok: true };
}
/** Lo que pide por firmar tres años más. */
export function renewalOf(st: CareerState, id: string): { wage: Euros; extra: Euros; until: number } | null {
  const q = find(st, id);
  const deal = dt(st).deals[id];
  if (!q || !deal || deal.loan) return null;
  const wage = Math.max(deal.wage, Math.round(fairWage(st, q) * Q.renew));
  return { wage, extra: wage - deal.wage, until: st.date.year + Q.years };
}
export function renew(st: CareerState, id: string): OfferResult {
  const m = dt(st);
  const ask = renewalOf(st, id);
  if (!ask) return { ok: false, reason: 'No puedes renovar a ese jugador.' };
  if (ask.until <= m.deals[id]!.until) return { ok: false, reason: 'Ya tiene contrato hasta esa fecha o más.' };
  if (ask.extra > m.money.room) return { ok: false, reason: 'No cabe en tu presupuesto salarial. Mueve fondos hacia sueldos en Finanzas.' };
  m.money.room -= ask.extra;
  m.deals[id] = { wage: ask.wage, until: ask.until };
  note(st, 'renovado', { who: find(st, id)!.name, until: String(ask.until) });
  return { ok: true };
}
/** Fija o suelta a un titular. */
export function pinPlayer(st: CareerState, id: string): OfferResult {
  const m = dt(st);
  if (!find(st, id)) return { ok: false, reason: 'Ese jugador no está en tu plantilla.' };
  if (m.picks.includes(id)) { m.picks = m.picks.filter((x) => x !== id); return { ok: true }; }
  if (m.picks.length >= Q.picks) return { ok: false, reason: `Solo puedes fijar a ${Q.picks}. Suelta antes a otro.` };
  m.picks.push(id);
  return { ok: true };
}
