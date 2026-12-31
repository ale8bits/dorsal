import { ATTRIBUTE_GROUPS, BALANCE_CONFIG } from '../../config/balance.ts';
import type { Archetype, Attributes, Percent } from '../../types/index.ts';
import { clamp, sampleCurve } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { overall } from './rating.ts';

const { aging, rating } = BALANCE_CONFIG;

export interface AgingInput {
  attributes: Attributes;
  archetype: Archetype;
  potential: number;
  /** Edad que tuvo durante la temporada que se cierra. */
  age: number;
  /** 0–1: minutos jugados sobre los posibles. */
  minutesShare: number;
  physicalCare: Percent;
}

/** Aplica UNA temporada de evolución. Pura: devuelve atributos nuevos. */
export function ageOneSeason(input: AgingInput, rng: Rng): Attributes {
  const { attributes, archetype, potential, age, minutesShare, physicalCare } = input;
  const { headroom, minutes, decline, noise } = aging;
  const talent = clamp((potential - overall(attributes, archetype)) / headroom.divisor, headroom.min, headroom.max);
  const played = minutes.base + minutes.scale * clamp(minutesShare, 0, 1);
  const wear = decline.careless + (decline.careful - decline.careless) * clamp(physicalCare / 100, 0, 1);

  const next = { ...attributes };
  for (const group of ['physical', 'technical', 'craft'] as const) {
    const base = sampleCurve(aging[group], age);
    const groupTalent = group === 'craft' ? Math.max(talent, headroom.craftMin) : talent;
    for (const key of ATTRIBUTE_GROUPS[group]) {
      const factor = noise.min + (noise.max - noise.min) * rng();
      const delta = base * factor * (base >= 0 ? groupTalent * played : wear);
      next[key] = clamp(next[key] + delta, rating.attributeMin, rating.attributeMax);
    }
  }
  return next;
}
