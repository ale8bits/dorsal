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
  /** Lo pactado en la mesa, si te sentaste. */
  terms?: DealTerms; mood?: TableMood;
}
/** Todo lo que se puede poner en un papel. */
export interface DealTerms {
  /** Con `option` > 0, la cesión lleva opción de compra. */
  kind: 'compra' | 'cesion'; fee: Euros; option: Euros;
  /** En cuántos años se paga. */
  parts: 1 | 2 | 3;
  /** Parte de una venta futura, en %. */
  resale: number;
  /** Qué parte del sueldo paga quien lo recibe, en %. */
  share: number;
  /** Cambia de club en el primer mercado que haya; si no, al acabar el curso. */
  now: boolean;
}
/** Cómo está quien tienes delante. */
export interface TableMood { patience: number; /** Preguntas gastadas, descanso y farol. */ asked: number; rested: boolean; bluffed: boolean; quiz: boolean; rounds: number }
/** Firmado: llega cuando acabe el curso, o en el mercado de invierno. `loan`: cedido, con su opción de compra. */
export interface Coming { playerId: PlayerId; name: string; clubId: ClubId; wage: Euros; years: number; fee: Euros; resale: number; at?: 'invierno'; loan?: Euros }
/** Se marcha cuando acabe el curso, o en el mercado de invierno. `loan`: cedido. */
export interface Going { playerId: PlayerId; clubId: ClubId; at?: 'invierno'; loan?: { share: number; option: Euros } }
/** Plazos pendientes: más de cero, te deben; menos, debes. */
export interface Due { name: string; amount: Euros; left: number }
/** Un club que quiere a uno de los tuyos. */
export interface Buyer { playerId: PlayerId; clubId: ClubId; kind: 'compra' | 'cesion'; fee: Euros; left: number; pushed?: true; terms?: DealTerms; mood?: TableMood }
export interface Loan { player: SquadPlayer; wage: Euros; until: number; clubId: ClubId; option?: Euros }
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
  coming?: Coming[]; going?: Going[]; dues?: Due[];
  /** Lo que te toca si revenden a quien vendiste, en %. */
  cuts?: Record<PlayerId, number>;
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
/** Lo que más le importa a cada club, y no lo dice si no preguntas. */
export type Taste = 'contado' | 'futuro' | 'prisa' | 'sueldo';
/** Cómo cae una oferta. */
export type Answer = 'trato' | 'cerca' | 'sube' | 'lejos' | 'insulto' | 'fuera' | 'no-cede' | 'opcion-baja';
/** Lo que se puede hacer en una mesa, aparte de poner números. */
export type Move = 'gusto' | 'limite' | 'apretar' | 'descanso' | 'farol';
