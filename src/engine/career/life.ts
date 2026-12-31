import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { AttributeKey, CareerState, Life, ShopItem } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { pushLog } from './world.ts';

const L = BALANCE_CONFIG.life;
export type ItemId = keyof typeof L.items;
export const ITEMS = L.items as Record<string, ShopItem>;

const NONE: Life = { owned: [], using: {}, staff: [], broke: 0 };
export const lifeOf = (st: CareerState): Life => st.life ?? NONE;
const ensure = (st: CareerState): Life => (st.life ??= { owned: [], using: {}, staff: [], broke: 0 });
export const hasStaff = (st: CareerState, id: ItemId): boolean => lifeOf(st).staff.includes(id);
const level = (st: CareerState, kind: 'casa' | 'coche' | 'ropa'): number => ITEMS[lifeOf(st).using[kind] ?? '']?.level ?? 0;

export const staffPay = (st: CareerState, id: string): number => Math.round(Math.max(ITEMS[id]!.min ?? 0, st.contract.weeklyWage * (ITEMS[id]!.share ?? 0)));
export const resale = (id: string): number => Math.round(ITEMS[id]!.price * L.resale);
/** Lo que se va cada fecha: personal, casa y coche. */
export function upkeep(st: CareerState): number {
  const life = lifeOf(st);
  const things = [life.using.casa, life.using.coche].reduce((sum, id) => sum + (id ? ITEMS[id]!.price * L.upkeep : 0), 0);
  return Math.round(things + life.staff.reduce((sum, id) => sum + staffPay(st, id), 0));
}

/** Compra, contrata, despide o se pone algo que ya tiene. */
export function shop(st: CareerState, id: string): { ok: true } | { ok: false; reason: string } {
  const item = ITEMS[id];
  if (!item) return { ok: false, reason: 'Eso no está en venta.' };
  const p = st.player;
  const life = ensure(st);
  if (item.kind === 'personal') {
    if (life.staff.includes(id)) { life.staff = life.staff.filter((s) => s !== id); return { ok: true }; }
    if (p.bank < staffPay(st, id) * 3) return { ok: false, reason: 'Para contratar hacen falta al menos tres pagos en caja.' };
    life.staff.push(id);
    return { ok: true };
  }
  if (!life.owned.includes(id)) {
    if (item.prize) return { ok: false, reason: 'Esas no se venden: se ganan en El Parque.' };
    if (p.bank < item.price) return { ok: false, reason: 'No te llega el dinero.' };
    p.bank -= item.price;
    // Casa y coche: el anterior se vende. Botas y ropa se quedan en el armario.
    const old = life.using[item.kind];
    if (old && (item.kind === 'casa' || item.kind === 'coche')) { p.bank += resale(old); life.owned = life.owned.filter((o) => o !== old); }
    life.owned.push(id);
    p.morale = clamp(p.morale + 3 + item.level, 0, 100);
    if (item.kind === 'casa') p.relationships.innerCircle = clamp(p.relationships.innerCircle + item.level * 3, 0, 100);
    if (item.kind === 'coche') p.reputation = clamp(p.reputation + item.level * 0.6, 0, 100);
    if (item.kind === 'ropa') p.charisma = clamp(p.charisma + item.level * 1.5, 0, 100);
  }
  life.using[item.kind] = id;
  return { ok: true };
}

/** Mejora de las botas puestas; solo cuenta en el campo. */
export function bootBoost(st: CareerState): Partial<Record<AttributeKey, number>> { return ITEMS[lifeOf(st).using.botas ?? '']?.boost ?? {}; }
export const trainingFactor = (st: CareerState): number => (hasStaff(st, 'preparador') ? L.perks.training : 1);
export const injuryFactor = (st: CareerState): number => (hasStaff(st, 'fisio') ? L.perks.injury : 1);
export const wageFactor = (st: CareerState): number => (hasStaff(st, 'representante') ? L.perks.wage : 1);
export const sponsorFactor = (st: CareerState): number => 1 + level(st, 'ropa') * L.perks.sponsorPerLevel;

/** Paga la fecha. Sin dinero: primero se va el personal, luego se vende el coche y al final la casa. */
export function liveWeek(st: CareerState, weeks: number): void {
  if (!st.life) return;
  const { life } = st;
  const p = st.player;
  if (life.staff.includes('chef')) p.energy = clamp(p.energy + L.perks.energy, 0, 100);
  if (life.staff.includes('preparador')) p.physicalCare = clamp(p.physicalCare + L.perks.care, 0, 100);
  p.morale = clamp(p.morale + level(st, 'casa') * L.perks.moralePerHome + (life.staff.includes('psicologo') ? L.perks.morale : 0), 0, 100);
  p.relationships.innerCircle = clamp(p.relationships.innerCircle + level(st, 'casa') * 0.15, 0, 100);
  const bill = upkeep(st) * weeks;
  if (bill <= p.bank) { p.bank -= bill; life.broke = 0; return; }
  life.broke++;
  if (life.staff.length) { life.staff = []; pushLog(st, '💸 No puedes pagar a tu gente: se marchan todos.'); }
  const sell = (kind: 'coche' | 'casa', text: string) => {
    const id = life.using[kind];
    if (!id || p.bank >= upkeep(st) * weeks) return;
    p.bank += resale(id);
    life.owned = life.owned.filter((o) => o !== id);
    delete life.using[kind];
    p.morale = clamp(p.morale - 12, 0, 100);
    pushLog(st, text);
  };
  sell('coche', '💸 Vendes el coche para pagar deudas.');
  sell('casa', '💸 Pierdes la casa y vuelves con tus padres.');
  p.bank = Math.max(0, p.bank - upkeep(st) * weeks);
}
