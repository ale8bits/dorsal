import type { DtStyle, DtStyleRule, FameId, GoalPriority } from '../types/index.ts';

/** Números del Modo Mánager. Los juegos de referencia no publican sus fórmulas: estos valores son propios y se afinan aquí. */
export const MANAGER = {
  /** Lo que cambia en el campo con cada forma de jugar. */
  styles: {
    gegen: { play: 'presion', formation: '4-3-3', mentality: 'ofensiva' },
    tiki: { play: 'posesion', formation: '4-3-3', mentality: 'equilibrada' },
    contra: { play: 'contra', formation: '4-4-2', mentality: 'equilibrada' },
    autobus: { play: 'cierre', formation: '5-3-2', mentality: 'defensiva' },
    bandas: { play: 'bandas', formation: '4-4-2', mentality: 'ofensiva' },
  } satisfies Record<DtStyle, DtStyleRule> as Record<DtStyle, DtStyleRule>,
  /** Selecciones: prestigio que aceptan siempre, cuánto más que el tuyo, lo que suma ser de allí, azar y cuántas llaman cada verano. */
  nations: { floor: 68, reach: 14, home: 12, noise: 14, calls: 1 },
  fame: { novato: 12, exjugador: 38, reconocido: 62, elite: 88 } satisfies Record<FameId, number> as Record<FameId, number>,

  board: {
    start: 60, fansStart: 55, /** Lo que mueve el momento real del club. */ fansNow: 22,
    /** Lo que mueve cada partido, según lo que se esperaba de él: 1 ganar, 0,5 empatar, 0 perder. */
    match: 7, fansMatch: 8, homeEdge: 2.5, /** Diferencia de nivel que hace casi segura una victoria. */ spread: 9,
    derby: 1.7, rout: { goals: 3, fans: 2 }, homeRun: { from: 3, fans: 1.5 },
    /** Cada cuántas jornadas de liga pide cuentas, y cuánto pesa cada puesto de más o de menos. */
    review: { every: 4, perPlace: 1.1, max: 5, debt: -3 },
    ultimatum: 35, sack: 20, /** Partidos y puntos por partido del ultimátum. */ trial: { matches: 5, rate: 1.3 }, saved: 42,
    /** Recién llegado hay margen: partidos sin despido, y los que hacen que un curso sea del todo tuyo. */ grace: 6, whole: 16,
    /** Cumplir o fallar cada objetivo, al cerrar el curso. */
    goals: { critica: [16, -34], alta: [9, -15], media: [6, -7], baja: [3, -3] } satisfies Record<GoalPriority, readonly [number, number]> as Record<GoalPriority, readonly [number, number]>,
    /** Quedarse a un puesto duele menos que hundirse: parte fija y parte por cada tramo de tabla. */ close: { least: 0.35, share: 0.15 },
    /** Puntos que puede bajar tu plantilla sin que se note, y cuánto se acerca cada verano lo que esperan a lo que hay. */ slip: 1, adapt: 0.2,
    /** Acabar entre los dos últimos sin que fuera lo pedido. */ sunk: { board: -14, fame: -4 },
    /** De un curso a otro, los dos medidores vuelven en parte a su sitio. */ settle: 0.25,
  },

  /** Todo en veces la `scale` del club: su masa salarial semanal al llegar. */
  money: {
    balance: 9, pot: 34, sponsors: 0.46, television: 0.4, gate: 1.35, upkeep: 0.1,
    /** Asistencia con la grada en contra y a favor, y lo que añade cada victoria seguida. */
    crowd: [0.5, 1], streak: 0.05, streakMax: 4, cupGate: 1.25,
    /** Premio por acabar primero la liga (baja hasta 0 en el último) y por ronda de copa o de Europa ganada. */
    leaguePrize: 11, cupRound: 2, europeRound: 4, europeWin: 1.2, title: 5,
    /** Reparto entre traspasos y sueldos: el deslizador va de uno a otro. */
    split: { min: 50, max: 80, step: 5, start: 65 },
    /** Al cerrar el curso: parte del saldo que pasa al presupuesto y ajuste según la confianza. */
    grant: { fromBalance: 0.35, board: [0.6, 1.3], /** Lo que no gastaste y sigue a tu nombre. */ carry: 0.25 },
    sheets: 10, weeksPerYear: 52,
  },
  squad: {
    min: 16, keepers: 2, picks: 5, youth: 20, deal: [1, 4],
    /** Romper un contrato: parte de lo que queda por cobrar. */ severance: 0.5,
    /** Renovar: lo que pide por encima de su precio, y años que firma. */ renew: 1.06, years: 3,
    /** Nivel de quien sube a cubrir un hueco, frente al del club. */ filler: -6,
    /** Enfado de la grada al echar a uno de los buenos. */ starFans: -5,
  },
  goals: {
    /** Exigencia: puestos de margen sobre lo que dice la plantilla. */ slack: 1, /** Y los que mueve su momento real. */ now: 2,
    youth: [8, 16], homeRun: [3, 4], fans: 60, /** Parte de la masa salarial que quieren recortar. */ trim: [0.05, 0.09],
  },
  /** Mercado de entrenadores. */
  market: {
    free: 26, freeFame: [8, 78], start: [52, 78], now: 28, /** Lo que queda del momento real tras cada verano: ánimo y dinero. */ fade: [0.3, 0.6],
    /** Lo que mueve cada partido la seguridad del puesto, y por debajo de cuánto se le echa. */
    match: 10, sackBelow: 24, sackChance: 0.45, tenure: 6, perRound: 2,
    /** Fechas que tarda un club en decidir. */ decide: [2, 4],
    /** Criterios de un club: prestigio, forma de jugar, mismo país, y lo difícil que es sacar a quien está seguro o recién llegado. */
    score: { fame: 1.3, style: 14, nation: 6, safe: 0.35, newcomer: 18, employed: 6 },
    /** Un club que se encierra acepta a cualquiera; uno de toque, casi a nadie de otra escuela. */ open: { autobus: 0, tiki: 22 } as Partial<Record<DtStyle, number>>,
    leave: 0.05, leaveAfter: 40,
  },
  jobs: {
    /** Encaje contigo, 0–100: desde cuánto te contratan y desde cuánto te llaman ellos. */
    base: 56, fame: 1.5, over: 0.25, style: 12, nation: 6, board: 0.16, title: 5, hire: 50, call: 60,
    offerLasts: 3, callChance: 0.4, applications: 3,
    /** Sin equipo siempre aparece algo modesto. */ rescue: 3, rescueGap: [4, 26],
  },
  /** Prestigio que se gana o se pierde. */
  fameMoves: { match: 0.5, title: 4, goals: { critica: [3, -5], alta: [1.5, -2], media: [1, -1], baja: [0.5, 0] } as Record<GoalPriority, readonly [number, number]>, sacked: -7, floor: 5, pull: 0.08 },
  notes: 30,
} as const;
