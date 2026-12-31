import { TRADE } from '../../config/trade.ts';
import type { CareerState, Club, Euros, ScoutLine, ScoutProfile, SquadPlayer } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { ageAt } from '../core/calendar.ts';
import type { Rng } from '../core/rng.ts';
import { lineOf } from '../match/formations.ts';
import { makeKid } from './academy.ts';
import { benches, dt, myClub, note } from './core.ts';
import { valueOf, ledger } from './finance.ts';
import { levelOfStaff } from './lineup.ts';
import { interestOf, priceOf, untilOf } from './trade.ts';

const K = TRADE.scouts;
export const WORLD = 'mundo';
const no = (reason: string): OfferResult => ({ ok: false, reason });
/** Países a los que se puede mandar a alguien. */
export const regionsOf = (st: CareerState): string[] => [WORLD, ...new Set(benches(st).map((c) => c.identity.country.toUpperCase()))];
export const slotsOf = (st: CareerState): number => K.slots[levelOfStaff(dt(st), 'ojeador')]!;
export const tripCost = (st: CareerState): Euros => Math.round(dt(st).money.scale * K.cost);
export function sendScout(st: CareerState, region: string, line: ScoutLine, profile: ScoutProfile): OfferResult {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return no('No diriges ningún club.');
  if (!regionsOf(st).includes(region)) return no('Ahí no tenemos a nadie.');
  if (m.trade.missions.length >= slotsOf(st)) return no('Tus ojeadores ya están de viaje.');
  const cost = tripCost(st);
  if (cost > m.money.transfers) return no('No te alcanza para el viaje.');
  m.money.transfers -= cost; ledger(st, { 'cuerpo-tecnico': -cost });
  m.trade.missions.push({ id: `v${m.clock}-${m.trade.missions.length}-${region}`, region, line, profile, left: K.weeks + (region === club.identity.country.toUpperCase() ? 0 : K.abroad) });
  return { ok: true };
}
/** Lo bien que encaja con lo que pediste; `null` si no vale. */
function score(st: CareerState, club: Club, from: Club, q: SquadPlayer, profile: ScoutProfile): number | null {
  const age = ageAt(q.birth, st.date);
  if (interestOf(st, { q, club: from }) < TRADE.interest.refuse) return null;
  const price = priceOf(st, from, q);
  const cash = Math.max(1, dt(st).money.transfers);
  if (profile === 'promesa') return age <= 21 && q.potential >= club.ovr + 2 ? q.potential * 2 - price / cash * 12 : null;
  if (profile === 'listo') return q.ovr >= club.ovr - 1 && age <= 31 ? q.ovr * 2 - price / cash * 14 : null;
  return q.ovr >= club.ovr - 4 && price <= cash ? q.ovr * 1.5 - price / Math.max(1, valueOf(st, q, untilOf(st, q))) * 6 - price / cash * 20 : null;
}
export function turnScouts(st: CareerState, rng: Rng): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return;
  const level = levelOfStaff(m, 'ojeador');
  for (const t of m.trade.missions) t.left--;
  const back = m.trade.missions.filter((t) => t.left <= 0);
  m.trade.missions = m.trade.missions.filter((t) => t.left > 0);
  for (const t of back) {
    const kids: string[] = [];
    let found: string[] = [];
    if (t.profile === 'juvenil') {
      for (let i = 0; i < 1 + (level >= 3 ? 1 : 0) + (rng() < 0.4 ? 1 : 0); i++) { const k = makeKid(st, club, rng, 50 + i, 2 + level); m.academy.kids.push(k); kids.push(k.name); }
      m.academy.kids = m.academy.kids.sort((a, b) => b.potential - a.potential).slice(0, TRADE.academy.cap + 4);
    } else {
      const pool = benches(st).filter((c) => c.id !== club.id && (t.region === WORLD || c.identity.country.toUpperCase() === t.region));
      found = pool.flatMap((from) => from.squad.filter((q) => t.line === 'todas' || lineOf(q.position) === t.line).map((q) => ({ id: q.id, v: score(st, club, from, q, t.profile) }))).filter((x): x is { id: string; v: number } => x.v !== null)
        .map((x) => ({ ...x, v: x.v + rng() * K.noise * (6 - level) / 3 })).sort((a, b) => b.v - a.v).slice(0, K.found[0] + Math.ceil(level / 2)).map((x) => x.id);
      m.trade.seen = [...new Set([...found, ...m.trade.seen])].slice(0, 160);
    }
    m.trade.reports = [{ id: t.id, date: { ...st.date }, region: t.region, profile: t.profile, found, kids }, ...m.trade.reports].slice(0, K.reports);
    note(st, found.length || kids.length ? 'informe' : 'informe-vacio', { region: t.region, n: String(found.length + kids.length) });
  }
}
