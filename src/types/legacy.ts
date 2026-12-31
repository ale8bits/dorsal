import type { ClubId } from './common.ts';
import type { Look } from './match.ts';
import type { Position } from './player.ts';

export type FameStep = 0 | 1 | 2 | 3 | 4;
export interface Legacy {
  /** Logros conseguidos, con el año. */
  done: { id: string; year: number }[];
  /** Hasta dónde ha llegado cada club contigo: canción, mural, puerta y estatua. */
  fame: Record<ClubId, FameStep>;
  /** Récords que has batido: `club:<id>`, `seleccion`. */
  broken: string[];
}
export interface Ancestor { name: string; look: Look; position: Position; jersey: number; clubId: ClubId; from: number; to: number; goals: number; assists: number; appearances: number; titles: number; golden: number; caps: number; peakOvr: number; legacyScore: number; legacyTitle: string }
/** Tu familia en el fútbol. El último es tu padre o tu madre. */
export interface Lineage { child: 'hijo' | 'hija'; ancestors: Ancestor[] }
