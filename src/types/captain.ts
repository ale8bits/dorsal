import type { Side } from './match.ts';

export type CoinFace = 'cara' | 'cruz';
export type TossPick = 'saque' | 'campo';
/** Lo que decides como capitán cuando algo salta. */
export type CaptainMove = 'respeto' | 'protestar' | 'callar' | 'calmar' | 'encararse' | 'apartarse';
export interface CaptainState {
  side: Side;
  /** Ascendente sobre los demás, 0–1. */
  voice: number;
  talks: number;
  toss?: { call: CoinFace; fell: CoinFace; won: boolean; pick?: TossPick };
  /** Quién sacó en la primera parte: en la segunda saca el otro. */
  first?: Side;
  /** Cómo mide ahora el árbitro a cada equipo; 1 es su vara de siempre. */
  mood: Record<Side, { cards: number; fouls: number }>;
  /** Compañeros a los que libraste de una tarjeta. */
  calmed: number;
}
