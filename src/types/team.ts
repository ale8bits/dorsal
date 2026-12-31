import type { Euros, Formation, Mentality, Percent, PlayerId } from './common.ts';
import type { PlayStyle } from './match.ts';

/** Correcciones a la forma de jugar que da `BALANCE.styles`. */
export interface Tweak { line?: number; risk?: number; pressers?: number; through?: number; long?: number; carry?: number; wide?: number }
/** Mandos de la pizarra, de 0 (poco) a 2 (mucho). */
export type Dial = 0 | 1 | 2;
export type DialId = 'press' | 'line' | 'tempo' | 'width';
export type TakerId = 'captain' | 'penalty' | 'freeKick';
/** Trabajo de la semana. */
export type WorkId = 'suave' | 'normal' | 'fuerte' | 'tactico';

/** La pizarra de un mánager. */
export interface Plan {
  formation: Formation; play: PlayStyle; mentality: Mentality;
  dials: Record<DialId, Dial>;
  /** `auto`: el once lo pone el ayudante, respetando a los que fijas. */
  auto: boolean;
  /** Un jugador por puesto de la formación; los huecos los cubre el ayudante. */
  eleven: (PlayerId | null)[];
  takers: Record<TakerId, PlayerId | null>;
  /** Lo que el equipo domina cada dibujo, 0–100. */
  known: Partial<Record<Formation, Percent>>;
  work: WorkId;
}
/** No está, pero no por lesión. */
export type LeaveId = 'permiso' | 'enfermo';
export type KnockId = 'golpe' | 'sobrecarga' | 'muscular' | 'esguince' | 'rotura' | 'cruzado';
/** Cómo está un jugador de tu plantilla, y sus números del curso. */
export interface Shape {
  energy: Percent; morale: Percent;
  /** −1 (en crisis) a 1 (en racha). */
  form: number;
  /** Fechas de baja por lesión, y de qué. */
  out?: { left: number; what: KnockId | LeaveId };
  /** Partidos de sanción. */
  ban?: number;
  yellows: number;
  /** Partidos seguidos sin jugar. */
  idle: number;
  apps: number; goals: number; assists: number; ratings: number;
  /** Le prometiste minutos: partidos que le quedan para verlos. */
  promise?: number;
}
export type StaffRole = 'asistente' | 'fisico' | 'porteros' | 'medico' | 'ojeador' | 'cantera';
export interface StaffMember { id: string; name: string; role: StaffRole; /** 1 a 5. */ level: number; wage: Euros }
export type ChatTone = 'animar' | 'exigir' | 'prometer';
