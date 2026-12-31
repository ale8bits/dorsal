import type { Deeds } from './role.ts';
/** Lo que haces en la semana y te llevas al campo. */
export type PrepId = 'fisico' | 'tecnica' | 'tactica' | 'balon-parado' | 'descansar' | 'vestuario' | 'hablar-dt' | 'familia' | 'plaza' | 'prensa';
/** De qué va el próximo partido. */
export type PlotId = 'revancha' | 'te-esperan' | 'ex' | 'cima' | 'hundidos' | 'al-filo' | 'examen' | 'sin-balon' | 'pitos' | 'derbi' | 'duelo' | 'gigante' | 'favorito'
  | 'ojeador' | 'sombra' | 'muralla' | 'goleador' | 'cerrojo' | 'asfixia' | 'barro' | 'silbato' | 'promesa' | 'abierto' | 'desgaste'
  | /** Solo de algunos puestos. */ 'bombardeo' | 'por-alto' | 'zaga-nueva' | 'racha-cero' | 'error' | 'marcaje' | 'pulso' | 'batuta' | 'novato' | 'sequia' | 'racha-gol';
/** Lo que te juegas. */
export type MissionId = 'ganar' | 'no-perder' | 'gol' | 'asistencia' | 'participar' | 'doble' | 'nota' | 'secar' | 'superar' | 'limpio' | 'candado' | 'repertorio' | 'paradas' | 'muro' | 'robos' | 'crear' | 'desborde';
/** Lo que cambia a mitad de partido, según cómo vaya. */
export type TwistId = 'asedio' | 'encierro' | 'portero-tocado' | 'arenga' | 'sin-piernas' | 'despierta';

export interface Plot {
  key: string; id: PlotId; mission: MissionId;
  /** De quién se habla: su figura, su portero o quien te marca. */
  who: { id: string; name: string } | null;
  /** Lo que hoy vale doble: siempre más de lo que te da tiempo a hacer. */
  fits: PrepId[];
  prep: PrepId[];
  /** Los últimos, para no repetir. */
  past: PlotId[];
}
/** Lo mismo, ya en el campo. */
export interface PlotLive { id: PlotId; marker?: string; star?: string; twistAt: number | null; twist?: { id: TwistId; minute: number; who: string } }
/** Cómo acabó. */
export interface PlotResult { id: PlotId; mission: MissionId; who: string | null; done: boolean; fits: PrepId[]; prep: PrepId[] }

/** Jugadas que abren al rival: encadenar varias distintas hace mejor el remate. */
export type PlayKind = 'regate' | 'pared' | 'robo' | 'hueco' | 'centro' | 'desmarque';
export interface Flow {
  /** Jugadas distintas encadenadas y segundos que les quedan. */
  chain: PlayKind[]; left: number;
  /** Las de todo el partido. */
  total: number; last: PlayKind | null;
  /** Lo que llevas hecho de lo tuyo. */
  deeds: Deeds;
  /** Tiros y regates seguidos sin nada más: el rival te los aprende. */
  cold: number; dribbles: number;
  /** Último pase de los tuyos. */
  sent: { kind: string; from: string; wall: boolean } | null;
  /** A quién se la acabas de dejar, por si arrancas para la pared. */
  back: { id: string; left: number } | null;
}
