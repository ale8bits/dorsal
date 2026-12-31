import type { ClubId, Euros, GameDate, PlayerId } from './common.ts';
import type { SquadPlayer } from './player.ts';

export type TradeKind = 'compra' | 'cesion' | 'libre';
/** Una negociación tuya para traer a alguien: primero su club, luego él. */
export interface Bid {
  playerId: PlayerId; name: string; clubId: ClubId | null; kind: TradeKind;
  stage: 'club' | 'jugador';
  /** Lo que pide ahora el club, o el traspaso ya pactado. */
  fee: Euros;
  /** Lo que pide el jugador por semana. */
  wage: Euros; years: number;
  /** Ofertas rechazadas en esta parte; a la tercera se levantan. */
  tries: number;
  /** Lo último que contestaron. */
  said: 'abre' | 'sube' | 'cerca' | 'pactado';
}
/** Un club que quiere a uno de los tuyos. */
export interface Buyer { playerId: PlayerId; clubId: ClubId; kind: 'compra' | 'cesion'; fee: Euros; left: number; pushed?: true }
export interface Loan { player: SquadPlayer; wage: Euros; until: number; clubId: ClubId }
export type ScoutProfile = 'promesa' | 'listo' | 'ganga' | 'juvenil';
export type ScoutLine = 'POR' | 'DEF' | 'MED' | 'ATA' | 'todas';
export interface Mission { id: string; region: string; line: ScoutLine; profile: ScoutProfile; left: number }
export interface ScoutReport { id: string; date: GameDate; region: string; profile: ScoutProfile; found: PlayerId[]; /** Chicos que se vinieron a tu cantera. */ kids: string[] }

export interface TradeState {
  bids: Bid[]; buyers: Buyer[];
  /** Los tuyos en el escaparate. */
  listed: Record<PlayerId, 'venta' | 'cesion'>;
  /** Con quién no se puede negociar, y hasta qué fecha. */
  shut: Record<PlayerId, number>;
  /** Jugadores sin equipo. */
  free: SquadPlayer[];
  /** Los tuyos que están cedidos fuera. */
  loans: Loan[];
  watch: PlayerId[];
  /** De quién conoces el techo. */
  seen: PlayerId[];
  missions: Mission[]; reports: ScoutReport[];
  sold: Euros; spent: Euros;
  /** Parte del nivel del club que aún no llega a un punto entero. */
  rest: number;
}
/** Un chico de la cantera. */
export interface Kid extends SquadPlayer { /** 0,5 a 1,5: lo rápido que aprende. */ gift: number }
export interface Academy { level: number; kids: Kid[]; /** Curso en el que se amplió por última vez. */ built: number; raised: number }
