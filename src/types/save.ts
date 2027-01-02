import type { OriginId } from './origin.ts';
import type { BargainTable } from './bargain.ts';
import type { Journey } from './journey.ts';
import type { ClubId, Euros, GameDate, RngStream } from './common.ts';
import type { Club } from './club.ts';
import type { Contract, TransferOffer } from './contract.ts';
import type { AttributeKey, Player, StatLine } from './player.ts';
import type { Honour, RetirementSummary } from './retirement.ts';
import type { Skills } from './skills.ts';
import type { Social } from './social.ts';
import type { Legacy, Lineage } from './legacy.ts';
import type { Protege } from './protege.ts';
import type { ParkState } from './park.ts';
import type { Plot, PlotResult } from './plot.ts';
import type { Memory } from './memory.ts';
import type { Life } from './life.ts';
import type { Deeds } from './role.ts';
import type { GoalId, PressItem, Story } from './story.ts';
import type { ManagerState } from './manager.ts';

export interface SeasonRecord {
  year: number;
  clubId: ClubId;
  loan: boolean;
  from: GameDate;
  to: GameDate;
  stats: StatLine;
  ovrAtEnd: number;
}

export interface PendingDecision {
  /** Textos y efectos viven en /data; aquí solo el id. */
  eventId: string;
  /** Nombre del compañero o rival implicado. */
  who: string;
  /** Otros huecos del texto: club, tiempo, promesa. */
  vars?: Record<string, string>;
}

export interface DramaEffects {
  coach?: number; dressingRoom?: number; fans?: number; press?: number; board?: number; innerCircle?: number;
  morale?: number; energy?: number; charisma?: number; reputation?: number; form?: number;
  /** Semanas de sueldo (negativo = pagas). */
  money?: number;
  /** Puntos de atributo que ganas para siempre. */
  learn?: Partial<Record<AttributeKey, number>>;
  sponsor?: 1;
  training?: 1;
  /** Tu amigo ficha por tu club. */
  recruit?: 1;
  /** Consejo a tu juvenil: lo que aprende y lo que confía en ti. */
  mentor?: { grow: number; bond: number };
}
export interface DramaEvent {
  id: string; title: string; text: string;
  /** Condición para que pueda salir. */
  when?: 'coach-low' | 'form-low' | 'form-high' | 'lineage';
  options: { label: string; effects: DramaEffects; result: string }[];
}

export type SlotKind = 'L' | 'C' | 'E' | 'I' | 'N' | 'Q' | 'W';
/** Tu sitio en la selección. */
export interface National { standing: number; called: boolean; caps: number; goals: number }
export interface Slot { kind: SlotKind; round: number }

export interface Fixture {
  competitionId: string;
  round: number;
  home: ClubId;
  away: ClubId;
  score: [number, number] | null;
  /** Ganador por penaltis en eliminatorias empatadas. */
  penalties: ClubId | null;
  /** Fase de grupos: puede acabar en empate. */
  group?: string;
}

export interface SeasonState {
  year: number;
  slots: Slot[];
  /** Índice de la próxima fecha en `slots`. */
  cursor: number;
  fixtures: Fixture[];
  actionsLeft: number;
  renegotiated: boolean;
  /** Fechas en las que tu equipo jugó, para repartir minutos. */
  teamMatches: number;
  /** Los que esperan rival en octavos mientras se juega el play-off. */
  seeds?: Record<string, string[]>;
}

/** Una línea de la ficha del partido. `other`: quien asistió o quien se fue en el cambio. */
export interface SheetEvent { minute: number; side: 'local' | 'visitante'; type: 'gol' | 'amarilla' | 'roja' | 'cambio'; who: string; other?: string; me?: true }
export interface MatchReport {
  /** Goles, tarjetas y cambios. */
  sheet?: SheetEvent[];
  competitionId: string;
  home: ClubId; away: ClubId; score: [number, number]; penalties: ClubId | null;
  minutes: number; goals: number; assists: number; rating: number | null;
  yellow: boolean; red: boolean;
  /** Estuviste en una riña. */
  brawl?: true;
  ovrBefore: number; ovrAfter: number; income: Euros;
  notes: string[];
  /** Lo tuyo: paradas, robos, pases que hacen daño y regates. */
  deeds?: Deeds;
  goal?: { id: GoalId; level: number; done: boolean };
  plot?: PlotResult;
  press?: PressItem;
}

export interface SeasonReview {
  year: number; age: number; clubId: ClubId; position: number; competitionId: string;
  stats: StatLine; ovrBefore: number; ovrAfter: number; honours: Honour[]; notes: string[];
}

/** En qué pantalla está la carrera; `app` solo permite las órdenes de esa fase. */
export type CareerPhase = 'semana' | 'informe' | 'decision' | 'mercado' | 'fin-temporada' | 'retirado' | /** El último partido, antes de retirarte. */ 'despedida';

/** Raíz de la partida: JSON puro (sin funciones, Date, Map ni undefined). */
export interface CareerState {
  schemaVersion: 6;
  seed: number;
  rngSteps: Record<RngStream, number>;
  date: GameDate;
  phase: CareerPhase;
  player: Player;
  contract: Contract;
  clubs: Club[];
  season: SeasonState;
  /** Clubes clasificados para la próxima Copa de Europa. */
  european: ClubId[];
  /** Europa League y Conference League; falta en partidas antiguas hasta su siguiente curso. */
  europeMinor?: { uel: ClubId[]; uecl: ClubId[] };
  /** Los 16 de la próxima Copa Libertadores; vacío si no hay liga sudamericana en la partida. */
  libertadores?: ClubId[];
  offers: TransferOffer[];
  /** Hay que elegir club: contrato terminado. */
  mustSign: boolean;
  pendingDecision: PendingDecision | null;
  lastReport: MatchReport | null;
  /** Los partidos de la última simulación seguida, hasta que los ves. */
  run?: MatchReport[];
  /** Partidos que faltan de «Simular 5» si el mercado lo cortó: siguen al salir de él. */
  toPlay?: number;
  lastReview: SeasonReview | null;
  dramaCooldown: number;
  history: SeasonRecord[];
  honours: Honour[];
  highestClausePaid: Euros;
  careerEarnings: Euros;
  retirement: RetirementSummary | null;
  log: string[];
  /** true tras migrar de v5: falta generar el mundo desde el catálogo. */
  needsHydration: boolean;
  /** Jugadores añadidos al juego después que esta partida ya tuvo en cuenta: no vuelven si se retiran o se van. */
  met?: string[];
  /** Falta en guardados anteriores: `storyOf` la crea. */
  story?: Story;
  journey?: Journey;
  /** De qué va el próximo partido y lo que llevas preparado. */
  plot?: Plot;
  /** Frases del descanso que ya te han salido: las demás son nuevas. */
  heard?: string[];
  /** Lo último que te preguntaron y los últimos sucesos, para no repetir. */
  asked?: string[];
  /** Cuándo viste la última historia con decisiones. */
  tale?: number;
  /** Cuándo viste cada estampa, para no repetirla pronto. */
  told?: Record<string, number>;
  /** Mesa de negociación abierta. */
  table?: BargainTable;
  life?: Life;
  /** Ajuste automático de dificultad, en puntos de atributo del rival. */
  tune?: number;
  social?: Social;
  national?: National;
  skills?: Skills;
  memory?: Memory;
  protege?: Protege;
  park?: ParkState;
  legacy?: Legacy;
  lineage?: Lineage;
  /** Con qué historia empezaste; falta en partidas antiguas. */
  origin?: OriginId;
  /** Carrera de mánager: entonces `player` solo pone tu nombre y tu cara. */
  manager?: ManagerState;
}

export type LoadResult =
  | { ok: true; state: CareerState; migratedFrom: number | null; warnings: string[] }
  | { ok: false; reason: 'json-invalido' | 'formato-desconocido' | 'version-futura' | 'datos-corruptos'; detail: string };
