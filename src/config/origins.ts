import type { OriginId, Relationships } from '../types/index.ts';

export interface OriginRule {
  age: number; ovr: number; potential: readonly [number, number];
  reputation: number; bank: number; morale: number; care: number; charisma?: number;
  relations: Partial<Relationships>;
  /** El club te guarda minutos mientras creces. */
  bet?: true;
  /** Dos lesiones serias en el historial: hay más riesgo de recaer. */
  scars?: true;
}
export const ORIGINS: Partial<Record<OriginId, OriginRule>> = {
  familia: { age: 18, ovr: 69, potential: [86, 95], reputation: 28, bank: 60_000, morale: 70, care: 60, bet: true, relations: { press: 64, fans: 56, dressingRoom: 34, board: 62 } },
  humilde: { age: 18, ovr: 63, potential: [86, 95], reputation: 4, bank: 80, morale: 88, care: 55, charisma: 55, bet: true, relations: { fans: 48, dressingRoom: 60, press: 28, innerCircle: 100 } },
  regreso: { age: 23, ovr: 75, potential: [86, 92], reputation: 32, bank: 40_000, morale: 48, care: 30, scars: true, relations: { coach: 42, fans: 54, press: 46 } },
  cero: { age: 18, ovr: 65, potential: [76, 95], reputation: 5, bank: 500, morale: 75, care: 55, bet: true, relations: {} },
};
export const START = {
  /** Personalizada. Con 15 empiezas en el barrio y el nivel lo pone el azar. */
  ages: [15, 18, 21, 24, 28, 32], levels: [60, 66, 72, 78, 84, 90],
  /** Los que ya son alguien: fama por nivel, y semanas de sueldo en el banco por año de carrera. */
  fame: { from: 58, per: 2.2, max: 92 }, savings: 6,
  /** Techo por años que quedan hasta los 27. */
  growth: { until: 27, per: 1.2, luck: 5 },
  years: 3,
  /** Parte del curso ya jugada en marzo. */
  late: 0.72,
  /** Desde esta edad ya no es tu debut. */
  known: 21,
  scars: [{ type: 'fractura-leve', years: 2, missed: 14 }, { type: 'rotura-fibrilar', years: 1, missed: 9 }],
} as const;
