import type { ClubId, CompetitionId, Formation, GameDate, Mentality, Percent } from './common.ts';
import type { Look, PlayStyle } from './match.ts';
import type { Position, SquadPlayer } from './player.ts';

/**
 * Lo único con marca. Sale de un paquete de identidad en /data (real o ficticio):
 * cambiar nombres y colores no toca reglas ni partidas.
 */
export interface ClubIdentity {
  name: string;
  shortName: string;
  country: string;
  primaryColor: string;
  secondaryColor: string;
  pattern: 'liso' | 'rayas' | 'franja' | 'mitades';
}

export type Tier = 1 | 2 | 3 | 4 | 5;

export interface Club {
  id: ClubId;
  identity: ClubIdentity;
  competitionId: CompetitionId;
  tier: Tier;
  /** Nivel actual y nivel histórico hacia el que tiende. */
  ovr: number;
  baseOvr: number;
  /** Su nivel de siempre: con los años vuelve hacia él. Falta hasta su primer cambio de curso. */
  root?: number;
  reputation: Percent;
  formation: Formation;
  mentality: Mentality;
  coachName: string;
  /** Momento real con el que empieza una carrera de mánager; se va apagando cada verano. */
  now?: { mood: number; purse: number };
  /** La trajo su DT; sin esto, la que se le conoce al club. */
  style?: PlayStyle;
  squad: SquadPlayer[];
  /** Es el filial de este club. */
  parentId?: ClubId;
  /** Club de categoría inferior: solo existe como rival de un filial. */
  lower?: true;
  /** Va al Mundial de Clubes aunque juegue en la liga de tu país. */
  world?: true;
}

/** Fila del catálogo de /data. */
export interface ClubSeed { id: ClubId; ovr: number; real: ClubIdentity; alias: { name: string; shortName: string } }
export interface LeagueSeed { id: CompetitionId; name: string; tier: Tier; country: string; clubs: ClubSeed[] }
export interface YouthSeed { league: string; cup: string; grounds: ('parque' | 'solar' | 'poli' | 'colegio')[]; clubs: string[] }
export interface NationSeed { id: string; name: string; ovr: number; primaryColor: string; secondaryColor: string }
/** Plantilla real: los puestos que falten hasta completar se inventan. */
export interface RosterSeed { coach: string; players: { name: string; position: Position; ovr: number; birth: GameDate; jersey: number; look?: Look }[] }
/** Cómo le va de verdad a un club. `mood`: −1 a 1; `purse`: 1 es el dinero normal para su nivel. */
export interface Situation { league: string; place: number; teams: number; played: number; points: number; mood: number; purse: number; note: string }
export interface Catalog {
  /** Situación real por club, para el Modo Mánager. */
  situations?: Record<ClubId, Situation>;
  /** Quienes van además de las 20 fichas; ya están incluidos en `rosters`. */
  extras?: Record<ClubId, RosterSeed['players']>;
  /** Por id de club; las selecciones van como `nat-xx`. */
  rosters: Record<ClubId, RosterSeed>;
  leagues: LeagueSeed[];
  nations: NationSeed[];
  /** Clubes sin liga propia, para el Mundial de Clubes. */
  world: LeagueSeed;
  /** Liga profesional que se suma si es la de tu país. */
  homes?: Record<string, LeagueSeed>;
  /** Las de `homes` que entran en todas las partidas. */
  majors?: readonly string[];
  /** Cómo se llama el fútbol de barrio en cada país; sin entrada, el de serie. */
  youth?: Record<string, YouthSeed>;
  firstNames: string[];
  lastNames: string[];
}

export interface StandingRow {
  clubId: ClubId;
  played: number; won: number; drawn: number; lost: number;
  goalsFor: number; goalsAgainst: number; points: number;
}
