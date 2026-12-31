/** Euros enteros. Nunca "miles" (así trabajaba el prototipo v5) ni decimales. */
export type Euros = number;
/** Valor acotado 0–100 (energía, moral, confianza...). */
export type Percent = number;
export type ClubId = string;
export type PlayerId = string;
export type CompetitionId = string;

/** Calendario del juego: años de 52 semanas. Sin Date: el motor no lee el reloj real. */
export interface GameDate {
  year: number;
  /** 1–52 */
  week: number;
}

export type CareerStage =
  | 'barrio' // 15–17
  | 'escaparate' // 18–20
  | 'consolidacion' // 21–26
  | 'elite' // 27–32
  | 'ocaso' // 33+
  | 'epilogo'; // retirado

/** Flujos de azar independientes: un sorteo del mercado no altera el siguiente partido. */
export type RngStream = 'career' | 'match' | 'market' | 'medical' | 'drama';

export type Mentality = 'ultraofensiva' | 'ofensiva' | 'equilibrada' | 'defensiva' | 'bus';
export type Formation = '4-3-3' | '4-4-2' | '3-5-2' | '5-3-2' | '4-2-3-1' | '3-4-3';
