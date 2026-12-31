import type { AttributeKey, DramaEffects, Focus, Mentality, MissionId, PlayStyle, PlotId, PrepId, RoleId, Surface, TwistId } from '../types/index.ts';

export interface Prep { skills?: Partial<Record<AttributeKey, number>>; all?: number; energy?: number; trust?: number; coach?: number; crowd?: number; perk?: 'lanzador'; mates?: number }
/** Qué cambia en tu partido lo que hiciste en la semana. Los entrenamientos dependen del puesto: `ROLES`. Si es justo lo que pedía el rival, vale `fit` veces más. */
export const PREP: Record<Exclude<PrepId, Focus>, Prep> = {
  descansar: { skills: { stamina: 14 }, energy: 5 },
  vestuario: { trust: 18, mates: 1 },
  'hablar-dt': { coach: 25, trust: 8 },
  familia: { all: 2 },
  plaza: { crowd: 2 },
  prensa: { crowd: 2 },
};

export interface PlotMods {
  /** Puntos de más (o de menos) a todo el rival, a su portero, a su figura y a los tuyos. */
  rivals?: number; keeper?: number; star?: number; mates?: number;
  /** Uno te sigue por todo el campo. */
  marker?: true;
  /** Un defensa suyo está verde: puntos que se le quitan. */
  rookie?: number;
  mentality?: Mentality; style?: PlayStyle; own?: Mentality;
  surface?: Surface; strict?: true; spicy?: true;
  trust?: number; energy?: number;
}
interface Spec { mods: PlotMods; mission: MissionId; fits: PrepId[]; win: DramaEffects; lose: DramaEffects; /** Con cuánta fuerza pide sitio cuando toca. */ weight: number; /** También en la calle. */ street?: true; /** Solo para estos puestos, o para todos menos estos. */ only?: RoleId[]; not?: RoleId[] }
export const PLOTS: Record<PlotId, Spec> = {
  revancha: { mods: { spicy: true }, mission: 'ganar', fits: ['vestuario', 'tactica', 'familia'], win: { dressingRoom: 4, fans: 4, morale: 6 }, lose: { fans: -4, morale: -5 }, weight: 6, street: true },
  'te-esperan': { mods: { spicy: true, marker: true, rivals: 1 }, mission: 'participar', fits: ['fisico', 'tecnica', 'hablar-dt'], win: { reputation: 1, fans: 4 }, lose: { morale: -4 }, weight: 4, street: true, not: ['POR', 'DFC'] },
  ex: { mods: { spicy: true, rivals: 1 }, mission: 'participar', fits: ['familia', 'tecnica', 'prensa'], win: { fans: 6, press: 5, morale: 5 }, lose: { press: -4, morale: -5 }, weight: 9 },
  cima: { mods: { rivals: 1 }, mission: 'ganar', fits: ['tactica', 'vestuario', 'descansar'], win: { board: 5, fans: 5, reputation: 1 }, lose: { board: -4, fans: -3 }, weight: 7 },
  hundidos: { mods: { mentality: 'bus', keeper: 5 }, mission: 'ganar', fits: ['balon-parado', 'tactica', 'vestuario'], win: { coach: 3, dressingRoom: 2 }, lose: { fans: -6, coach: -4 }, weight: 4 },
  'al-filo': { mods: { mates: -1 }, mission: 'no-perder', fits: ['vestuario', 'fisico', 'prensa'], win: { fans: 5, dressingRoom: 5 }, lose: { board: -5, fans: -4 }, weight: 6 },
  examen: { mods: {}, mission: 'nota', fits: ['hablar-dt', 'tactica', 'descansar'], win: { coach: 9 }, lose: { coach: -6 }, weight: 8 },
  'sin-balon': { mods: { trust: -22 }, mission: 'asistencia', fits: ['vestuario', 'tactica', 'familia'], win: { dressingRoom: 10 }, lose: { dressingRoom: -4 }, weight: 8, street: true, not: ['POR'] },
  pitos: { mods: { mates: -2 }, mission: 'participar', fits: ['prensa', 'tecnica', 'familia'], win: { fans: 11 }, lose: { fans: -5, morale: -3 }, weight: 8 },
  derbi: { mods: { spicy: true, rivals: 1 }, mission: 'ganar', fits: ['prensa', 'fisico', 'vestuario'], win: { fans: 9, dressingRoom: 4, morale: 6 }, lose: { fans: -8, morale: -6 }, weight: 40, street: true },
  duelo: { mods: { star: 6, spicy: true }, mission: 'superar', fits: ['tecnica', 'familia', 'fisico'], win: { reputation: 2, press: 5 }, lose: { press: -4, morale: -4 }, weight: 30, street: true },
  gigante: { mods: { mentality: 'ofensiva', mates: 2 }, mission: 'no-perder', fits: ['descansar', 'fisico', 'balon-parado'], win: { reputation: 2, fans: 6, morale: 6 }, lose: { morale: -2 }, weight: 6, street: true },
  favorito: { mods: { mentality: 'defensiva', rivals: 2 }, mission: 'ganar', fits: ['balon-parado', 'tecnica', 'hablar-dt'], win: { coach: 3 }, lose: { press: -5, fans: -5 }, weight: 4 },
  ojeador: { mods: {}, mission: 'nota', fits: ['tecnica', 'descansar', 'prensa'], win: { reputation: 3, press: 3 }, lose: { morale: -3 }, weight: 3, street: true },
  sombra: { mods: { marker: true }, mission: 'repertorio', fits: ['fisico', 'vestuario', 'tactica'], win: { coach: 4, reputation: 1 }, lose: { coach: -2 }, weight: 3, street: true, not: ['POR', 'DFC'] },
  muralla: { mods: { keeper: 11 }, mission: 'participar', fits: ['tecnica', 'balon-parado', 'tactica'], win: { fans: 4, morale: 4 }, lose: { morale: -3 }, weight: 3, street: true, not: ['POR', 'DFC', 'LAT', 'MCD'] },
  goleador: { mods: { star: 10 }, mission: 'secar', fits: ['fisico', 'hablar-dt', 'vestuario'], win: { coach: 5, dressingRoom: 3 }, lose: { coach: -3 }, weight: 3, street: true },
  cerrojo: { mods: { mentality: 'bus', style: 'cierre' }, mission: 'ganar', fits: ['balon-parado', 'tactica', 'tecnica'], win: { coach: 4 }, lose: { fans: -3 }, weight: 3, not: ['POR'] },
  asfixia: { mods: { mentality: 'ultraofensiva', style: 'presion' }, mission: 'asistencia', fits: ['tactica', 'descansar', 'fisico'], win: { dressingRoom: 5 }, lose: { morale: -2 }, weight: 3 },
  barro: { mods: { surface: 'barro' }, mission: 'ganar', fits: ['fisico', 'descansar', 'balon-parado'], win: { fans: 3, dressingRoom: 3 }, lose: { morale: -3 }, weight: 3 },
  silbato: { mods: { strict: true, spicy: true }, mission: 'limpio', fits: ['familia', 'hablar-dt', 'balon-parado'], win: { coach: 5, board: 2 }, lose: { coach: -4 }, weight: 2 },
  promesa: { mods: {}, mission: 'participar', fits: ['familia', 'tecnica', 'descansar'], win: { innerCircle: 10, morale: 8, fans: 2 }, lose: { innerCircle: -3, morale: -4 }, weight: 3, street: true },
  abierto: { mods: { mentality: 'ultraofensiva', own: 'ofensiva' }, mission: 'doble', fits: ['tecnica', 'fisico', 'descansar'], win: { reputation: 2, fans: 5 }, lose: { morale: -2 }, weight: 3 },
  desgaste: { mods: { energy: -12 }, mission: 'nota', fits: ['descansar', 'familia', 'hablar-dt'], win: { coach: 5, form: 0.1 }, lose: { morale: -3 }, weight: 2 },
  // Las de cada puesto.
  bombardeo: { mods: { mentality: 'ultraofensiva', rivals: 2, mates: -1 }, mission: 'paradas', fits: ['fisico', 'tecnica', 'descansar'], win: { fans: 6, reputation: 1, coach: 3 }, lose: { morale: -3 }, weight: 6, street: true, only: ['POR', 'DFC'] },
  'por-alto': { mods: { style: 'directo', mentality: 'ofensiva' }, mission: 'candado', fits: ['balon-parado', 'fisico', 'vestuario'], win: { coach: 5, dressingRoom: 3 }, lose: { coach: -3 }, weight: 5, only: ['POR', 'DFC'] },
  'zaga-nueva': { mods: { mates: -3, trust: 8 }, mission: 'candado', fits: ['vestuario', 'tecnica', 'tactica'], win: { dressingRoom: 9, coach: 3 }, lose: { dressingRoom: -3 }, weight: 5, only: ['POR', 'DFC'] },
  'racha-cero': { mods: { rivals: 1 }, mission: 'muro', fits: ['fisico', 'hablar-dt', 'descansar'], win: { fans: 6, reputation: 2, morale: 5 }, lose: { morale: -2 }, weight: 9, street: true, only: ['POR', 'DFC', 'LAT'] },
  error: { mods: {}, mission: 'nota', fits: ['familia', 'tecnica', 'hablar-dt'], win: { morale: 9, press: 5, coach: 4 }, lose: { morale: -5, press: -4 }, weight: 9, street: true, only: ['POR', 'DFC'] },
  marcaje: { mods: { star: 8 }, mission: 'secar', fits: ['tecnica', 'fisico', 'hablar-dt'], win: { coach: 7, reputation: 1 }, lose: { coach: -3 }, weight: 6, street: true, only: ['DFC', 'LAT', 'MCD'] },
  pulso: { mods: { rivals: 1, style: 'posesion' }, mission: 'robos', fits: ['tecnica', 'fisico', 'descansar'], win: { coach: 6, fans: 3 }, lose: { coach: -2 }, weight: 6, only: ['MCD', 'MC', 'LAT'] },
  batuta: { mods: { trust: 15 }, mission: 'crear', fits: ['tactica', 'tecnica', 'vestuario'], win: { dressingRoom: 6, press: 3 }, lose: { press: -2 }, weight: 6, street: true, only: ['MC', 'MCO'] },
  novato: { mods: { rookie: 14 }, mission: 'desborde', fits: ['tecnica', 'fisico', 'prensa'], win: { fans: 6, reputation: 1 }, lose: { fans: -2 }, weight: 6, street: true, only: ['EXT', 'LAT', 'MCO'] },
  sequia: { mods: { mates: 1, trust: 5 }, mission: 'gol', fits: ['tecnica', 'tactica', 'familia'], win: { morale: 12, press: 5, fans: 4 }, lose: { morale: -4, press: -3 }, weight: 9, street: true, only: ['DC', 'EXT', 'MCO'] },
  'racha-gol': { mods: { spicy: true }, mission: 'gol', fits: ['tactica', 'balon-parado', 'descansar'], win: { fans: 6, reputation: 2 }, lose: { morale: -2 }, weight: 8, street: true, only: ['DC', 'EXT', 'MCO'] },
};
/** Lo que te mueve la moral, en puntos de todo: por debajo y por encima de estas marcas. */
export const MOOD = { low: 40, high: 75, down: -3, up: 2 } as const;
export const PLOT = { fit: 2, gap: 5, memory: 6, missionRating: 7.2, /** Partidos seguidos sin encajar, sin marcar o marcando, y goles encajados el otro día, para que se hable de ello. */ streak: 2, drought: 3, beaten: 3, plays: 4, /** Lo que suma cada preparación si el partido se simula, y si además encaja. */ sim: [0.12, 0.3], twistChance: 0.7, twist: [54, 70] } as const;
export const TWISTS: Record<TwistId, { mentality?: Mentality; keeper?: number; mates?: number; trust?: number; pace?: number; star?: number }> = {
  asedio: { mentality: 'ultraofensiva' }, encierro: { mentality: 'bus' }, 'portero-tocado': { keeper: -14 }, arenga: { mates: 4, trust: 15 }, 'sin-piernas': { pace: -9 }, despierta: { star: 9 },
};
/** Encadenar jugadas distintas: segundos que dura, lo que le cuesta al portero y la puntería según cuántas llevas. `read`: lo que pierde repetir siempre lo mismo. */
export const FLOW = { seconds: 7, keeper: [0, 0.07, 0.13, 0.19], aim: [1, 0.88, 0.78, 0.7], rating: 0.06, read: { shot: 0.05, most: 3, far: 15, dribble: 0.09 }, back: { seconds: 2.8, run: 2.6, risk: 0.62 }, cross: 0.24 } as const;
