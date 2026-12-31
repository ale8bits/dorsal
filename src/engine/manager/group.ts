import { GROUP } from '../../config/group.ts';
import type { Effect } from '../../config/press.ts';
import type { CareerState, GroupPlanId } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import type { Rng } from '../core/rng.ts';
import { dt, myClub } from './core.ts';
import { applyEffect } from './events.ts';

/** Por qué no se puede hoy; `null` si se puede. */
export function planBlocked(st: CareerState, id: GroupPlanId): string | null {
  const m = dt(st);
  if (!myClub(st) || m.phase !== 'despacho') return 'Ahora no es el momento.';
  if (m.group?.at === m.clock) return 'Ya habéis hecho un plan esta fecha.';
  if (-(GROUP.plans[id].pot ?? 0) * m.money.scale > m.money.transfers) return 'No te alcanza el dinero para fichar.';
  return null;
}
export const stale = (st: CareerState, id: GroupPlanId): boolean => { const m = dt(st); return m.clock - (m.group?.seen[id] ?? -99) < GROUP.again; };
const half = (e: Effect): Effect => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, typeof v === 'number' && v > 0 ? v / 2 : v]));
/** Un plan con toda la plantilla. `luck`: cómo salió. */
export function groupPlan(st: CareerState, id: GroupPlanId, rng: Rng): OfferResult & { luck?: 'bien' | 'mal' | 'repe' } {
  const plan = GROUP.plans[id];
  if (!plan) return { ok: false, reason: 'Ese plan no existe.' };
  const why = planBlocked(st, id);
  if (why) return { ok: false, reason: why };
  const m = dt(st);
  const again = stale(st, id);
  const good = plan.odds === undefined || rng() < plan.odds;
  const { odds: _odds, good: up, bad: down, ...base } = plan;
  const e: Effect = { ...base, ...(plan.odds === undefined ? {} : good ? up : down) };
  applyEffect(st, again ? half(e) : e);
  m.group = { at: m.clock, seen: { ...m.group?.seen, [id]: m.clock } };
  return { ok: true, luck: !good ? 'mal' : again ? 'repe' : 'bien' };
}
