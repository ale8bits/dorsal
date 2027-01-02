import type { ClubId, GameDate, PlayerId } from './common.ts';

export type EventId = 'fiesta' | 'pelea' | 'patrocinio' | 'aumento' | 'nostalgia' | 'puertas' | 'virus' | 'filtracion' | 'familia' | 'enchufe' | 'cesped' | 'hospital' | 'redes' | 'leyenda' | 'concentracion' | 'cena' | 'ultras' | 'pique' | 'arbitro' | 'abonos' | 'riesgo' | 'estadio' | 'veterano' | 'agente' | 'documental' | 'capitan';
/** Cartas que solo se leen. */
export type LetterId = 'bienvenida' | 'balance' | 'contratos' | 'cantera' | 'mercado' | 'campeon';
/** Un mensaje del buzón. Con `left`, espera respuesta. */
export interface Mail { key: string; id: EventId | LetterId; date: GameDate; vars: Record<string, string>; who: PlayerId[]; left?: number; choice?: number; /** Salió bien, mal, o sin más. */ luck?: 'bien' | 'mal'; read: boolean }

export type QuestionId = 'derbi' | 'favorito' | 'pequeno' | 'racha' | 'crisis' | 'ultimatum' | 'suplente' | 'fichaje' | 'bajas' | 'lider' | 'europa' | 'rutina' | 'goleada' | 'paliza' | 'victoria' | 'derrota' | 'empate' | 'figura';
export type Tone = 'calma' | 'ambicion' | 'pulla';
/** Cómo fue un partido: el resultado, y cómo y cuándo llegaron los goles. */
export type MatchStory = 'ultimo' | 'remontada' | 'goleada' | 'minima' | 'susto' | 'locura' | 'solida' | 'gana' | 'penales-gana' | 'ceros' | 'rescate' | 'robado' | 'escapa' | 'rescata' | 'empate-loco' | 'cae-final' | 'remontado' | 'paliza' | 'minima-cae' | 'casi-cae' | 'seca' | 'cae' | 'penales-cae';
export interface Press { id: QuestionId; /** Tras un partido: qué partido fue. Manda sobre `id`. */ story?: MatchStory; when: 'previa' | 'despues'; vars: Record<string, string>; who?: PlayerId; /** Con qué palabras se pregunta. */ n?: number }
/** Lo que dijiste antes de un partido y se mide después. */
export interface Vow { tone: Tone; rival: ClubId }

export type PostId = 'triunfo' | 'triunfazo' | 'empate' | 'derrota' | 'desastre' | 'goleador' | 'figura' | 'flojo' | 'dt-dentro' | 'dt-fuera' | 'fichaje' | 'venta' | 'cantera' | 'palabra-ok' | 'palabra-mal' | 'rueda' | 'gesto' | 'polemica' | 'titulo';
export interface Post { id: PostId; /** Qué frase de las que hay. */ n: number; /** Quién la escribe, de una lista de cuentas. */ by: number; likes: number; date: GameDate; vars: Record<string, string> }
export type ScoopId = 'lider' | 'goleada' | 'sorpresa' | 'racha' | 'fichaje' | 'banquillo' | 'campeon';
export interface Scoop { id: ScoopId; date: GameDate; clubId?: ClubId; vars: Record<string, string> }
export interface PressState { inbox: Mail[]; press: Press | null; vow: Vow | null; feed: Post[]; world: Scoop[]; /** Imprevistos que ya salieron, y en qué fecha. */ seen: Partial<Record<EventId, number>>; leaders: Record<string, ClubId>; /** Cuántas veces salió cada tema. */ asked?: Partial<Record<QuestionId | `tras-${MatchStory}`, number>> }
