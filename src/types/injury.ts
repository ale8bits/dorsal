import type { GameDate } from './common.ts';

export type InjuryType =
  | 'contractura'
  | 'sobrecarga'
  | 'esguince'
  | 'rotura-fibrilar'
  | 'fractura-leve';

export interface Injury {
  type: InjuryType;
  /** Jornadas que faltan para el alta. */
  matchdaysLeft: number;
  matchdaysTotal: number;
  /** Penalizaciones POSITIVAS que se restan mientras dura. */
  ovrPenalty: number;
  pacePenalty: number;
  cause: 'partido' | 'entrenamiento' | 'fatiga' | 'entrada-rival' | 'recaida';
  startedAt: GameDate;
  privatePhysio: boolean;
  /** Volvió antes del alta: activa el multiplicador de recaída. */
  returnedEarly: boolean;
}

export interface InjuryRecord {
  type: InjuryType;
  startedAt: GameDate;
  matchdaysMissed: number;
  relapse: boolean;
}
