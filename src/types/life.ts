import type { AttributeKey } from './player.ts';

export type ItemKind = 'casa' | 'coche' | 'botas' | 'ropa' | 'personal';
export interface ShopItem {
  kind: ItemKind;
  /** Precio de compra; el personal no se compra, cobra cada fecha. */
  price: number;
  /** No se vende: se gana en El Parque. */
  prize?: boolean;
  /** Escalón dentro de su tipo. */
  level: number;
  /** Personal: parte de tu sueldo y mínimo por fecha. */
  share?: number; min?: number;
  boost?: Partial<Record<AttributeKey, number>>;
}
/** Tu vida fuera del campo. Solo una casa, un coche, unas botas y un estilo puestos a la vez. */
export interface Life {
  owned: string[];
  using: Partial<Record<Exclude<ItemKind, 'personal'>, string>>;
  staff: string[];
  /** Fechas seguidas sin llegar a pagar. */
  broke: number;
}
