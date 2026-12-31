import type { RngStream } from '../../types/index.ts';

export type Rng = () => number;

/** Mismo generador que v5, para poder comparar resultados. Devuelve [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generador para el sorteo `step` de un flujo. v5 usaba seed + step * 7919, con lo que
 * la semilla 2026 en el paso 1 y la 9945 en el paso 0 daban lo mismo; aquí se mezcla (FNV-1a).
 */
export function streamRng(seed: number, stream: RngStream, step: number): Rng {
  let h = 0x811c9dc5;
  for (const ch of `${seed}|${stream}|${step}`) {
    h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  }
  return mulberry32(h);
}
