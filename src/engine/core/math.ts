import type { Curve } from '../../config/balance.ts';

export const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

/** Interpola una curva {edad: valor}; fuera de rango mantiene el extremo. */
export function sampleCurve(curve: Curve, x: number): number {
  const xs = Object.keys(curve).map(Number).sort((a, b) => a - b);
  const first = xs[0];
  if (first === undefined) throw new Error('Curva vacía');
  let lo = first;
  for (const hi of xs) {
    if (x <= hi) return hi === lo ? curve[hi]! : curve[lo]! + ((x - lo) / (hi - lo)) * (curve[hi]! - curve[lo]!);
    lo = hi;
  }
  return curve[lo]!;
}
