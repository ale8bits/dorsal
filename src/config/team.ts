import type { ChatTone, Dial, DialId, KnockId, PlayStyle, StaffRole, Tweak, WorkId } from '../types/index.ts';

/** Números del día a día de un equipo dirigido: táctica, estado de los jugadores y ayudantes. Son propios del juego. */
export const TEAM = {
  /** Lo que cambia cada mando en el campo, de poco a mucho. */
  dials: {
    press: [{ pressers: -1 }, {}, { pressers: 1 }], line: [{ line: -0.09 }, {}, { line: 0.09 }],
    tempo: [{ risk: -0.1, long: -0.12, carry: -0.05 }, {}, { risk: 0.1, through: 0.12, carry: 0.05 }], width: [{ wide: -0.1, through: 0.06 }, {}, { wide: 0.25 }],
  } satisfies Record<DialId, readonly [Tweak, Tweak, Tweak]> as Record<DialId, readonly [Tweak, Tweak, Tweak]>,
  /** Dónde rinde mejor cada mando según el estilo; y lo que suma cada uno bien puesto. */
  suits: {
    presion: { press: 2, line: 2, tempo: 2 }, posesion: { line: 2, tempo: 0, width: 2 }, contra: { press: 0, line: 0, tempo: 2 }, cierre: { press: 0, line: 0, tempo: 0 },
    bandas: { width: 2, tempo: 2 }, directo: { tempo: 2, width: 1 }, equilibrio: { press: 1, line: 1, tempo: 1, width: 1 },
  } satisfies Record<PlayStyle, Partial<Record<DialId, Dial>>> as Record<PlayStyle, Partial<Record<DialId, Dial>>>,
  /** A quién le hace daño cada estilo. */
  beats: { presion: ['posesion', 'equilibrio'], posesion: ['cierre', 'directo'], contra: ['presion', 'bandas'], cierre: ['contra', 'directo'], bandas: ['cierre', 'posesion'], directo: ['presion', 'contra'], equilibrio: [] } satisfies Record<PlayStyle, readonly PlayStyle[]> as Record<PlayStyle, readonly PlayStyle[]>,
  /** Puntos de nivel que valen: el cruce de estilos, los mandos, no conocer el dibujo y elegir bien la mentalidad. */
  edge: { style: 1.6, dial: 0.25, unknown: 2, mentality: 0.6, captain: 0.3, /** Desde cuánta diferencia hay favorito. */ gap: 3 },
  known: { start: 85, other: 35, match: 4, drill: 5, tactical: 8, level: 1 },
  /** Goles que hay en un partido simulado según la mentalidad. */
  open: { ultraofensiva: 1.22, ofensiva: 1.1, equilibrada: 1, defensiva: 0.86, bus: 0.72 },
  shape: {
    start: { energy: 100, morale: 65 },
    /** Cansancio por partido completo; por semana se recupera; a los mayores les cuesta más. */
    match: 34, week: 11, old: { from: 31, by: 0.06 }, floor: 25, press: [0.88, 1, 1.15],
    /** Lo que quita estar cansado, desde cuánta energía, y lo que mueven la forma y el ánimo. */
    tired: { from: 78, by: 0.1 }, form: 1.6, morale: { mid: 64, by: 0.035 },
    formKeep: 0.7, formRate: 0.28, usual: 6.6,
    mood: { win: 2.6, starter: 1, bench: 1.4, idle: 0.5, benchMax: 5, drift: 0.05, home: 58, broken: -20 },
    /** Con esto o menos quiere irse, o se queja. */ upset: 32,
    injury: { chance: 0.034, tired: 0.05, press: [0.85, 1, 1.2] }, reds: [1, 2], yellows: 5,
  },
  /** Lesiones: probabilidad relativa y fechas de baja. */
  knocks: { golpe: [40, 1, 1], sobrecarga: [24, 1, 2], muscular: [18, 2, 4], esguince: [11, 3, 5], rotura: [6, 5, 9], cruzado: [1, 16, 24] } satisfies Record<KnockId, readonly [number, number, number]> as Record<KnockId, readonly [number, number, number]>,
  work: {
    suave: { rest: 7, form: -0.03, injury: 0.75, known: 1, grow: 0.5 }, normal: { rest: 0, form: 0, injury: 1, known: 2, grow: 1 },
    fuerte: { rest: -6, form: 0.05, injury: 1.35, known: 2, grow: 2 }, tactico: { rest: 0, form: 0, injury: 1, known: 8, grow: 0.6 },
  } satisfies Record<WorkId, { rest: number; form: number; injury: number; known: number; grow: number }> as Record<WorkId, { rest: number; form: number; injury: number; known: number; grow: number }>,
  /** Mejora durante el curso de los jóvenes que juegan: probabilidad por fecha. */
  grow: { until: 23, chance: 0.022 },
  chats: { perWeek: 2, good: { animar: 9, exigir: 6, prometer: 14 } satisfies Record<ChatTone, number> as Record<ChatTone, number>, bad: { animar: 1, exigir: -7, prometer: 14 } satisfies Record<ChatTone, number> as Record<ChatTone, number>, /** Partidos para cumplir. */ promise: 3 },
  staff: {
    roles: ['asistente', 'fisico', 'porteros', 'medico', 'ojeador', 'cantera'] as readonly StaffRole[],
    /** Sueldo semanal de cada nivel, en partes de la masa salarial del club. */
    wage: [0, 0.003, 0.006, 0.011, 0.018, 0.028], /** Fichar a uno cuesta estas semanas de sueldo. */ fee: 10, /** Gasto fijo del cuerpo técnico. */ base: 0.02,
    candidates: 3, every: 8,
    /** Por nivel: recuperación por semana, menos lesiones, menos fechas de baja y nivel del portero. */
    rest: 1.4, safe: 0.07, heal: 0.08, keeper: 0.35,
  },
} as const;
