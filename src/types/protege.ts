import type { ClubId, PlayerId } from './common.ts';
import type { Look } from './match.ts';
import type { Position } from './player.ts';

/** El juvenil al que aconsejas. */
export interface Protege {
  id: PlayerId; name: string; look: Look; position: Position;
  age: number; ovr: number; potential: number;
  /** Lo que confía en ti, 0–100. */
  bond: number;
  /** Lo ganado con tus consejos este curso; se suma en verano. */
  growth: number;
  /** Consejos dados y cuándo toca el próximo (en fechas de tu carrera). */
  advice: number; nextAt: number;
  clubId: ClubId;
  /** En la cantera, contigo arriba, en el equipo de tu rival, por su cuenta o ya retirado. */
  state: 'cantera' | 'contigo' | 'rival' | 'lejos' | 'retirado';
  /** Situaciones ya vividas. */
  seen: string[];
  faced?: number;
  /** Noticia suya que aún no te han contado. */
  pending?: string;
}
