import { TEAM } from '../../config/team.ts';
import type { CareerState, Club, Euros, StaffMember, StaffRole } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { pick } from '../career/world.ts';
import { benches, dt, note } from './core.ts';
import { ledger } from './finance.ts';

const T = TEAM.staff;
const wageOf = (scale: Euros, level: number): Euros => Math.round(scale * T.wage[level]!);
function person(st: CareerState, role: StaffRole, level: number, rng: Rng, n: number): StaffMember {
  const list = benches(st);
  return { id: `ct-${dt(st).clock}-${role}-${n}`, name: `${pick(rng, pick(rng, list).squad).name.split(' ')[0]} ${pick(rng, pick(rng, list).squad).name.split(' ').at(-1)}`, role, level, wage: wageOf(dt(st).money.scale, level) };
}
/** El cuerpo técnico que ya tiene el club cuando llegas. */
export function openStaff(st: CareerState, club: Club, rng: Rng): void {
  dt(st).staff = T.roles.map((role) => person(st, role, clamp(Math.round(club.reputation / 26 + (rng() - 0.5)), 1, 4), rng, 9));
  freshCandidates(st, rng);
}
/** Gente en el mercado: cuanto más prestigio tienes, mejores contestan. */
export function freshCandidates(st: CareerState, rng: Rng): void {
  const m = dt(st);
  m.hire = T.roles.flatMap((role) => Array.from({ length: T.candidates }, (_, i) => person(st, role, clamp(Math.round(1 + m.fame / 30 + rng() * 2.4 - 0.4), 1, 5), rng, i)).sort((a, b) => b.level - a.level));
}
export const staffBill = (st: CareerState): Euros => dt(st).staff.reduce((n, x) => n + x.wage, 0);
export const staffFee = (x: StaffMember): Euros => x.wage * T.fee;
export function hireStaff(st: CareerState, id: string): OfferResult {
  const m = dt(st);
  if (!m.clubId) return { ok: false, reason: 'No diriges ningún club.' };
  const who = m.hire.find((x) => x.id === id);
  if (!who) return { ok: false, reason: 'Ya no está disponible.' };
  const fee = staffFee(who);
  if (fee > m.money.transfers) return { ok: false, reason: 'No te alcanza el presupuesto de fichajes para contratarle.' };
  m.money.transfers -= fee; ledger(st, { 'cuerpo-tecnico': -fee });
  m.staff = [...m.staff.filter((x) => x.role !== who.role), who];
  m.hire = m.hire.filter((x) => x.id !== id);
  note(st, 'ayudante', { who: who.name, role: who.role });
  return { ok: true };
}
