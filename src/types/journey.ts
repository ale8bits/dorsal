import type { ClubId } from './common.ts';

export type AimId = 'goles' | 'asistencias' | 'cero' | 'partidos' | 'nota' | 'puesto' | 'titulo' | 'encargos' | 'paradas' | 'robos' | 'crear' | 'desborde';
export interface Aim { id: AimId; need: number; level: 1 | 2 | 3 }
export type Trait = 'lider' | 'humilde' | 'estrella' | 'rebelde';
export type MoveRequest = 'traspaso' | 'cesion';
/** Reto sorpresa de un partido. */
export type DareId = 'marca' | 'remonta' | 'desempata' | 'aguanta' | 'brilla' | 'para' | 'roba';
export interface Dare { id: DareId; from: number; until: number; state: 'vivo' | 'hecho' | 'fallado'; /** Lo que llevabas al empezar (goles y pases, o paradas, o robos) y el marcador. */ mine: number; score: [mine: number, other: number] }

/** Lo que tú decides sobre tu carrera; falta en partidas antiguas hasta que toca. */
export interface Journey {
  aims?: { year: number; options: Aim[]; chosen: number[]; /** Encargos cumplidos al empezar el curso. */ tasks: number };
  /** Cursos con las tres metas cumplidas. */
  fullAims?: number;
  ask?: MoveRequest;
  dream?: ClubId;
  /** Temporada en la que pediste dorsal por última vez. */
  askedNumber?: number;
  traits?: Partial<Record<Trait, number>>;
  chapter?: number;
  /** Mercado en el que ya negociaste con tu club. */
  tabled?: number;
  metAims?: { year: number; n: number };
  /** Te compran tras la cesión: se ofrece en el mercado de verano. */
  option?: { clubId: ClubId; fee: number };
  /** Capítulos con los tres hitos cobrados. */
  cleared?: number[];
  farewell?: { reason: 'voluntario' | 'edad' | 'lesion' | 'sin-ofertas'; score?: [number, number]; goals?: number };
}
