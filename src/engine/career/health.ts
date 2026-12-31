import { injuryFactor } from './life.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, Injury, InjuryType } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { draw, pushLog } from './world.ts';

const I = BALANCE_CONFIG.injuries;
export const INJURY_NAMES: Record<InjuryType, string> = {
  contractura: 'Contractura', sobrecarga: 'Sobrecarga', esguince: 'Esguince de tobillo',
  'rotura-fibrilar': 'Rotura fibrilar', 'fractura-leve': 'Fractura leve',
};

/** Riesgo de lesión en un partido o entrenamiento. Tope fijo: jugar tocado asusta, no condena. */
export function injuryChance(st: CareerState, activity: 'partido' | 'entrenamiento'): number {
  const p = st.player;
  let chance = activity === 'partido' ? I.baseChancePerMatch : I.baseChancePerTraining;
  if (p.energy < BALANCE_CONFIG.energy.lowThreshold) chance *= I.lowEnergyMultiplier;
  chance *= 1 + Math.max(0, ageAt(p.birth, st.date) - 30) * I.ageMultiplierPerYearOver30;
  chance *= (1.3 - p.physicalCare / 170) * injuryFactor(st);
  if (p.injury) {
    chance *= I.relapse.multiplier * I.relapse.earlyReturnMultiplier * (p.energy < BALANCE_CONFIG.energy.lowThreshold ? I.relapse.lowEnergyMultiplier : 1);
  }
  return clamp(chance, 0, I.relapse.maxChance);
}

export function rollInjury(st: CareerState, activity: 'partido' | 'entrenamiento'): Injury | null {
  const rng = draw(st, 'medical');
  if (rng() >= injuryChance(st, activity)) return null;
  return injure(st, st.player.injury ? 'recaida' : st.player.energy < BALANCE_CONFIG.energy.lowThreshold ? 'fatiga' : activity);
}

export function injure(st: CareerState, cause: Injury['cause']): Injury {
  const rng = draw(st, 'medical');
  const previous = st.player.injury;
  let type: InjuryType = previous?.type ?? 'contractura';
  if (!previous) {
    const entries = Object.entries(I.types) as [InjuryType, (typeof I.types)[InjuryType]][];
    let roll = rng() * entries.reduce((sum, [, t]) => sum + t.weight, 0);
    for (const [name, t] of entries) { roll -= t.weight; if (roll <= 0) { type = name; break; } }
  }
  const t = I.types[type];
  const [min, max] = t.matchdays;
  const length = Math.round(min + rng() * (max - min)) + (previous ? previous.matchdaysLeft + 1 : 0);
  const injury: Injury = {
    type, matchdaysLeft: length, matchdaysTotal: length, ovrPenalty: t.ovrPenalty, pacePenalty: t.pacePenalty,
    cause: previous ? 'recaida' : cause, startedAt: st.date, privatePhysio: false, returnedEarly: false,
  };
  st.player.injury = injury;
  st.player.injuryHistory.push({ type, startedAt: st.date, matchdaysMissed: 0, relapse: Boolean(previous) });
  st.player.morale = clamp(st.player.morale - 6, 0, 100);
  pushLog(st, `🩹 ${previous ? 'Recaída' : 'Lesión'}: ${INJURY_NAMES[type]}, ${length} ${length === 1 ? 'fecha' : 'fechas'}.`);
  return injury;
}

/** Pasa una fecha: descuenta baja y da el alta. */
export function healOneMatchday(st: CareerState, missed: boolean): void {
  const injury = st.player.injury;
  if (!injury) return;
  const record = st.player.injuryHistory.at(-1);
  if (record && missed) record.matchdaysMissed++;
  if (--injury.matchdaysLeft <= 0) {
    st.player.injury = null;
    pushLog(st, `✅ Alta médica: ${INJURY_NAMES[injury.type]} superada.`);
  }
}

export const physioCost = (st: CareerState): number => Math.max(I.physio.cost / 20, Math.min(I.physio.cost * 5, st.contract.weeklyWage));

export function payPhysio(st: CareerState): boolean {
  const injury = st.player.injury;
  const cost = Math.round(physioCost(st));
  if (!injury || injury.privatePhysio || injury.matchdaysLeft <= I.physio.minMatchdaysLeft || st.player.bank < cost) return false;
  st.player.bank -= cost;
  injury.privatePhysio = true;
  injury.matchdaysLeft -= Math.max(1, Math.round(injury.matchdaysLeft * 0.3));
  return true;
}
