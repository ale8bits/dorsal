import { TRADE } from '../../config/trade.ts';
import { MANAGER } from '../../config/manager.ts';
import type { Academy, CareerState, Club, Euros, Kid, Position } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { pick } from '../career/world.ts';
import { dice, dt, myClub, note } from './core.ts';
import { post } from './social.ts';
import { fairWage, ledger } from './finance.ts';
import { levelOfStaff } from './lineup.ts';
import { syncShape } from './shape.ts';
import { join, newFace } from './trade.ts';

const A = TRADE.academy;
const PLACES: readonly Position[] = ['POR', 'DFC', 'DFC', 'LI', 'LD', 'MCD', 'MC', 'MC', 'MCO', 'EI', 'ED', 'DC', 'DC'];
const no = (reason: string): OfferResult => ({ ok: false, reason });
export const emptyAcademy = (): Academy => ({ level: 1, kids: [], built: 0, raised: 0 });

/** Un chico nuevo. Su techo depende del club, de la cantera y de quien la lleva. */
export function makeKid(st: CareerState, club: Club, rng: Rng, n: number, extra = 0): Kid {
  const m = dt(st);
  const age = A.ages[0] + Math.floor(rng() * (A.ages[1] - A.ages[0] + 1));
  const q = newFace(st, `${club.id}-k${st.date.year}-${m.clock}-${n}`, pick(rng, PLACES), club.baseOvr - A.below - (17 - age) * 2 + rng() * 6, age, 0, rng);
  const [lo, hi] = A.ceiling;
  // La mayoría se queda en nada; de vez en cuando sale uno de los buenos.
  const luck = rng() ** 1.7;
  const potential = clamp(Math.round(club.baseOvr + lo + (hi - lo) * luck + (m.academy.level - 1) * A.perLevel * rng() + levelOfStaff(m, 'cantera') * A.coach * rng() + extra), q.ovr + 2, 96);
  return { ...q, potential, gift: 0.6 + rng() * 0.9 };
}
export function openAcademy(st: CareerState, club: Club, rng: Rng): void {
  const m = dt(st);
  m.academy = { level: clamp(Math.round(club.reputation / 25), ...A.start), kids: [], built: 0, raised: 0 };
  intake(st, rng);
  intake(st, rng, false);
}
/** La hornada del verano. */
export function intake(st: CareerState, rng: Rng, tell = true): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return;
  const [lo, hi] = A.intake;
  const n = lo + Math.floor(rng() * (hi - lo + 1));
  const fresh = Array.from({ length: n }, (_, i) => makeKid(st, club, rng, m.academy.kids.length + i));
  m.academy.kids = [...m.academy.kids, ...fresh].sort((a, b) => b.potential - a.potential).slice(0, A.cap);
  if (tell && st.season.fixtures.length) note(st, 'hornada', { n: String(n) });
}
/** Cada fecha aprenden un poco. */
export function growKids(st: CareerState, rng: Rng): void {
  const m = dt(st);
  const chance = A.grow + (m.academy.level + levelOfStaff(m, 'cantera')) * A.growLevel;
  for (const k of m.academy.kids) if (k.ovr < k.potential && rng() < chance * k.gift) k.ovr++;
}
/** Verano: los mayores que no subiste se van, y llega otra hornada. */
export function summerAcademy(st: CareerState, rng: Rng): string[] {
  const m = dt(st);
  const gone = m.academy.kids.filter((k) => ageAt(k.birth, st.date) >= A.out);
  m.academy.kids = m.academy.kids.filter((k) => !gone.includes(k));
  m.academy.raised = 0;
  intake(st, rng);
  return gone.map((k) => k.name);
}
export function promoteKid(st: CareerState, id: string): OfferResult {
  const m = dt(st);
  const club = myClub(st);
  const kid = m.academy.kids.find((k) => k.id === id);
  if (!club || !kid) return no('Ese chico ya no está en la cantera.');
  if (club.squad.length >= TRADE.maxSquad) return no(`No caben más de ${TRADE.maxSquad} jugadores.`);
  const wage = fairWage(st, kid);
  if (wage > m.money.room) return no('Su sueldo no cabe en tu presupuesto salarial.');
  m.money.room -= wage;
  m.academy.kids = m.academy.kids.filter((k) => k !== kid);
  join(st, kid, { wage, until: st.season.year + MANAGER.squad.years });
  syncShape(st);
  m.academy.raised++;
  const g = m.goals.find((x) => x.id === 'subir');
  if (g) g.now++;
  post(st, 'cantera', { who: kid.name }, dice(st));
  note(st, 'sube', { who: kid.name });
  return { ok: true };
}
export function releaseKid(st: CareerState, id: string): OfferResult {
  const { academy } = dt(st);
  if (!academy.kids.some((k) => k.id === id)) return no('Ese chico ya no está en la cantera.');
  academy.kids = academy.kids.filter((k) => k.id !== id);
  return { ok: true };
}
export const buildCost = (st: CareerState): Euros => Math.round(dt(st).money.scale * A.build * dt(st).academy.level);
/** Mejorar las instalaciones: una vez por curso. */
export function buildAcademy(st: CareerState): OfferResult {
  const m = dt(st);
  if (!m.clubId) return no('No diriges ningún club.');
  if (m.academy.level >= A.max) return no('Tu cantera ya es de las mejores.');
  if (m.academy.built === st.season.year) return no('Las obras de este curso ya están hechas.');
  const cost = buildCost(st);
  if (cost > m.money.transfers) return no('No te alcanza el presupuesto de fichajes.');
  m.money.transfers -= cost; ledger(st, { cantera: -cost });
  m.academy.level++;
  m.academy.built = st.season.year;
  note(st, 'obras', { n: String(m.academy.level) });
  return { ok: true };
}
