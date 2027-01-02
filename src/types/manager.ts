import type { SpeechId } from './match.ts';
import type { GroupPlanId } from './scene.ts';
import type { ClubId, Euros, Formation, GameDate, Mentality, Percent, PlayerId } from './common.ts';
import type { PlayStyle } from './match.ts';
import type { Plan, Shape, StaffMember } from './team.ts';
import type { PressState } from './press.ts';
import type { Academy, TradeState } from './trade.ts';

/** Cómo quiere jugar un DT: Gegenpressing, Tiki-Taka, Contraataque, Autobús o Juego por Bandas. */
export type DtStyle = 'gegen' | 'tiki' | 'contra' | 'autobus' | 'bandas';
export interface DtStyleRule { play: PlayStyle; formation: Formation; mentality: Mentality }
export type FameId = 'novato' | 'exjugador' | 'reconocido' | 'elite';

/** Un entrenador del mundo. Sin club está libre y puede firmar por cualquiera. */
export interface Coach {
  id: string; name: string; nation: string; style: DtStyle;
  /** Prestigio, 0–100: el mismo baremo que la reputación de un club. */
  fame: Percent;
  clubId: ClubId | null;
  /** Lo seguro que está en el puesto. */
  security: Percent;
  /** Fecha (contador de la partida) en la que llegó. */
  since: number;
  /** Se hizo cargo tras un despido, a la espera de que el club decida. */
  interim?: true;
}
/** Banquillo vacante. `left`: fechas hasta que el club decide. */
export interface Opening { clubId: ClubId; left: number }
export interface JobOffer { clubId: ClubId; left: number }

export type GoalKind = 'deportivo' | 'financiero' | 'cantera' | 'aficion';
export type GoalPriority = 'critica' | 'alta' | 'media' | 'baja';
export type DtGoalId = 'liga' | 'copa' | 'europa' | 'saldo' | 'masa' | 'jovenes' | 'racha-casa' | 'grada' | 'ventas' | 'estrella' | 'subir' | 'clasificar' | 'torneo' | 'grupo';
export interface DtGoal {
  id: DtGoalId; kind: GoalKind; priority: GoalPriority;
  target: number; now: number;
  /** En objetivos de dinero, el número del que se partía. */
  from?: number;
  state: 'abierto' | 'cumplido' | 'fallido';
}

export type FlowId = 'taquilla' | 'patrocinio' | 'television' | 'premios' | 'sueldos' | 'cuerpo-tecnico' | 'instalaciones' | 'ventas' | 'cantera' | 'imprevistos' | 'fichajes';
export type Flows = Partial<Record<FlowId, Euros>>;
export interface Money {
  /** Saldo del club: con él se pagan los sueldos y los gastos. */
  balance: Euros;
  /** Lo que la directiva te deja gastar en traspasos. */
  transfers: Euros;
  /** Sueldo semanal nuevo que puedes comprometer por encima de lo que ya pagas. */
  room: Euros;
  /** Tamaño económico del club, en euros por semana. Fija ingresos y gastos corrientes. */
  scale: Euros;
  season: Flows;
  /** Últimas fechas, de la más reciente a la más antigua. */
  sheets: { date: GameDate; flows: Flows; total: Euros }[];
}
/** Contrato de un jugador de tu plantilla: sueldo semanal y verano en el que acaba. */
export interface Deal { wage: Euros; until: number; /** Cedido por otro club; `option`: lo que cuesta quedárselo. */ loan?: { from: ClubId; option: Euros }; /** Parte de una venta futura prometida a su club anterior, en %. */ resale?: { to: ClubId; pct: number } }

export type NoteId =
  | 'fichado' | 'despedido' | 'dimites' | 'ultimatum' | 'ultimatum-ok' | 'dt-fuera' | 'dt-nuevo' | 'dt-robado' | 'dt-interino' | 'dt-se-va'
  | 'oferta' | 'solicitud' | 'solicitud-no' | 'caja-roja' | 'meta-ok' | 'baja' | 'renovado' | 'se-van' | 'titulo'
  | 'ayudante' | 'lesion' | 'alta' | 'sancion' | 'molesto' | 'promesa-rota' | 'charla' | 'charla-mal' | 'crece'
  | 'llega' | 'llega-cedido' | 'se-queda' | 'vendido' | 'sale-cedido' | 'interes' | 'comprador-fuera' | 'trato-roto' | 'trato-no' | 'mercado-abre' | 'mercado-cierra'
  | 'hornada' | 'sube' | 'obras' | 'informe' | 'informe-vacio' | 'vuelven' | 'firmado' | 'firmado-luego' | 'sale-luego' | 'llegan' | 'sale-verano' | 'reventa' | 'opcion-si' | 'europa' | 'pasa' | 'vestuario';
/** Noticia: el texto vive en /data; aquí van los nombres y números. */
export interface DtNote { id: NoteId; date: GameDate; vars: Record<string, string> }

/** Por qué cambiaron tus dos medidores: lo que se enseña tras el partido. */
export interface DtSwing { board: number; fans: number; money: Euros }
export interface Stint {
  clubId: ClubId; from: GameDate; to: GameDate | null;
  played: number; won: number; drawn: number; lost: number; titles: number;
  /** Nivel que el club cree tener: el que encontraste, que se ajusta poco a poco. */
  level?: number;
  why?: 'despedido' | 'dimision' | 'otro-club';
}
export interface DtReview {
  year: number; clubId: ClubId; competitionId: string; position: number;
  goals: DtGoal[]; board: Percent; fans: Percent; fame: [number, number];
  prize: Euros; flows: Flows; notes: string[]; leavers: string[];
  /** Lo que recibes para el curso que empieza. */
  grant: { transfers: Euros; room: Euros };
}

/** Todo lo que una carrera de mánager añade a la partida. El mundo (clubes, calendario, resultados) es el mismo de siempre. */
export interface ManagerState {
  name: string; nation: string; style: DtStyle; start: FameId;
  fame: Percent;
  /** `null`: sin equipo. */
  clubId: ClubId | null;
  phase: 'despacho' | 'informe' | 'cierre' | 'despido';
  /** Simulando varios seguidos: nadie te interrumpe ni se te acaba ningún plazo. */
  rush?: true;
  /** Fechas transcurridas en toda la partida. */
  clock: number;
  board: Percent; fans: Percent;
  /** Partidos que quedan para sumar los puntos que faltan. */
  ultimatum: { left: number; need: number; got: number } | null;
  goals: DtGoal[];
  money: Money;
  deals: Record<PlayerId, Deal>;
  /** Titulares que pones tú pase lo que pase. */
  picks: PlayerId[];
  /** Tu pizarra, cómo está cada jugador, tus ayudantes y los que puedes contratar. */
  plan: Plan;
  shape: Record<PlayerId, Shape>;
  staff: StaffMember[];
  hire: StaffMember[];
  /** Lo que dijiste en los últimos descansos: repetirse cansa. */
  spoke?: SpeechId[];
  /** Charlas a solas de esta semana. */
  talks: number;
  /** Último plan con el grupo y cuándo hicisteis cada uno. */
  group?: { at: number; seen: Partial<Record<GroupPlanId, number>> };
  trade: TradeState;
  academy: Academy;
  press: PressState;
  /** Resultados seguidos: 1 gana, 0 empata, −1 pierde; el más reciente, primero. */
  form: number[];
  /** Victorias seguidas en casa. */
  homeRun: number;
  coaches: Coach[];
  openings: Opening[];
  offers: JobOffer[];
  applied: ClubId[];
  notes: DtNote[];
  stints: Stint[];
  swing: DtSwing | null;
  review: DtReview | null;
}
