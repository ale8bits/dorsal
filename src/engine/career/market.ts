import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { ClausePayment, ClausePolicy, ClauseSettlement, Euros } from '../../types/index.ts';
import { clamp, sampleCurve } from '../core/math.ts';

const { market } = BALANCE_CONFIG;

export interface ValuationInput {
  ovr: number;
  potential: number;
  age: number;
  contractYearsLeft: number;
  /** −1 a +1 */
  form: number;
}

/** Tres cifras significativas: los importes se leen bien y siguen siendo enteros. */
function roundMoney(value: number): Euros {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, value))) - 2);
  return Math.round(value / step) * step;
}

export function marketValue(input: ValuationInput): Euros {
  const { value } = market;
  const upside = 1 + Math.max(0, input.potential - input.ovr) * sampleCurve(market.potentialBonusPerPoint, input.age);
  const raw = value.base * Math.exp(value.growth * (input.ovr - value.pivotOvr))
    * sampleCurve(market.ageFactor, input.age)
    * sampleCurve(market.contractYearsFactor, input.contractYearsLeft)
    * (1 + clamp(input.form, -1, 1) * market.formSwing)
    * upside;
  // De niño se paga la promesa, no al jugador: solo un prodigio que ya rinde vale como un adulto.
  const proven = clamp((input.ovr - value.minorOvr[0]!) / (value.minorOvr[1]! - value.minorOvr[0]!), 0, 1);
  const known = sampleCurve(value.minor, input.age);
  const grown = known + (1 - known) * proven;
  return roundMoney(clamp(raw * grown, grown < 1 ? value.minorMin : value.min, value.max));
}

export function clauseBounds(playerValue: Euros): { min: Euros; max: Euros } {
  const { floor, cap, minMultiple, maxMultiple } = market.clause;
  return {
    min: roundMoney(clamp(playerValue * minMultiple, floor, cap)),
    max: roundMoney(clamp(playerValue * maxMultiple, floor, cap)),
  };
}

export function releaseClause(playerValue: Euros, policy: ClausePolicy): Euros {
  const { min, max } = clauseBounds(playerValue);
  return clamp(roundMoney(playerValue * market.clause.multiplier[policy]), min, max);
}

export function weeklyWage(playerValue: Euros, policy: ClausePolicy): Euros {
  const { weeklyShareOfValue, min, max } = market.wage;
  return roundMoney(clamp(playerValue * weeklyShareOfValue * market.clause.wageFactor[policy], min, max));
}

/**
 * Lo que mueve tu sueldo. El valor de traspaso se hunde con los años porque nadie te revenderá; lo que juegas, no:
 * se paga como en la plenitud, con una rebaja suave de veterano, y sin castigar que se acabe el contrato.
 */
export function payValue(input: ValuationInput): Euros {
  const { prime, veteran, years } = market.wage;
  const value = marketValue({ ...input, age: Math.min(input.age, prime), contractYearsLeft: Math.max(years, input.contractYearsLeft) });
  return roundMoney(value * sampleCurve(veteran, input.age));
}

/** Paga primero el respaldo del club y el jugador solo cubre el resto. No mueve dinero: lo calcula. */
export function settleClause({ clause, ownFunds, backing }: ClausePayment): ClauseSettlement {
  if (![clause, ownFunds, backing].every((n) => Number.isSafeInteger(n) && n >= 0)) {
    throw new RangeError('Los importes deben ser euros enteros no negativos');
  }
  const paidByBacker = Math.min(backing, clause);
  const paidByPlayer = clause - paidByBacker;
  return paidByPlayer <= ownFunds
    ? { ok: true, paidByPlayer, paidByBacker }
    : { ok: false, shortfall: paidByPlayer - ownFunds };
}
