import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { Archetype, AttributeKey, Attributes } from '../../types/index.ts';
import { clamp } from '../core/math.ts';

const { rating } = BALANCE_CONFIG;
export const ATTRIBUTE_KEYS: readonly AttributeKey[] = [
  'pace', 'stamina', 'strength', 'finishing', 'dribbling', 'tackling', 'goalkeeping',
  'passing', 'vision', 'positioning', 'setPieces',
];

function weighted(attributes: Attributes, archetype: Archetype): number {
  return Object.entries(rating.weights[archetype])
    .reduce((sum, [key, weight]) => sum + attributes[key as AttributeKey] * weight, 0);
}

/** OVR entero 50–99. Es la única definición de OVR del juego. */
export function overall(attributes: Attributes, archetype: Archetype): number {
  return clamp(Math.round(weighted(attributes, archetype)), rating.ovrMin, rating.ovrMax);
}

/** Atributos con el perfil del arquetipo y cuyo `overall` es exactamente `target`. */
export function attributesForOverall(archetype: Archetype, target: number): Attributes {
  const goal = clamp(target, rating.ovrMin, rating.ovrMax);
  const profile: Partial<Record<AttributeKey, number>> = rating.profiles[archetype];
  const at = (shift: number): Attributes => Object.fromEntries(ATTRIBUTE_KEYS.map((key) => [
    key, clamp(goal + (profile[key] ?? 0) + shift, rating.attributeMin, rating.attributeMax),
  ])) as unknown as Attributes;
  // La media ponderada crece con `shift`: bisección, válida aunque haya atributos topados en 99.
  let lo = -60;
  let hi = 60;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (weighted(at(mid), archetype) < goal) lo = mid; else hi = mid;
  }
  return at(hi);
}
