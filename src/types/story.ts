import type { MatchStory } from './press.ts';
import type { ClubId, CompetitionId } from './common.ts';
import type { GameDate } from './common.ts';
import type { Position } from './player.ts';
import type { Look } from './match.ts';
import type { DramaEffects } from './save.ts';

export type GoalId = 'gol' | 'asistencia' | 'participar' | 'doblete' | 'victoria' | 'nota' | 'cero' | 'derbi' | 'duelo' | 'candado' | 'paradas' | 'robos' | 'crear' | 'desborde';
/** Encargo para el próximo partido. `level` 1–3 multiplica el premio. */
export interface MatchGoal { id: GoalId; level: number; key: string }

/** El rival de tu generación: juega de verdad en su club con el id `nemesis`. */
export interface Nemesis {
  name: string; look: Look; position: Position; birth: GameDate; ovr: number; clubId: ClubId;
  season: { goals: number; assists: number }; career: { goals: number; assists: number };
  titles: number; golden: number;
  /** Tus partidos contra él. */
  versus: { won: number; drawn: number; lost: number };
  retired: boolean;
  /** Los que ya son veteranos cuando los conoces se retiran más tarde que los demás. */
  until?: number;
}

export type PressId = 'exhibicion' | 'hat-trick' | 'doblete' | 'decisivo' | 'gol' | 'asistente' | 'muro' | 'parador' | 'ladron' | 'derbi-ganado' | 'derbi-perdido' | 'duelo-ganado' | 'duelo-perdido'
  | 'expulsion' | 'goleada' | 'paliza' | 'gris' | 'solido' | 'rival-ficha' | 'rival-titulo' | 'rival-oro' | 'rival-retiro';
/** Noticia con hechos reales; el texto lo pone /data. */
export interface PressItem { id: PressId; variant: number; date: GameDate; clubId: ClubId; otherId: ClubId; score: [number, number]; goals: number; assists: number }

export type WorldId = 'goleada-ajena' | 'sorpresa' | 'hat-trick-ajeno' | 'lider' | 'racha' | 'apuros' | 'destituido' | 'cae-grande' | 'fichaje' | 'empate-loco';
/** Lo que pasa lejos de ti. `who`: jugador o técnico del que se habla; `n`: racha, goles… */
export interface WorldItem { id: WorldId; variant: number; date: GameDate; clubId: ClubId; otherId: ClubId; score: [number, number]; who: string; n: number }

export type MomentType = 'bienvenida' | 'nemesis' | 'presentacion' | 'debut' | 'primer-gol' | 'primer-cero' | 'convocatoria' | 'final' | 'campeon' | 'gala' | 'record' | 'estatua' | 'capitulo';
export interface Moment {
  type: MomentType; clubId: ClubId; otherId?: ClubId; competitionId?: CompetitionId; year: number;
  chapter?: number;
  /** Gala: de tercero a primero. */
  podium?: { name: string; clubId: ClubId; me: boolean }[];
  /** La gala entera; falta en guardados anteriores. */
  gala?: Gala;
}

/** Títulos con celebración propia. */
export type TitleId = 'juvenil' | 'copa-juvenil' | 'filial' | 'liga' | 'segunda' | 'copa' | 'europa' | 'libertadores' | 'uel' | 'uecl' | 'clubes' | 'mundial' | 'continental';

export type AwardId = 'club' | 'entrenador' | 'kopa' | 'yashin' | 'muller' | 'bota-de-oro' | 'balon-de-oro';
export interface Nominee { name: string; clubId: ClubId; me: boolean; goals: number; assists: number; sheets: number; look: Look; jersey: number }
/** Tres nominados; gana el primero. */
export interface Award { id: AwardId; nominees: Nominee[] }
export interface Gala { awards: Award[]; eleven: { name: string; position: Position; me: boolean }[]; /** Estás en la sala; si no, la ves en casa. */ invited: boolean }

export interface Story {
  goal: MatchGoal | null;
  streak: number; completed: number;
  nemesis: Nemesis;
  press: PressItem[];
  /** Noticias de otros; falta en guardados anteriores. */
  world?: WorldItem[];
  moments: Moment[];
  /** Escenas que solo pasan una vez. */
  seen: MomentType[];
}

export type DrillType = 'faltas' | 'regates' | 'pases' | 'circuito' | 'paradas' | 'tutorial' | RoleDrill;
/** Los propios de un puesto. */
export type RoleDrill = 'penales' | 'salidas' | 'aereos' | 'saque' | 'robos' | 'despejes' | 'anticipar' | 'hueco' | 'centros' | 'definicion' | 'remates' | 'tutorial-portero';

export type TalkKind = 'hablar-dt' | 'vestuario' | 'prensa' | 'familia' | /** Solo de juvenil: la gente del barrio. */ 'plaza';
export type TalkTone = 'humilde' | 'ambicioso' | 'tactico' | 'broma' | 'excusa';
/** Carácter de quien te escucha: decide qué respuesta le gusta. */
export type Temper = 'exigente' | 'cercano' | 'estratega' | 'orgulloso';
export interface Talk {
  id: string; kind: TalkKind; text: string;
  who?: string;
  when?: 'victoria' | 'derrota' | 'gol' | 'poco' | 'portero' | 'encajado' | 'cero' | 'defensa';
  /** Solo tras un partido así; `mio`: el gol que decidió es tuyo; `atras`: defiendes o paras. */
  after?: MatchStory | 'mio' | `atras-${'cero' | 'gana' | 'tarde' | 'pierde'}`;
  options: { tone: TalkTone; label: string; effects?: DramaEffects; reply?: string }[];
}
