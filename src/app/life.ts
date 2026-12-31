import { KINDS, SHOP } from '../data/shop.ts';
import { ITEMS, lifeOf, staffPay, upkeep } from '../engine/career/life.ts';
import type { CareerState, ItemKind } from '../types/index.ts';
import { euros } from './labels.ts';

export const bootColor = (st: CareerState): string | undefined => SHOP[lifeOf(st).using.botas ?? '']?.color;
export function lifeView(st: CareerState) {
  const life = lifeOf(st);
  const income = st.contract.weeklyWage + st.player.sponsors.reduce((s, x) => s + x.pay, 0);
  const out = upkeep(st);
  const car = life.using.coche;
  return {
    home: ITEMS[life.using.casa ?? '']?.level ?? 0, car: car ? { color: SHOP[car]!.color!, level: ITEMS[car]!.level } : null, outfit: SHOP[life.using.ropa ?? '']?.color ?? null, boots: bootColor(st),
    income: euros(income), upkeep: euros(out),
    warning: out > income ? 'Gastas más de lo que ganas. Cuando se acabe la caja perderás a tu equipo, el coche y la casa.' : null,
    groups: (Object.keys(KINDS) as ItemKind[]).map((kind) => ({
      ...KINDS[kind],
      items: Object.entries(ITEMS).filter(([, i]) => i.kind === kind).map(([id, i]) => {
        const staff = kind === 'personal';
        const on = staff ? life.staff.includes(id) : life.using[i.kind as 'casa'] === id;
        const owned = life.owned.includes(id);
        return {
          id, name: SHOP[id]!.name, text: SHOP[id]!.text, on, off: (i.prize && !owned) || (!staff && on) || (!on && !owned && st.player.bank < (staff ? staffPay(st, id) * 3 : i.price)),
          state: staff ? (on ? `Contratado · ${euros(staffPay(st, id))} · Despedir` : `${euros(staffPay(st, id))} por fecha`) : on ? 'En uso' : owned ? 'Usar' : i.prize ? 'Se ganan en El Parque' : euros(i.price),
        };
      }),
    })),
  };
}
