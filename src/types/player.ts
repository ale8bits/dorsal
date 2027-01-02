import type { Deeds } from './role.ts';
import type { Celebration } from './match.ts';
import type { ClubId, Euros, GameDate, Percent, PlayerId } from './common.ts';
import type { Injury, InjuryRecord } from './injury.ts';

/** EXT cubre EI y ED; la banda concreta va en `position`. POR queda para la carrera especial. */
export type Archetype = 'DFC' | 'MCD' | 'MC' | 'EXT' | 'DC' | 'POR';
export type Position = 'POR' | 'DFC' | 'LI' | 'LD' | 'MCD' | 'MC' | 'MCO' | 'EI' | 'ED' | 'DC';

/**
 * 1–99, con decimales internos (la UI redondea).
 * El OVR NO se guarda: se calcula con `overall()` para que nunca se contradigan.
 */
export interface Attributes {
  // Físicos: caen primero.
  pace: number;
  stamina: number;
  strength: number;
  // Técnicos: meseta larga.
  finishing: number;
  dribbling: number;
  tackling: number;
  goalkeeping: number;
  // Oficio: lo que compensa el ocaso.
  passing: number;
  vision: number;
  positioning: number;
  setPieces: number;
}
export type AttributeKey = keyof Attributes;

export interface StatLine {
  appearances: number;
  minutes: number;
  goals: number;
  assists: number;
  cleanSheets: number;
  yellowCards: number;
  redCards: number;
  /** Paradas, robos, pases que hacen daño y regates; falta en partidas anteriores. */
  deeds?: Deeds;
  /** Media de notas 0–10; null si no ha jugado. */
  averageRating: number | null;
}

export type SquadStatus = 'juvenil' | 'suplente' | 'rotacion' | 'titular' | 'estrella' | 'capitan';

export interface Appearance {
  skin: number;
  hair: number;
  hairColor: number;
  boots: number;
  beard?: number;
  build?: number;
  extra?: number;
}

export interface Relationships {
  coach: Percent;
  dressingRoom: Percent;
  fans: Percent;
  press: Percent;
  board: Percent;
  /** Pareja, familia y amigo de la infancia; los personajes concretos viven en /data. */
  innerCircle: Percent;
}

export interface SponsorDeal {
  id: string;
  brand: string;
  /** Por jornada. */
  pay: Euros;
}

export interface Discipline {
  yellows: number;
  /** Partidos de sanción pendientes. */
  suspended: number;
}

/** Jugador controlado por el usuario. */
export interface Player {
  /** Tu festejo de gol. */
  celebration?: Celebration;
  id: PlayerId;
  name: string;
  nationality: string;
  /** La edad se deriva de aquí y del calendario; nunca se almacena. */
  birth: GameDate;
  archetype: Archetype;
  position: Position;
  jersey: number;
  attributes: Attributes;
  /** Techo de OVR. Oculto en la UI: se muestra como informe de ojeador. */
  potential: number;
  peakOvr: number;
  /** Cuidado físico acumulado; frena el declive. */
  physicalCare: Percent;
  energy: Percent;
  morale: Percent;
  /** Forma reciente, −1 (crisis) a +1 (racha). */
  form: number;
  charisma: Percent;
  reputation: Percent;
  clubId: ClubId;
  squadStatus: SquadStatus;
  bank: Euros;
  sponsors: SponsorDeal[];
  relationships: Relationships;
  injury: Injury | null;
  injuryHistory: InjuryRecord[];
  discipline: Discipline;
  internationalCaps: number;
  /** Temporada en curso. */
  season: StatLine;
  /** Total de carrera; INCLUYE la temporada en curso. */
  career: StatLine;
  appearance: Appearance;
}

/** Compañeros y rivales: versión ligera; sus atributos se derivan de OVR + posición. */
export interface SquadPlayer {
  id: PlayerId;
  name: string;
  birth: GameDate;
  position: Position;
  jersey: number;
  ovr: number;
  potential: number;
  /** País de quien sale de una cantera; a los reales los sitúa su selección. */
  nation?: string;
  /** Solo las figuras: el resto recibe una cara estable a partir de su id. */
  look?: { skin: number; hair: number; hairColor: number; beard?: number; build?: number; extra?: number };
}
