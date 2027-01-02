import type { SheetPlayer } from '../../types/index.ts';
import { COMMON_HAIRS } from '../../config/looks.ts';

/** Hash estable: el mismo compañero tiene siempre la misma cara. */
export function lookOf(id: string): SheetPlayer['look'] {
  let h = 17;
  for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return { skin: h % 6, hair: (h >>> 4) % COMMON_HAIRS, hairColor: (h >>> 8) % 6 };
}
