import type { Position } from './player.ts';
import type { Look } from './match.ts';
import type { Honour } from './retirement.ts';

/** Cómo empieza una carrera. */
export type OriginId = 'barrio' | 'familia' | 'humilde' | 'regreso' | 'cero' | 'propia' | 'real' | 'leyenda';
/** En qué momento del curso: al principio, en el mercado de invierno o en la recta final. */
export type StartWhen = 'agosto' | 'enero' | 'marzo';
/** Cómo es de verdad un futbolista conocido al empezar con él. */
export interface Figure {
  name: string; rival: string; mentor: string; text: string;
  charisma: number; care: number;
  relations: { press: number; fans: number; dressingRoom: number; board: number };
  /** Partidos y goles con su selección. */
  caps: number; scored: number;
  stats: { appearances: number; goals: number; assists: number };
  honours: Honour[];
}
/** Con quién le comparan. `young`: es de otra época y vuelve a tener tu edad. */
export interface Rival { name: string; position: Position; look: Look; titles: number; golden: number; goals: number; assists: number; young?: true }
export interface StartPlan {
  id: OriginId; when: StartWhen;
  /** Solo en `propia` y `leyenda`; los demás los traen de serie. */
  age?: number; ovr?: number; potential?: number;
  /** Solo en `real`: a quién sustituyes, por su id en la plantilla. */
  real?: string;
  figure?: Figure; rival?: Rival;
}
