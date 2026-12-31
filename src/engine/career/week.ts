import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { AttributeKey, CareerState } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { payPhysio, rollInjury } from './health.ts';
import { trainingFactor } from './life.ts';
import { overall } from './rating.ts';
import { clubOf } from './world.ts';
import type { OfferResult } from './contracts.ts';

const B = BALANCE_CONFIG;
export type Focus = 'fisico' | 'tecnica' | 'tactica' | 'balon-parado';
export type WeekAction =
  /** `quality`: 1 es un entrenamiento normal; los jugables lo mueven. */
  | { type: 'entrenar'; focus: Focus; quality?: number }
  | { type: 'descansar'; quality?: number } | { type: 'vestuario' } | { type: 'prensa' } | { type: 'familia' } | { type: 'hablar-dt' } | { type: 'plaza' };

export const FOCUS: Record<Focus, readonly AttributeKey[]> = {
  fisico: ['pace', 'stamina', 'strength'],
  tecnica: ['finishing', 'dribbling', 'tackling', 'goalkeeping'],
  tactica: ['passing', 'vision', 'positioning'],
  'balon-parado': ['setPieces', 'finishing'],
};

export function train(st: CareerState, focus: Focus, factor = 1): void {
  const p = st.player;
  const { headroom } = B.aging;
  const talent = clamp((p.potential - overall(p.attributes, p.archetype)) / headroom.divisor, headroom.min, headroom.max);
  for (const key of FOCUS[focus]) {
    p.attributes[key] = clamp(p.attributes[key] + B.weekly.trainingGain * talent * factor * trainingFactor(st), B.rating.attributeMin, B.rating.attributeMax);
  }
}

/** Por qué no puedes hacer algo esta semana; null si puedes. */
export function blocked(st: CareerState, type: WeekAction['type']): string | null {
  if (st.season.actionsLeft <= 0) return 'Ya no te queda tiempo esta semana.';
  if (type === 'prensa' && clubOf(st, st.player.clubId).tier === 5) return 'La prensa llegará cuando firmes con un club profesional.';
  if (type !== 'entrenar') return null;
  if (st.player.injury) return 'Lesionado: toca recuperar.';
  return st.player.energy < B.energy.minToTrain ? 'Estás demasiado cansado para entrenar.' : null;
}

/** Dos por fecha: v5 dejaba entrenar y descansar sin límite. */
export function doWeekAction(st: CareerState, action: WeekAction): OfferResult {
  const p = st.player;
  const r = p.relationships;
  const W = B.weekly;
  const reason = blocked(st, action.type);
  if (reason) return { ok: false, reason };
  const up = (value: number, by: number) => clamp(value + by, 0, 100);
  switch (action.type) {
    case 'entrenar':
      train(st, action.focus, action.quality ?? 1);
      p.energy = up(p.energy, -B.energy.trainingCost);
      p.physicalCare = up(p.physicalCare, action.focus === 'fisico' ? 0.4 : W.trainingCare);
      r.coach = up(r.coach, W.coachPerTraining);
      rollInjury(st, 'entrenamiento');
      break;
    case 'descansar':
      p.energy = up(p.energy, B.energy.restBonus * (action.quality ?? 1));
      p.physicalCare = up(p.physicalCare, W.restCare);
      break;
    case 'vestuario': r.dressingRoom = up(r.dressingRoom, W.socialGain); p.energy = up(p.energy, -3); break;
    case 'prensa': r.press = up(r.press, W.socialGain); r.fans = up(r.fans, 3); p.charisma = up(p.charisma, 1.2); break;
    case 'familia': r.innerCircle = up(r.innerCircle, 12); p.morale = up(p.morale, 6); break;
    case 'plaza': r.fans = up(r.fans, 4); p.charisma = up(p.charisma, 1); p.morale = up(p.morale, 2); break;
    case 'hablar-dt': r.coach = up(r.coach, 4); break;
  }
  st.season.actionsLeft--;
  return { ok: true };
}

export function physio(st: CareerState): OfferResult {
  return payPhysio(st) ? { ok: true } : { ok: false, reason: 'No es posible: sin lesión larga, ya tratado o sin dinero.' };
}

export function returnEarly(st: CareerState): OfferResult {
  const injury = st.player.injury;
  if (!injury || injury.matchdaysLeft > 2) return { ok: false, reason: 'Los médicos no te dejan: faltan más de dos fechas.' };
  injury.returnedEarly = true;
  return { ok: true };
}
