import { JOURNEY } from '../../config/journey.ts';
import type { CareerState, DramaEffects, TalkTone, Trait } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { journeyOf } from './aims.ts';

const P = JOURNEY.persona;
export const TRAITS: readonly Trait[] = ['lider', 'humilde', 'estrella', 'rebelde'];
const TONE: Record<TalkTone, Trait> = { tactico: 'lider', humilde: 'humilde', ambicioso: 'estrella', broma: 'estrella', excusa: 'rebelde' };

export function lean(st: CareerState, trait: Trait, by = 1): void {
  const t = (journeyOf(st).traits ??= {});
  t[trait] = (t[trait] ?? 0) + by;
}
export const leanByTone = (st: CareerState, tone: TalkTone): void => lean(st, TONE[tone]);
/** Lo que decides fuera del campo también dice quién eres. */
export function leanByChoice(st: CareerState, e: DramaEffects): void {
  if ((e.dressingRoom ?? 0) >= 4) lean(st, 'lider');
  if ((e.coach ?? 0) <= -4) lean(st, 'rebelde');
  else if ((e.coach ?? 0) >= 3) lean(st, 'humilde');
  if ((e.reputation ?? 0) > 0 || (e.fans ?? 0) >= 5) lean(st, 'estrella');
}

/** Tu carácter: el rasgo que más pesa, con rango de 0 (aún por definir) a 3. */
export function personaOf(st: CareerState): { trait: Trait | null; rank: 0 | 1 | 2 | 3; points: Record<Trait, number>; total: number } {
  const t = st.journey?.traits ?? {};
  const points = Object.fromEntries(TRAITS.map((k) => [k, t[k] ?? 0])) as Record<Trait, number>;
  const total = TRAITS.reduce((n, k) => n + points[k], 0);
  const top = TRAITS.reduce((a, b) => (points[b] > points[a] ? b : a));
  const rank = points[top] < P.share * total ? 0 : (P.ranks.filter((r) => points[top] >= r).length as 0 | 1 | 2 | 3);
  return { trait: rank ? top : null, rank, points, total };
}
/** Tras cada partido jugado: lo que tu carácter mueve a tu alrededor. */
export function livePersona(st: CareerState): void {
  const { trait, rank } = personaOf(st);
  if (!trait) return;
  const p = st.player;
  for (const [key, by] of Object.entries(P[trait]) as [string, number][]) {
    if (key === 'reputation') p.reputation = clamp(p.reputation + by * rank, 0, 100);
    else { const k = key as 'coach' | 'fans' | 'dressingRoom'; p.relationships[k] = clamp(p.relationships[k] + by * rank, 0, 100); }
  }
}
