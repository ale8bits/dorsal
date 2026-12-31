/** Compás propio de cada club: siempre el mismo, sacado de su id. Solo bombo y palmas. */
export interface Chant { beat: number; claps: number[]; length: number }
const CLAPS: number[][] = [[8, 9, 10, 10.5, 11], [0, 2, 4, 6], [8, 8.5, 9, 10, 10.5, 11], [1, 3, 5, 7], [8, 9, 10, 11]];

export function chantOf(clubId: string): Chant {
  let h = 2166136261;
  for (const c of clubId) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return { beat: 60 / (104 + (h >>> 8) % 5 * 8), claps: CLAPS[(h >>> 14) % CLAPS.length]!, length: 12 };
}
