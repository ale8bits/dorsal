import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerStage, GameDate } from '../../types/index.ts';

const { weeksPerYear, stageStartAge, retirement } = BALANCE_CONFIG.career;

export function addWeeks(date: GameDate, weeks: number): GameDate {
  const total = date.year * weeksPerYear + (date.week - 1) + weeks;
  return { year: Math.floor(total / weeksPerYear), week: (total % weeksPerYear) + 1 };
}

export function ageAt(birth: GameDate, date: GameDate): number {
  return date.year - birth.year - (date.week < birth.week ? 1 : 0);
}

export function stageFor(age: number, retired: boolean): CareerStage {
  if (retired) return 'epilogo';
  if (age >= stageStartAge.ocaso) return 'ocaso';
  if (age >= stageStartAge.elite) return 'elite';
  if (age >= stageStartAge.consolidacion) return 'consolidacion';
  if (age >= stageStartAge.escaparate) return 'escaparate';
  return 'barrio';
}

export const canRetire = (age: number): boolean => age >= retirement.voluntaryFromAge;
export const mustRetire = (age: number): boolean => age >= retirement.mandatoryAge;
