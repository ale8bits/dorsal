import type { AttributeKey } from './player.ts';
export type SkillId = 'ruleta' | 'elastica' | 'rosca' | 'vaselina' | 'misil' | 'cabezazo' | 'rabona' | 'pase-magico' | 'robo' | 'lanzador' | 'pulmon' | 'muralla';
export interface SkillRule { key: AttributeKey; min: number }
export interface Skills {
  points: number;
  known: SkillId[];
  /** Las que llevas al campo. */
  on: SkillId[];
}
