import type { Gesture, KitColors, Look } from './match.ts';

/** Decorados de las escenas. */
export type SetId = 'mesa' | 'sorteo' | 'fuera' | 'pasillo' | 'despacho' | 'prensa' | 'vestuario' | 'campo' | 'estadio' | 'casa' | 'calle' | 'barrio' | 'clinica' | 'bus' | 'aeropuerto' | 'cena';
/** Dónde se pone la cámara: todo el sitio, los que hablan, o la cara de quien habla. */
export type ShotId = 'general' | 'medio' | 'cerca';
export type Wear = 'traje' | 'chandal' | 'calle' | 'corto' | 'bata';
export interface Actor { id: string; look: Look; wear: Wear; color?: string; jersey?: number; keeper?: boolean }
/** Alguien en escena. El orden de la lista decide el sitio que ocupa en cada decorado. */
export interface Role {
  actor: Actor; pose?: Gesture;
  /** Entra andando. */
  enter?: true;
  /** Lleva algo en la mano. */
  holds?: 'trofeo' | 'camiseta' | 'caja' | 'maleta' | 'bufanda';
}
export interface SceneReply { id: string; label: string; hint?: string }
export interface Tag { text: string; good: boolean }
/** Marcador que corre solo: lo que pasó en un partido simulado. */
export interface Ticker { home: string; away: string; end: number; goals: { minute: number; side: 0 | 1; who: string; mine: boolean }[]; other: { minute: number; text: string }[] }
export interface DealRow { id: string; name: string; /** Cifra que sube y baja. */ value?: string; asked?: string; options?: { id: string; label: string; on: boolean }[] }
export interface DealBoard { title: string; rows: DealRow[]; cash: string; /** 0 a 100. */ patience: number; temper: string; warn?: string }
export interface DrawBoard { title: string; groups: { name: string; teams: { name: string; mine: boolean }[] }[] }
export interface SceneBeat {
  set: SetId; shot: ShotId;
  /** Quién habla, como se lee, y su muñeco. Sin `speaker` es la voz que cuenta la historia. */
  who: string; speaker?: string; text: string;
  /** Lo que conviene saber de quien habla. */
  note?: string;
  cast: Role[];
  kit: KitColors; crest: string;
  /** Rótulo grande. */
  title?: string;
  night?: boolean; rain?: boolean; confetti?: boolean;
  sound?: 'aplauso' | 'ovacion' | 'puerta' | 'telefono' | 'silbato' | 'pitos' | 'flash';
  tags?: Tag[];
  replies?: SceneReply[];
  ticker?: Ticker;
  /** Papel de una negociación, con sus casillas. */
  deal?: DealBoard;
  /** Bolas de un sorteo: van saliendo una a una. */
  draw?: DrawBoard;
  /** Resultados que pasan uno tras otro. */
  results?: { home: string; away: string; score: string; mark: 'V' | 'E' | 'D' }[];
}
/** Cuántas escenas quieres ver. */
export type SceneLevel = 'todas' | 'clave' | 'no';

/** Una línea de guion. Lo que no se dice se queda como estaba: el sitio, quién está y el tiempo que hace. */
export interface Cue {
  at?: SetId;
  /** Quiénes están, por orden de sitio. */
  with?: readonly string[];
  /** Quién habla; sin nadie, lo cuenta el narrador. */
  by?: string;
  say: string;
  shot?: ShotId; title?: string; note?: string;
  night?: boolean; rain?: boolean; confetti?: boolean;
  sound?: SceneBeat['sound'];
  pose?: Readonly<Record<string, Gesture>>;
  holds?: Readonly<Record<string, NonNullable<Role['holds']>>>;
  enter?: readonly string[];
  ask?: readonly SceneReply[];
  /** Todavía en el club que dejas: con sus colores. */
  before?: true;
}
export type Script = readonly Cue[];
/** Una estampa del día a día: la última línea pregunta, y cada respuesta tiene su final y sus efectos. */
export interface Daily<E> { id: string; when?: 'bien' | 'mal'; role?: 'POR' | 'DEF' | 'ATA'; cues: Script; ends: readonly string[]; fx: readonly E[] }
/** Planes de un entrenador con toda la plantilla. */
export type GroupPlanId = 'asado' | 'video' | 'libre' | 'montana' | 'reto' | 'hinchada' | 'verdades' | 'cantera';
