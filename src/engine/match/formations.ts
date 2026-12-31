import type { Formation, Position, Vec2 } from '../../types/index.ts';

export interface Slot extends Vec2 { position: Position }
const s = (position: Position, x: number, y: number): Slot => ({ position, x, y });

/** x: −1 portería propia, 1 rival. y: −1 banda izquierda, 1 derecha. */
export const FORMATIONS: Record<Formation, readonly Slot[]> = {
  '4-3-3': [
    s('POR', -1, 0), s('LI', -0.58, -0.78), s('DFC', -0.7, -0.27), s('DFC', -0.7, 0.27), s('LD', -0.58, 0.78),
    s('MCD', -0.32, 0), s('MC', -0.05, -0.38), s('MC', -0.05, 0.38),
    s('EI', 0.5, -0.8), s('DC', 0.68, 0), s('ED', 0.5, 0.8),
  ],
  '4-4-2': [
    s('POR', -1, 0), s('LI', -0.58, -0.78), s('DFC', -0.7, -0.27), s('DFC', -0.7, 0.27), s('LD', -0.58, 0.78),
    s('EI', 0.12, -0.82), s('MCD', -0.22, -0.25), s('MC', -0.05, 0.25), s('ED', 0.12, 0.82),
    s('DC', 0.62, -0.22), s('DC', 0.62, 0.22),
  ],
  '3-5-2': [
    s('POR', -1, 0), s('DFC', -0.68, -0.48), s('DFC', -0.74, 0), s('DFC', -0.68, 0.48),
    s('LI', -0.1, -0.88), s('MCD', -0.32, 0), s('MC', 0.02, -0.35), s('MC', 0.02, 0.35), s('LD', -0.1, 0.88),
    s('DC', 0.62, -0.22), s('DC', 0.62, 0.22),
  ],
  '4-2-3-1': [
    s('POR', -1, 0), s('LI', -0.58, -0.78), s('DFC', -0.7, -0.27), s('DFC', -0.7, 0.27), s('LD', -0.58, 0.78),
    s('MCD', -0.3, -0.24), s('MCD', -0.3, 0.24), s('EI', 0.36, -0.8), s('MCO', 0.24, 0), s('ED', 0.36, 0.8),
    s('DC', 0.68, 0),
  ],
  '3-4-3': [
    s('POR', -1, 0), s('DFC', -0.68, -0.48), s('DFC', -0.74, 0), s('DFC', -0.68, 0.48),
    s('LI', -0.12, -0.86), s('MCD', -0.26, -0.22), s('MC', -0.08, 0.25), s('LD', -0.12, 0.86),
    s('EI', 0.5, -0.72), s('DC', 0.68, 0), s('ED', 0.5, 0.72),
  ],
  '5-3-2': [
    s('POR', -1, 0), s('LI', -0.52, -0.85), s('DFC', -0.7, -0.42), s('DFC', -0.76, 0), s('DFC', -0.7, 0.42), s('LD', -0.52, 0.85),
    s('MCD', -0.28, 0), s('MC', 0, -0.4), s('MC', 0, 0.4),
    s('DC', 0.6, -0.22), s('DC', 0.6, 0.22),
  ],
};

/** Cancha de barrio: 5 contra 5. */
export const STREET_FORMATION: readonly Slot[] = [
  s('POR', -1, 0), s('DFC', -0.5, 0), s('EI', 0.05, -0.65), s('ED', 0.05, 0.65), s('DC', 0.55, 0),
];

export type Line = 'POR' | 'DEF' | 'MED' | 'ATA';
export function lineOf(position: Position): Line {
  if (position === 'POR') return 'POR';
  if (position === 'DFC' || position === 'LI' || position === 'LD') return 'DEF';
  return position === 'DC' || position === 'EI' || position === 'ED' ? 'ATA' : 'MED';
}
