import type { KitColors, Look, MatchState, MatchVisuals } from './match.ts';
import type { DramaEffects } from './save.ts';

/** Quién manda en la pista y a qué se juega. */
export interface ParkChallenge {
  id: string; name: string; text: string; look: Look; kit: KitColors;
  /** Jugadores de campo por lado; además hay un portero en cada portería. */
  sides: [number, number];
  /** Goles que hay que marcar. */
  goals: number;
  /** Solo cuentan tus goles, y tienes estos segundos. */
  seconds?: number;
  /** Si te marcan, pierdes. */
  clean?: true;
  /** Nivel del rival respecto al tuyo. */
  gap: number;
  light: MatchVisuals['light']; ground: NonNullable<MatchVisuals['ground']>;
  win: string; lose: string;
  prize: { text: string; cash?: number; wages?: number; points?: number; item?: string; effects?: DramaEffects };
}
export interface Park { match: MatchState; rule: Pick<ParkChallenge, 'goals' | 'seconds' | 'clean'>; time: number; state: 'juego' | 'ganado' | 'perdido'; /** Segundos que se deja ver el último gol. */ left: number }
export interface ParkState { beaten: string[]; wins: number; losses: number; /** Última fecha en que jugaste: curso y jornada. */ played: string }
