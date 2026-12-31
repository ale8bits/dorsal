import type { ClubId, Euros } from './common.ts';
import type { SquadStatus } from './player.ts';

/** Lo que puedes poner sobre la mesa. */
export type AskId = 'sueldo' | 'prima' | 'gol' | 'titulo' | 'papel' | 'dorsal' | 'anos' | 'clausula' | 'traspaso' | 'cesion' | 'opcion';
export type ExitKind = 'traspaso' | 'cesion' | 'opcion';
/** Lo pactado hasta ahora. Nada vale hasta firmar. */
export interface Terms {
  wage: Euros;
  signing: Euros;
  /** Por gol, o por portería a cero si defiendes. */
  goal: Euros;
  title: Euros;
  years: number;
  clause: Euros | null;
  status: SquadStatus;
  jersey?: number;
}
/** Contraoferta: te dan lo que pides (o algo parecido) a cambio de otra cosa. */
export interface Counter { ask: AskId | 'rebaja'; key: string; terms: Terms; exit?: ExitKind }
export interface TableLine { who: 'tu' | 'agente' | 'club'; key: string; ask?: AskId; terms?: Terms; rival?: ClubId }
export interface BargainTable {
  clubId: ClubId;
  /** null: tu propio club, sin oferta de por medio. */
  offerId: string | null;
  mode: 'agente' | 'tu';
  patience: number;
  /** De 0 a 100: la fuerza con la que llegas. */
  power: number;
  start: Terms;
  terms: Terms;
  /** Tope de sueldo que están dispuestos a pagar. */
  maxWage: Euros;
  wins: AskId[];
  counter?: Counter;
  lines: TableLine[];
  /** Se acabó la paciencia: firmas esto o te levantas. */
  last?: true;
}
