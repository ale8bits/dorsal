import type { ClubId, Euros, GameDate } from './common.ts';
import type { SquadStatus } from './player.ts';

export type ContractKind = 'formativo' | 'profesional' | 'cesion';
/** Postura de negociación: rebajar facilita salir, blindar da seguridad al club. */
export type ClausePolicy = 'rebajada' | 'estandar' | 'blindada';

export interface Contract {
  kind: ContractKind;
  /** Club dueño de los derechos. En una cesión difiere de `playingClubId`. */
  ownerClubId: ClubId;
  playingClubId: ClubId;
  start: GameDate;
  end: GameDate;
  /** Por jornada. */
  weeklyWage: Euros;
  bonuses: { goal: Euros; cleanSheet: Euros };
  clausePolicy: ClausePolicy;
  /** null = sin cláusula (permitido en contratos formativos). */
  releaseClause: Euros | null;
  promisedStatus: SquadStatus;
  /** Apuestan por ti siendo un crío: hasta los 19 no bajas de la rotación. */
  bet?: true;
  /** Prima por cada título del club. */
  titleBonus?: Euros;
  /** El papel se pactó en la mesa: si no lo cumplen, puedes reclamar. */
  promise?: true;
  broken?: true;
  /** Cláusula rebajada en la mesa: no sube sola cada verano. */
  lowClause?: true;
  /** En una cesión, precio al que pueden comprarte. */
  buyOption?: Euros;
}

/** El que paga puede sumar fondos propios y respaldo del club comprador. */
export interface ClausePayment {
  clause: Euros;
  ownFunds: Euros;
  backing: Euros;
}
export type ClauseSettlement =
  | { ok: true; paidByPlayer: Euros; paidByBacker: Euros }
  | { ok: false; shortfall: Euros };

export interface TransferOffer {
  id: string;
  fromClubId: ClubId;
  type: 'traspaso' | 'cesion' | 'clausula' | 'libre' | 'renovacion' | /** Al filial de `fromClubId`. */ 'cantera' | /** Del filial al primer equipo. */ 'ascenso';
  fee: Euros;
  proposed: Contract;
  /** Tu club se niega: solo sales completando la cláusula. */
  vetoed: boolean;
  deadlineDay: boolean;
  /** Te llama tu mentor. */
  mentor?: true;
  /** Tu club soñado. */
  dream?: true;
  /** Prima de fichaje conseguida negociando. */
  signing?: Euros;
  /** Ya te sentaste a negociarla. */
  talked?: true;
  /** Ejecutan la opción de compra de tu cesión. */
  option?: true;
}
