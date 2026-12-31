import type { ClubId, CompetitionId, Euros, GameDate } from './common.ts';
import type { StatLine } from './player.ts';
import type { AwardId } from './story.ts';

export interface Honour {
  type: 'liga' | 'copa' | 'continental' | 'libertadores' | 'europa-league' | 'conference' | 'mundial-clubes' | 'seleccion' | 'balon-de-oro' | 'bota-de-oro' | 'premio-individual';
  competitionId: CompetitionId | null;
  clubId: ClubId | null;
  year: number;
  /** Cuál, si es un premio de la gala. */
  award?: AwardId;
}

export interface RetirementSummary {
  retiredAt: GameDate;
  age: number;
  reason: 'voluntario' | 'edad' | 'lesion' | 'sin-ofertas';
  clubs: { clubId: ClubId; from: GameDate; to: GameDate; loan: boolean; stats: StatLine }[];
  /** Debe ser igual a la suma de `clubs[].stats`. */
  totals: StatLine;
  internationalCaps: number;
  honours: Honour[];
  injuries: { count: number; matchdaysMissed: number; relapses: number };
  peakOvr: number;
  highestClausePaid: Euros;
  careerEarnings: Euros;
  /** 0–100; decide el título final. */
  legacyScore: number;
  legacyTitle: string;
}
