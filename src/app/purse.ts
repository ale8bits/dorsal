import { KINDS, SHOP } from '../data/shop.ts';
import { SKILLS } from '../data/skills.ts';
import { ITEMS, lifeOf, staffPay } from '../engine/career/life.ts';
import type { AttributeKey, CareerState } from '../types/index.ts';
import { euros } from './labels.ts';
import { ATTRIBUTE_NAMES } from './views.ts';

/** Lo que se tiene antes de pulsar un botón, para contar después qué se ha gastado. */
export interface Purse { owner: CareerState; money: number; budget: number; points: number; energy: number; slots: number; items: string[]; staff: string[]; skills: string[]; attributes: Record<AttributeKey, number> }
export function purseOf(st: CareerState): Purse {
  const p = st.player; const life = lifeOf(st); const m = st.manager?.money;
  return {
    owner: st, money: m ? m.balance : p.bank, budget: m?.transfers ?? 0, points: st.skills?.points ?? 0, energy: p.energy, slots: st.season.actionsLeft,
    items: [...life.owned], staff: [...life.staff], skills: [...(st.skills?.known ?? [])], attributes: { ...p.attributes },
  };
}
export interface Spend {
  kind: 'dinero' | 'punto' | 'entreno'; icon: string; title: string; text: string; stamp: string;
  /** Lo que baja: de cuánto a cuánto. */
  name: string; from: number; to: number;
  /** Lo que ganas con el entrenamiento, con su barra (0–100). */
  gains: { name: string; from: number; to: number; plus: string }[];
}
/** Cómo se escribe una cantidad mientras baja. */
export const amount = (kind: Spend['kind'], v: number): string => (kind === 'dinero' ? euros(v) : kind === 'entreno' ? `${Math.round(v)} %` : String(Math.round(v)));

/** En estas órdenes el dinero se mueve por otra cosa: pasan los días o cambias de bolsillo. */
const NOT_SPENDING = /^(dt-(sim|skip|next|accept|resign|start|split|club)|play|settle|sim|skip|next|accept|retire|load|slot|import|finish|pens.*|run-ok|ml-pick|decide)$/;
const SIGNED: Record<string, [icon: string, title: string, stamp: string]> = {
  'ac-build': ['🏗️', 'Obras en la cantera', 'EN OBRAS'], 'dt-hire': ['🤝', 'Nuevo en tu equipo', 'CONTRATADO'], 'dt-release': ['📄', 'Contrato rescindido', 'PAGADO'], 'dt-group': ['🎉', 'Plan con el grupo', 'PAGADO'],
  'ac-trip': ['🧭', 'Ojeo en marcha', 'PAGADO'], 'sc-send': ['🧭', 'Ojeo en marcha', 'PAGADO'],
};

/** Qué se ha gastado con una orden. `null` si no ha costado nada. */
export function spent(a: Purse, st: CareerState, cmd: string): Spend | null {
  if (a.owner !== st || NOT_SPENDING.test(cmd)) return null;
  const b = purseOf(st);
  const base = { gains: [], name: 'Caja', from: a.money, to: b.money };
  if (cmd === 'drill-end') {
    const gains = (Object.keys(b.attributes) as AttributeKey[]).map((k) => ({ k, plus: b.attributes[k] - a.attributes[k] })).filter((g) => g.plus > 0.005).sort((x, y) => y.plus - x.plus).slice(0, 3)
      .map(({ k, plus }) => ({ name: ATTRIBUTE_NAMES[k], from: a.attributes[k], to: b.attributes[k], plus: `+${plus.toFixed(2).replace('.', ',')}` }));
    return b.slots < a.slots ? { kind: 'entreno', icon: '💪', title: 'Entrenamiento hecho', text: gains.length ? 'El esfuerzo se queda en tus piernas.' : 'Hoy no has mejorado, pero cuenta para la forma.', stamp: 'ENTRENADO', name: 'Energía', from: a.energy, to: b.energy, gains } : null;
  }
  const skill = b.skills.find((x) => !a.skills.includes(x));
  if (skill) { const s = SKILLS[skill as keyof typeof SKILLS]; return { ...base, kind: 'punto', icon: '⚡', title: s.name, text: s.text, stamp: 'APRENDIDA', name: 'Puntos', from: a.points, to: b.points }; }
  const item = b.items.find((x) => !a.items.includes(x));
  if (item) return { ...base, kind: 'dinero', icon: KIND_ICON[ITEMS[item]!.kind] ?? '🛍️', title: SHOP[item]!.name, text: SHOP[item]!.text, stamp: 'TUYO' };
  const hired = b.staff.find((x) => !a.staff.includes(x));
  // Al personal se le paga cada fecha: lo que baja es lo que te quedará tras su primer pago.
  if (hired) return { ...base, kind: 'dinero', icon: '🤝', title: SHOP[hired]!.name, text: `Cobra ${euros(staffPay(st, hired))} cada fecha.`, stamp: 'CONTRATADO', name: 'Caja tras su primer pago', to: a.money - staffPay(st, hired) };
  const [cash, budget] = [a.money - b.money, a.budget - b.budget];
  if (cash <= 0 && budget <= 0) return null;
  const [icon, title, stamp] = SIGNED[cmd] ?? (cmd === 'physio' ? ['🩺', 'Tratamiento especial', 'PAGADO'] : st.manager ? ['✍️', 'Operación cerrada', 'FIRMADO'] : ['💸', 'Pagado', 'PAGADO']);
  const pot = budget > cash;
  return { kind: 'dinero', icon: icon!, title: title!, stamp: stamp!, text: `Sale ${euros(Math.max(cash, budget))} ${pot ? 'de tu presupuesto de fichajes' : st.manager ? 'de la caja del club' : 'de tu caja'}.`, name: pot ? 'Fichajes' : 'Caja', from: pot ? a.budget : a.money, to: pot ? b.budget : b.money, gains: [] };
}
const KIND_ICON: Partial<Record<keyof typeof KINDS, string>> = { casa: '🏠', coche: '🚗', botas: '👟', ropa: '🧥' };
