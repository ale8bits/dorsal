import type {
  Archetype, AttributeKey, ClausePolicy, InjuryType, Mentality, PitchSpec, PlayStyle, Position, Surface, SkillId, SkillRule } from '../types/index.ts';

/**
 * Única fuente de números de equilibrio. Son HIPÓTESIS iniciales de diseño, no datos
 * del juego original: se recalibran con `npm run curve` y con las simulaciones del Hito 5.
 * Dinero en euros enteros; distancias en metros; tiempos en segundos.
 */

export interface Curve { readonly [age: number]: number }
export interface SurfacePhysics { bounce: number; bounceGrip: number; rollDecel: number }

type Weights = Partial<Record<AttributeKey, number>>;

export const ATTRIBUTE_GROUPS = {
  physical: ['pace', 'stamina', 'strength'],
  technical: ['finishing', 'dribbling', 'tackling', 'goalkeeping'],
  craft: ['passing', 'vision', 'positioning', 'setPieces'],
} as const satisfies Record<string, readonly AttributeKey[]>;

export const BALANCE_CONFIG = {
  rating: {
    ovrMin: 50,
    ovrMax: 99,
    attributeMin: 1,
    attributeMax: 99,
    /** Cada fila suma 1. */
    weights: {
      DFC: { tackling: 0.28, positioning: 0.24, strength: 0.18, pace: 0.12, passing: 0.10, stamina: 0.08 },
      MCD: { tackling: 0.22, positioning: 0.22, passing: 0.20, stamina: 0.14, vision: 0.12, strength: 0.10 },
      MC: { passing: 0.26, vision: 0.24, stamina: 0.16, dribbling: 0.16, finishing: 0.10, positioning: 0.08 },
      EXT: { dribbling: 0.28, pace: 0.26, finishing: 0.18, passing: 0.14, stamina: 0.08, vision: 0.06 },
      DC: { finishing: 0.34, positioning: 0.20, pace: 0.18, strength: 0.14, dribbling: 0.14 },
      POR: { goalkeeping: 0.62, positioning: 0.22, passing: 0.08, strength: 0.08 },
    } as const satisfies Record<Archetype, Weights>,
    /** Perfil respecto al OVR objetivo al crear un jugador (se recentra para clavar el OVR). */
    profiles: {
      DFC: { tackling: 5, positioning: 3, strength: 5, finishing: -28, dribbling: -14, setPieces: -20, goalkeeping: -50 },
      MCD: { tackling: 3, stamina: 5, passing: 2, finishing: -16, dribbling: -5, setPieces: -10, goalkeeping: -50 },
      MC: { passing: 4, vision: 4, stamina: 3, tackling: -10, strength: -6, goalkeeping: -50 },
      EXT: { pace: 7, dribbling: 5, tackling: -28, strength: -14, goalkeeping: -50 },
      DC: { finishing: 6, positioning: 2, strength: 2, tackling: -34, vision: -6, goalkeeping: -50 },
      POR: { goalkeeping: 2, pace: -24, finishing: -45, dribbling: -34, tackling: -34, setPieces: -26 },
    } as const satisfies Record<Archetype, Weights>,
    /** Pérdida de OVR por jugar fuera de sitio. Lo no listado usa `other`. */
    outOfPosition: { samePosition: 0, sameLine: 4, other: 10 },
    positionsByArchetype: {
      DFC: ['DFC', 'LI', 'LD'], MCD: ['MCD', 'MC'], MC: ['MC', 'MCO', 'MCD'],
      EXT: ['EI', 'ED', 'MCO'], DC: ['DC', 'EI', 'ED'], POR: ['POR'],
    } as const satisfies Record<Archetype, readonly Position[]>,
  },

  career: {
    startAge: 15,
    /** De juvenil no se cobra: lo justo para el pasaje. */
    youthWage: 5,
    startOvr: { min: 50, max: 58 },
    potential: { min: 76, max: 96 },
    /** Primera edad de cada etapa; el epílogo llega con el retiro, no con la edad. */
    stageStartAge: { barrio: 15, escaparate: 18, consolidacion: 21, elite: 27, ocaso: 33 },
    retirement: { voluntaryFromAge: 33, mandatoryAge: 41 },
    weeksPerYear: 52,
    seasonStartWeek: 32,
  },

  /**
   * Cambio anual en puntos por grupo; entre edades se interpola.
   * Subidas: × talento restante × minutos. Bajadas: × cuidado físico.
   */
  aging: {
    physical: { 15: 2.2, 18: 1.6, 21: 0.9, 25: 0.2, 28: 0, 30: -1.0, 33: -3.0, 36: -4.6, 41: -6.0 } as Curve,
    technical: { 15: 3.4, 18: 2.8, 21: 2.1, 25: 1.4, 28: 0.5, 31: 0, 34: -1.0, 38: -2.0, 41: -2.6 } as Curve,
    craft: { 15: 2.6, 18: 2.5, 21: 2.1, 25: 1.6, 29: 1.0, 33: 0.8, 36: 0.3, 38: 0, 41: -0.5 } as Curve,
    /** Talento restante = (potencial − OVR) / divisor, acotado. */
    headroom: { divisor: 8, min: 0.05, max: 1.8, craftMin: 0.6 },
    minutes: { base: 0.45, scale: 0.75 },
    /** Factor de declive: `careless` con cuidado 0, `careful` con cuidado 100. */
    decline: { careless: 1.35, careful: 0.6 },
    /** Ruido multiplicativo: cambia la intensidad, jamás el signo. */
    noise: { min: 0.8, max: 1.2 },
  },

  /** Copa Libertadores: puestos por liga jugada, invitados por país y tamaño. */
  /** Fase previa de los torneos continentales: fechas, ronda de octavos, equipos mínimos e intentos de evitar cruces del mismo país. */
  continental: { rounds: 6, last16: 8, least: 12, tries: 400 },
  libertadores: { countries: ['AR', 'BR', 'CL', 'CO', 'EC', 'PE', 'PY', 'UY', 'VE'] as string[], /** Plazas por liga; las que no salen aquí, `other`. */ places: { 'liga-br': 7, 'liga-ar': 6 } as Record<string, number>, other: 4, perCountry: 3, size: 32, surprise: 6 },

  energy: {
    matchCost: 34, trainingCost: 10, weeklyRecovery: 26, restBonus: 16,
    lowThreshold: 35, minToTrain: 25, sprintCostPerSecond: 0.55,
    /** v5 dejaba entrenar y descansar sin límite dentro de la misma jornada. */
    actionsPerWeek: 2,
  },

  weekly: {
    trainingGain: 0.14, trainingCare: -1, restCare: 1.5, coachPerTraining: 1.5, coachIdle: -0.6,
    socialGain: 6, innerCircleDecay: 0.8, moraleDrift: 0.12,
  },

  season: {
    squadSize: 20, promoted: 2, /** Segunda división → primera. */ promotions: { segunda: 'laliga', 'liga-en': 'premier', 'liga-de': 'bundesliga', 'liga-it': 'seriea', 'liga-fr2': 'liga-fr', 'liga-br2': 'liga-br', 'liga-ar2': 'liga-ar' } as Record<string, string>,
    /** Orden de la temporada: L liga (19 jornadas: una vuelta en las de 20 clubes, dos en las de 10), C copa (8 equipos), E torneo continental (6 de fase, play-off, octavos… final), I ventana de invierno. */
    calendar: [...'LLELLELCLELLELLELILELCLELLELELCELE'],
    /** 36 clubes en la Champions; 24 en la Europa League y en la Conference. */
    europeanPlaces: { laliga: 5, premier: 5, seriea: 4, bundesliga: 4, 'liga-fr': 4, eredivisie: 3, 'liga-pt': 3, 'liga-tr': 3, 'liga-gr': 3, 'liga-sc': 2 } as Record<string, number>,
    uelPlaces: { laliga: 3, premier: 3, seriea: 3, bundesliga: 3, 'liga-fr': 3, eredivisie: 2, 'liga-pt': 2, 'liga-tr': 2, 'liga-gr': 2, 'liga-sc': 1 } as Record<string, number>,
    ueclPlaces: { laliga: 2, premier: 2, seriea: 2, bundesliga: 2, 'liga-fr': 2, eredivisie: 2, 'liga-pt': 3, 'liga-tr': 3, 'liga-gr': 3, 'liga-sc': 3 } as Record<string, number>,
    /** Puestos de las ligas europeas que solo están si naciste allí: ocupan los de Grecia y Escocia. */
    guestPlaces: { europeanPlaces: 2, uelPlaces: 1, ueclPlaces: 2, leagues: ['liga-be', 'liga-hr', 'liga-ch', 'liga-dk'] as string[] },
    /** Goles esperados de un partido igualado y peso de la diferencia de OVR. */
    sim: { homeGoals: 1.5, awayGoals: 1.25, perOvr: 0.08 },
    goalShare: { DC: 0.34, EXT: 0.22, MC: 0.13, MCD: 0.05, DFC: 0.04, POR: 0 } as Record<string, number>,
    assistShare: { DC: 0.11, EXT: 0.18, MC: 0.17, MCD: 0.08, DFC: 0.06, POR: 0.01 } as Record<string, number>,
    status: { estrella: 5, titular: -1, rotacion: -5, suplente: -11 },
    nationalMinOvr: 78,
  },

  injuries: {
    baseChancePerMatch: 0.035,
    baseChancePerTraining: 0.008,
    lowEnergyMultiplier: 2.4,
    ageMultiplierPerYearOver30: 0.07,
    relapse: { windowMatchdays: 6, multiplier: 1.8, earlyReturnMultiplier: 3.0, lowEnergyMultiplier: 1.5, maxChance: 0.6 },
    physio: { cost: 8_000, matchdaysSaved: 1, maxUsesPerInjury: 2, minMatchdaysLeft: 1 },
    types: {
      contractura: { weight: 34, matchdays: [1, 2], ovrPenalty: 2, pacePenalty: 3 },
      sobrecarga: { weight: 30, matchdays: [1, 3], ovrPenalty: 2, pacePenalty: 4 },
      esguince: { weight: 18, matchdays: [2, 5], ovrPenalty: 4, pacePenalty: 6 },
      'rotura-fibrilar': { weight: 13, matchdays: [3, 7], ovrPenalty: 5, pacePenalty: 9 },
      'fractura-leve': { weight: 5, matchdays: [8, 14], ovrPenalty: 7, pacePenalty: 8 },
    } satisfies Record<InjuryType, { weight: number; matchdays: [number, number]; ovrPenalty: number; pacePenalty: number }>,
  },

  /** Ficha de los partidos simulados: peso de cada puesto en goles y asistencias, amarillas por jugador, goles con pase y desde qué minuto se cambia. */
  sheet: {
    goal: { DC: 9, EI: 5, ED: 5, MCO: 5, MC: 3, MCD: 1.2, LI: 0.8, LD: 0.8, DFC: 1, POR: 0, otros: 2 } as Record<string, number>,
    assist: { DC: 3, EI: 6, ED: 6, MCO: 7, MC: 5, MCD: 2, LI: 3, LD: 3, DFC: 0.6, POR: 0.1, otros: 2 } as Record<string, number>,
    yellow: { DFC: 0.17, MCD: 0.2, LI: 0.14, LD: 0.14, MC: 0.11, POR: 0.03, otros: 0.08 } as Record<string, number>,
    assisted: 0.72, subs: [56, 66, 75],
  },
  /** Quién te mira: tu país, tu continente o el mundo, según techo (`talent`, `prodigy`), nivel y fama. Y el grande que ficha a un prodigio. */
  scouting: { talent: 87, prodigy: 92, continent: { ovr: 69, reputation: 25 }, world: { ovr: 74, reputation: 45 }, giant: 84, giantChance: 0.5 },
  market: {
    /** valor = base · e^(growth·(OVR − pivotOvr)) · edad · contrato · forma · proyección */
    value: { base: 1_500_000, pivotOvr: 68, growth: 0.17, min: 25_000, /** Un chaval sin debutar no vale dinero de verdad: qué parte queda por edad, y entre qué niveles empieza a contar lo que ya juega. */ minor: { 14: 0.01, 15: 0.015, 16: 0.08, 17: 0.4, 19: 1 } as Curve, minorOvr: [60, 74], minorMin: 500, max: 260_000_000 },
    ageFactor: { 15: 1.1, 18: 1.35, 22: 1.4, 25: 1.3, 28: 1.0, 30: 0.76, 33: 0.46, 36: 0.16, 41: 0.05 } as Curve,
    contractYearsFactor: { 0: 0.3, 1: 0.65, 2: 0.88, 3: 1, 5: 1.12 } as Curve,
    formSwing: 0.15,
    /** Prima por punto de proyección; se apaga poco a poco para que el valor no dé saltos. */
    potentialBonusPerPoint: { 15: 0.03, 21: 0.03, 27: 0 } as Curve,
    clause: {
      multiplier: { rebajada: 1.1, estandar: 2, blindada: 4.5 } satisfies Record<ClausePolicy, number>,
      /** Límites de negociación, como múltiplo del valor de mercado. */
      minMultiple: 0.8,
      maxMultiple: 6,
      floor: 100_000,
      cap: 1_000_000_000,
      /** Coste salarial de pedir cláusula baja y premio por aceptar blindaje. */
      wageFactor: { rebajada: 0.88, estandar: 1, blindada: 1.12 } satisfies Record<ClausePolicy, number>,
      renegotiationsPerSeason: 1,
      rivalExecutionBaseChance: 0.05,
    },
    wage: { weeklyShareOfValue: 0.0025, min: 150, max: 1_200_000, /** Plenitud, rebaja de veterano y años que se dan por firmados. */ prime: 28, years: 3, veteran: { 30: 1, 33: 0.85, 36: 0.6, 41: 0.35 } as Curve },
    windows: { summer: [27, 35], winter: [1, 5] },
    deadlineDayOfferMultiplier: 1.25,
    offersPerWindow: { min: 0, max: 4 },
  },

  relationships: {
    coachStarterThreshold: 45,
    coachUltimatumThreshold: 25,
    splitDressingRoomThreshold: 35,
    chemistryMaxOvrBonus: 3,
    fanPressureMaxMoralePenalty: 12,
    captaincy: { minAge: 24, minDressingRoom: 75, minSeasonsAtClub: 2 },
  },

  drama: {
    chancePerWeek: 0.22,
    cooldownWeeks: 3,
    weights: {
      'vestuario-dividido': 14, 'filtracion-prensa': 18, 'ultimatum-dt': 10, 'oferta-ultimo-dia': 10,
      'veto-directiva': 8, 'lesion-companero-clave': 12, 'partido-decisivo': 12, 'crisis-forma': 16,
    },
  },

  discipline: {
    yellowsForSuspension: 5,
    redSuspensionMatches: { doubleYellow: 1, straightRed: 2, violent: 3 },
    /** Riñas en los partidos simulados: normal y derbi. Y lo que cuesta y da meterse en una. */
    brawl: { sim: 0.012, simDerby: 0.09, red: 0.15, coach: -4, dressingRoom: 4, fans: 2, fansDerby: 5, reputation: -1 },
    slideFoulChance: 0.32,
    slideInjuryChance: 0.14,
  },

  match: {
    /** Física del balón a 120 Hz; jugadores e IA a 60 Hz (dos pasos de balón por tick). */
    fixedDt: 1 / 120,
    tickDt: 1 / 60,
    ballSubsteps: 2,
    maxTicksPerFrame: 8,
    halfSeconds: 120,
    /** En la calle se juega menos tiempo: con cinco por lado hay ocasiones cada pocos segundos. */
    streetTimeFactor: 0.5,
    players: { oficial: 11, barrio: 5 },
    substitutions: 5,
    aiSubMinutes: [60, 72, 80],
    benchEntryMinute: 60,
    postRadius: 0.17,
    player: {
      minSpeed: 6.6, speedRange: 3.9, jog: 0.74, withBall: 0.9, shield: 0.45, acceleration: 17,
      tiredSpeed: 0.8, controlRadius: 1.0, headHeight: 2.35, footHeight: 1.05,
      energyPerSecond: 0.2, energySprintPerSecond: 0.55,
    },
    tackle: { /** Rival casi parado (m/s): cuánto más fácil es quitársela y qué parte de las faltas queda. */ still: { speed: 1.2, bonus: 0.36, foul: 0.12, /** Cuánto le vale cubrirla sin moverse, y con cuánta más gana entra la máquina. */ shield: 0.45, rate: 1.7 }, /** Por la espalda: cuánto más difícil es sacarla limpia y cuántas faltas más. */ back: { from: -0.35, chance: 0.2, foul: 1.4 }, /** Al ganarla, la frecuencia con la que se queda en el pie; el resto, suelta para quien llegue. */ keep: { still: 0.62, move: 0.45 }, /** Barrida: segundos entre deslizarse y levantarse, y con qué frecuencia el barrido cae y se lesiona en una limpia. */ slideTime: 1.05, slideFall: 0.5, slideHurt: 0.1, range: 1.6, slideRange: 2.4, base: 0.52, skillScale: 130, shieldBonus: 0.24, foul: 0.16, slideFoul: 0.33, /** A quien juega se le pita más que a la máquina: de pie y en barrida. */ mine: [1.3, 1.5], yellowOnFoul: 0.2, slideYellow: 0.42, redOnFoul: 0.012, retry: 0.95, aiRate: 2.2, lunge: 2.8, pressRate: 2.8 },
    /** Regate del usuario: `floorChance` = el rival acaba en el suelo. */
    dribble: { range: 2.6, base: 0.62, skillScale: 110, burst: 1.18, /** Toque largo: segundos hasta volver a tocarla, y lo que le quita el aire. */ long: 1.4, longDrag: 0.02, energy: 3, cooldown: 0.9, floorChance: 0.3 },
    goalSeconds: 3.6,
    /** Tiempo añadido, en minutos: base de cada parte y lo que suma cada parón. Con el tiempo cumplido se deja acabar el ataque (fracción de campo desde la que lo es, y cuándo es ocasión clara); `patience`: segundos hasta exigir más. */
    added: { base: [0.6, 1.4], cost: { gol: 0.7, cambio: 0.35, amarilla: 0.4, roja: 1, lesion: 1.2, falta: 0.12 }, max: 9, attack: 0.15, clear: 0.55, patience: 12 },
    /** Margen a favor del atacante, en metros, y cuánto evita la IA a un compañero adelantado. */
    offside: { margin: 0.35, passPenalty: 0.9 },
    /** Penaltis: segundos para tirar, carrerilla, lo que tarda la máquina, cuánto tira al centro, margen con el palo, lo que hace cada botón (ritmo y altura según la barra) y cuánto para quien adivina el lado. */
    penalty: { seconds: 10, back: 2.8, run: 0.55, reveal: 1.8, wait: [1.6, 2.8], middle: 0.16, post: 0.95, styles: { fuerte: { pace: [0, 1], height: [0.25, 1.75], save: 0 }, raso: { pace: [0.15, 0.5], height: [0.12, 0.15], save: 0.06 }, picado: { pace: [0.02, 0.22], height: [1.2, 1.1], save: 0.2 } }, /** Metros de la línea a los que espera el portero. */ line: 0.45, save: { base: 0.78, gap: 0.5, keeper: 0.006, taker: 0.004, power: 0.5 } },
    /** Balón parado: se ve la jugada, funde a negro, todos se colocan y se abre de nuevo. Segundos. */
    setPiece: { linger: { banda: 0.3, puerta: 0.5, corner: 0.6, falta: 0.8, penalti: 1 }, fadeOut: 0.28, black: 0.12, fadeIn: 0.45, /** Ya visible, el balón en primer plano antes de poder jugarlo. */ hold: 0.45 },
    /** Tu córner: dónde empieza la mira, m/s a los que se mueve, hasta dónde llega, segundos para sacar y efecto del de rosca. */
    /** Área grande con un paso de margen: hasta dónde llega desde la línea y a cada lado. */
    box: { depth: 17.2, half: 20.9 },
    /** Cabezazo con el botón: segundos que vale la orden, m más arriba y más lejos que llegas, desde dónde va a puerta y cuánto le cuesta al portero. */
    heading: { seconds: 1.8, jump: 0.5, reach: 0.5, range: 24, /** Metros a los que de verdad se toca: con el pie y con el cuerpo en el aire. */ touch: [1.15, 1.5], /** Y de primeras, con el pie. */ foot: 34, keeper: 0.1 },
    corner: { start: 9, speed: 17, reach: 34, seconds: 9, curl: 0.5 },
    /** Ayuda para recibir: cuánto corrige tu carrera hacia el balón (1 = va solo) y a qué distancia; a quien va el pase, llega más lejos (`reach`, m), gana el balón dividido (`priority`) y controla mejor. `auto`: segundos en que va solo. `stray`: lo mismo para cualquier compañero cuando el pase ya no va a su destino. `handover`: segundos de ventaja para que otro compañero se quede el pase. `rivalReach`: alcance de quien corta el pase de una persona. */
    assist: { clumsy: 0.24, receiver: 0.75, auto: 0.9, loose: 0.3, looseRange: 6, reach: 1.6, stray: 0.9, priority: 0.8, rivalReach: 0.75, control: 0.12, handover: 0.3 },
    /**
     * Partido rápido, cambio de jugador, en segundos. `hold`: se respeta al que eliges a mano; `dwell`: mínimo con cada uno.
     * `gain`: ventaja que debe llevarte otro para saltar a él; `event`: la misma si acaba de pasar algo (pase, rechace), y entonces basta con `quick` segundos.
     * `stuck`: si el tuyo se queda clavado más de esto (una barrida fallida), te da otro.
     * `glide`: tras un cambio automático, sigue solo un instante para que tu pulgar no lo saque de su sitio. `late`: castigo por ir por detrás del balón.
     */
    switching: { hold: 2.5, dwell: 0.9, gain: 0.55, event: 0.3, quick: 0.6, stuck: 0.45, glide: 0.3, late: 0.9, beatenAfter: 0.35, duel: 3 },
    /** Falta directa: altura a la que pasa por encima (m), pasillo que se mira, hasta qué parte del camino, error y tope de caída (veces la gravedad). */
    wall: { size: 4, distance: 9.15, seconds: 7, clear: 2.8, corridor: 1.9, until: 0.82, miss: 0.36, maxDip: 4, /** Parte de la velocidad de la barra que se usa. */ pace: 0.6, /** Lo que tarda la barrera en saltar y volver a moverse. */ jump: 0.7 },
    /** Cómo te tratan los compañeros: peso de pasarte el balón y cuánto cubren tu hueco. */
    /** Tus compañeros en la carrera: más ganas de tirar, desde qué ocasión dejan de buscarte, puntería (menos es mejor) y lo que le cuesta al portero. */
    mates: { /** Iniciativa propia: conducir con campo, soltarla a quien se desmarca y encarar. */ carry: 0.16, through: 0.16, dribble: 0.2, shoot: 0.2, selfish: 4.5, aim: 0.85, keeper: 0.07 },
    user: { /** Cuánto de esas ganas queda si estás tapado y cuánto suma estar libre; lo que resta un pase que te van a cortar. */ covered: 0.35, free: 0.3, cut: 0.9, base: 0.1, trust: 0.36, call: 0.85, coverFrom: 14, coverShare: 0.45 },
    shot: { minSpeed: 15, speedRange: 20, baseError: 0.6, distanceError: 0.12, pressureError: 0.8, /** A una persona se le ayuda: puntería, tramo de la barra que sale mejor y lo que le cuesta al portero. */ human: { aim: 0.6, sweet: [0.45, 0.88], sweetAim: 0.7, keeper: 0.03, range: 55, /** Un tiro lento o lejano se ve venir: desde qué vuelo, cuánto por segundo y tope. */ seen: [0.75, 0.24, 0.32] }, /** Lo atento que está el portero a los tiros que no son de una persona. */ alert: 0.19, /** Altura: cuánto del error va hacia arriba, lo que queda de lo que se pasa del larguero (a 50 y a 99 de remate) y desde dónde un buen tirador sorprende al portero. */ lift: 0.42, over: [0.75, 0.3], far: { from: 18, skill: 72, keeper: 0.2 } },
    /** Control de un pase tuyo o para ti: probabilidad de que se escape (torpeza, m/s de más, tope) y a qué velocidad; alturas para bajarla con el pie o con el pecho. */
    receive: { /** Lo que tarda una persona en dominarla antes de poder jugarla (técnica 50 y 99), y metros a los que ya está en el pie. */ settle: [0.34, 0.2], /** La máquina: control, mirar (mínimo y de más), con un rival a menos de `tight` metros mira menos, y lo que le quita ganas devolverla a quien se la dio. */ ai: { settle: [0.5, 0.36], look: [0.18, 0.45], tight: 2.6, hurry: 0.4, giveBack: 0.5, wall: 0.45, /** Metros al rival más cercano para bajarla en vez de cabecearla: si iba para él y si no. */ chest: [0.5, 1.5], /** Lo que quita ganas de un balón largo a alguien marcado. */ longShot: 0.8 }, foot: 1.8, clumsy: 0.03, fast: 24, perSpeed: 0.003, most: 0.03, /** Lo que no es un pase tuyo: control normal, lo que pierde quien tiene mal pie y por m/s de más, y cuántos balones fuertes que te cruzas rebotan (pase, tiro). */ sure: 0.985, rough: 0.05, hard: 0.003, block: [0.1, 0.7], loose: 4.5, lift: 0.35, chest: 1.35 },
    /** Riñas: desde qué minuto pesa un marcador apretado, cuánto suma empatados o a un gol, lo que trae de serie un derbi y cada falta de más, y tope. Después, las tarjetas. */
    brawl: { late: 75, tied: 0.4, close: 0.25, spicy: 0.08, fouls: 1, perFoul: 0.035, most: 0.55, red: 0.22, redBack: 0.08, yellowBy: 0.9, yellowOn: 0.7, yellowOther: 0.25, energy: 4 },
    /** Botones según a dónde apuntas (`tap`: el toque corto de A tira hasta esos metros, con esa fuerza y altura, si apuntas a menos de esos radianes): distancias (m) para tirar rasa, picarla y dejar de ver tiro claro con la A; margen de los postes y cono de un compañero (radianes). */
    intent: { near: 24, lob: 30, far: 32, mouth: 0.14, side: 0.75, mate: 0.4, tap: { range: 26, power: 0.14, height: 0.45, open: 0.6 } },
    /** Ángulo de portería (radianes) con el que un tiro vale todo lo suyo. */
    goalAngle: 0.675,
    gravity: 9.81,
    /** Fracción de velocidad perdida por metro en el aire (arrastre cuadrático). */
    airDrag: 0.012,
    /** Velocidad de los pases, m/s: con cuánta llegan, y la media que se usa para dar el pase al hueco. `air`: base, por metro, mínimo y máximo. */
    /**
     * Potencia de tu pase, 0–1. Un toque corto lo mide solo. `near` y `span`: metros con la barra vacía y los que añade llena.
     * Entre `under` por debajo y `over` por encima de lo justo sale perfecto: pasarse un poco no se castiga. Llena, sale `lead` metros por delante de quien corre.
     * `speed`: m/s a los que sale como poco con la barra vacía, y los que añade llena: más barra, siempre más rápido.
     * `cone`: desvío al apuntar, en radianes, que no cuenta; `steady`: cuánto se queda del error del pie.
     */
    /** Pase al espacio: metros por delante del compañero y ritmo, de la barra vacía a la llena. */
    through: { lead: [3, 9], pace: [0.9, 0.55] },
    /** Segundos sin que un rival pueda tocar lo que el portero suelta de las manos. */
    handOff: 0.9,
    passPower: { tap: 0.24, near: 5, span: 30, under: 0.22, over: 0.4, through: 0.93, slower: 16, slowest: 8, speed: [14, 22], lead: 3, seconds: 0.75, cone: 0.35, steady: 0.3 },
    /** Balón alto, igual: metros con la barra vacía y los que añade llena. */
    loftPower: { near: 14, span: 40, /** Segundos en los que un compañero pegado no lo corta. */ clear: 0.35 },
    passing: { skillError: 0.16, arrive: 13, arriveThrough: 8.5, min: 13, max: 37, pace: 17.5, air: [14, 0.36, 16, 32], airPace: 21 },
    curlDecayPerSecond: 0.45,
    maxCurl: 1.4,
    maxBallSpeed: 45,
    /** Por debajo de esta velocidad vertical el balón deja de botar y rueda. */
    settleSpeed: 0.45,
    wallBounce: 0.72,
    /** Rebotes que implementa el Hito 2 (poste, red y cuerpo). */
    postBounce: 0.68, netDamping: 0.12, bodyDamping: 0.35,
    surfaces: {
      cesped: { bounce: 0.58, bounceGrip: 0.86, rollDecel: 1.9 },
      'cesped-mojado': { bounce: 0.52, bounceGrip: 0.94, rollDecel: 1.2 },
      barro: { bounce: 0.3, bounceGrip: 0.68, rollDecel: 4.2 },
      cemento: { bounce: 0.72, bounceGrip: 0.92, rollDecel: 1.0 },
    } satisfies Record<Surface, SurfacePhysics>,
    /** Campo oficial a tamaño real. Lo compensan jugadores algo más rápidos y pases más tensos. */
    pitches: {
      // Más grande que uno real (105 × 68), también la portería: los muñecos son anchos y 22 necesitan sitio.
      oficial: { length: 136, width: 90, goalWidth: 10.8, goalHeight: 3.1, surface: 'cesped', boundary: 'lineas' },
      barrio: { length: 54, width: 33, goalWidth: 5.8, goalHeight: 2.6, surface: 'cemento', boundary: 'muros' },
    } satisfies Record<string, PitchSpec>,
    /** lineHeight 0–1 (campo propio → rival); pressers = quiénes van a por el balón. */
    mentalities: {
      ultraofensiva: { lineHeight: 0.72, pressing: 0.9, risk: 0.9, pressers: 3 },
      ofensiva: { lineHeight: 0.6, pressing: 0.72, risk: 0.68, pressers: 2 },
      equilibrada: { lineHeight: 0.48, pressing: 0.5, risk: 0.5, pressers: 2 },
      defensiva: { lineHeight: 0.36, pressing: 0.35, risk: 0.3, pressers: 1 },
      bus: { lineHeight: 0.22, pressing: 0.18, risk: 0.12, pressers: 1 },
    } satisfies Record<Mentality, { lineHeight: number; pressing: number; risk: number; pressers: number }>,
    /** Marca: cuánto se acerca a su hombre (defensa, los demás, y lo que suma el defensa con el balón cerca de su área) y a cuántos metros se queda. */
    marking: { back: 0.52, other: 0.25, near: 0.05, nearFrom: 32, gap: 2.35 },
    pass: { interceptRadius: 1.6, readSeconds: 0.53, blockedLanePenalty: 0.35 },
    /** Pares [portero malo (50), portero de élite (99)]. */
    goalkeeper: { reactionSeconds: [0.34, 0.16], save: [0.7, 0.92], reach: [2.7, 3.65], /** Estirada: segundos de vuelo, en el suelo y levantándose; m/s de lado y hacia fuera; metros que ganan los brazos; altura del cuerpo rasa y por alto, y desde dónde es por alto. */ dive: { air: 0.42, down: 0.34, up: 0.36, speed: [2.2, 5.2], forward: 0.8, drag: 7, arms: 0.4, lift: [0.3, 1.05], high: 0.95, from: 1.05 }, /** Lo más cerca que se pone de su línea, en metros. */ line: 0.45, stretchPenalty: 0.46, speedPenalty: 0.012, /** Atrapar: base, y lo que restan estirarse, volar y cada m/s por encima de `easy`. */ hold: { base: 1.06, stretch: 0.85, easy: 21, speed: 0.045, dive: 0.24 }, errorChance: [0.06, 0.008] },
  },

  /** Encargos, rival de tu generación, prensa y escenas. */
  story: {
    level: { gol: 2, asistencia: 2, participar: 1, doblete: 3, victoria: 1, nota: 2, cero: 2, derbi: 3, duelo: 3, candado: 1, paradas: 2, robos: 2, crear: 2, desborde: 2 },
    ratingTarget: 7.2,
    reward: { wage: 0.3, coach: 1.2, fans: 1.5, morale: 2 },
    /** Paradas o robos en un partido para que sea titular. */ headline: { saves: 5, steals: 6 },
    streak: 3, streakTraining: 1.5, pressLimit: 12, momentLimit: 6,
    /** Noticias de otros: cuántas por fecha y guardadas, goles de una paliza, diferencia de nivel de una sorpresa, racha que se cuenta y la que cuesta el puesto. */
    world: { perRound: 2, limit: 8, rout: 4, upset: 7, run: 5, sack: 5, sackChance: 0.5, moves: 4 },
    /** Gala: puntos por liga, Champions y cada puesto; desde qué media se marca; paradas a cero por punto del club; azar; edad del Kopa y minutos para optar. */
    gala: { title: 1.6, europe: 2, place: 0.25, from: 70, sheets: 0.3, noise: 5, kopaAge: 21, minutes: 540 },
    nemesis: { sameLeague: 5, spread: 11, retireAge: 37, goldenOvr: 90, goldenChance: 0.35, share: { DC: [0.42, 0.12], EXT: [0.27, 0.24], MC: [0.14, 0.3] } },
    derbies: [
      ['river', 'boca'], ['ar-racing-club', 'ar-independiente'], ['ar-rosario-central', 'ar-newells-old-boys'], ['flamengo', 'br-fluminense'], ['palmeiras', 'br-corinthians'], ['br-gremio', 'br-internacional'], ['fr-paris-saintgermain', 'fr-olympique-de-marseille'], ['pt-sl-benfica', 'pt-sporting-cp'], ['pt-sl-benfica', 'pt-fc-porto'],
      ['co-atletico-nacional', 'co-independiente-medellin'], ['co-america-de-cali', 'co-deportivo-cali'], ['uy-penarol', 'uy-nacional'], ['america', 'mx-chivas-de-guadalajara'], ['mx-tigres-uanl', 'mx-rayados-de-monterrey'], ['ec-barcelona-de-guayaquil', 'ec-emelec'], ['ve-caracas-fc', 've-deportivo-tachira'], ['cl-colocolo', 'cl-universidad-de-chile'], ['pe-universitario-de-deportes', 'pe-alianza-lima'],
      ['us-la-galaxy', 'us-lafc'], ['hr-dinamo-zagreb', 'hr-hajduk-split'], ['be-club-brugge', 'be-rsc-anderlecht'], ['ch-fc-zurich', 'ch-grasshoppers'], ['dk-fc-kbenhavn', 'dk-brndby-if'], ['tr-galatasaray', 'tr-fenerbahce'], ['py-olimpia', 'py-cerro-porteno'], ['do-cibao-fc', 'do-moca-fc'],
      ['rmadrid', 'barca'], ['rmadrid', 'atletico'], ['betis', 'sevilla'], ['athletic', 'sociedad'], ['valencia', 'villarreal'], ['celta', 'deportivo'], ['sporting', 'racing'], ['malaga', 'cadiz'],
      ['liverpool', 'manutd'], ['manutd', 'mancity'], ['arsenal', 'tottenham'], ['chelsea', 'arsenal'], ['inter', 'milan'], ['roma', 'lazio'], ['juventus', 'torino'], ['inter', 'juventus'],
      ['bvb', 'bayern'], ['bremen', 'wolfsburg'], ['ajax', 'feyenoord'], ['ajax', 'psv'], ['heerenveen', 'groningen'], ['feyenoord', 'sparta'], ['barrio-norte', 'san-roque'], ['la-loma', 'mirador'], ['puerto', 'el-faro'], ['tranvia', 'estacion'], ['las-canas', 'rio-seco'],
    ],
  },
  /** Puntos que se suman a cada atributo del rival. `auto` los mueve según cómo te va. */
  difficulty: { levels: { facil: -7, normal: 5, dificil: 10, leyenda: 15 }, /** De dónde parte «Se adapta», y cuánto sube por cada gol tuyo por encima de `usual`. */ start: 6, usual: 1, perOwn: 1.6, bitePerPoint: 0.035, /** Lo que le cuesta de más, o de menos, al portero tu tiro por cada punto. */ keeperPerPoint: 0.011, perGoal: 0.7, perRating: 0.9, maxTune: 13 },
  /** Identidad de cada equipo: corrige su mentalidad. `through` y `long` pesan en a quién pasa; `carry`, en conducir. */
  styles: {
    presion: { line: 0.12, risk: 0.05, pressers: 1, through: 0, long: 0, carry: 0 },
    cierre: { line: -0.19, risk: -0.12, pressers: -1, through: 0, long: 0.05, carry: -0.05 },
    contra: { line: -0.08, risk: 0.16, pressers: 0, through: 0.25, long: 0, carry: 0.12 },
    posesion: { line: 0.05, risk: -0.1, pressers: 0, through: 0, long: -0.3, carry: -0.12 },
    directo: { line: 0, risk: 0.18, pressers: 0, through: 0.1, long: 0.35, carry: -0.08 }, /** `wide`: buscar al que está abierto. */ bandas: { line: 0.03, risk: 0.08, pressers: 0, through: 0, long: 0.12, carry: 0.05, wide: 0.3 },
    equilibrio: { line: 0, risk: 0, pressers: 0, through: 0, long: 0, carry: 0 },
  } satisfies Record<PlayStyle, { line: number; risk: number; pressers: number; through: number; long: number; carry: number; wide?: number }> as Record<PlayStyle, { line: number; risk: number; pressers: number; through: number; long: number; carry: number; wide?: number }>,
  knownStyles: {
    barca: 'posesion', mancity: 'posesion', arsenal: 'posesion', betis: 'posesion', villarreal: 'posesion', ajax: 'posesion', liverpool: 'presion', bayern: 'presion', bvb: 'presion', psv: 'presion', leverkusen: 'presion',
    rmadrid: 'contra', atletico: 'cierre', inter: 'contra', milan: 'contra', juventus: 'cierre', athletic: 'presion', chelsea: 'contra', 'nat-es': 'posesion', 'nat-it': 'cierre', 'nat-de': 'presion', 'nat-fr': 'contra', 'nat-ar': 'posesion', 'nat-uy': 'directo', 'nat-br': 'contra',
  } as Record<string, PlayStyle>,
  /** Desde este nivel, una figura de la IA usa jugadas propias. */
  giftFrom: 87,
  /** Historia de cada club: pasos de canción, mural, puerta y estatua. `calendar`: partidos de un curso aquí frente a uno real. */
  legacy: { calendar: 0.42, perMatch: 0.22, perGoal: 0.6, perAssist: 0.45, perCleanSheet: 0.5, perTitle: 11, steps: [30, 65, 110, 175] },
  heir: { bornAt: 22, potential: 7, start: 4, fame: 18, inheritance: 0.02, maxMoney: 250_000 },
  /** Lo que vuelve: ecos de decisiones, promesas, amigo, mentor y clubes que dejaste. */
  memory: { echoAfter: [6, 22], diaryLimit: 40, pledge: { need: 2, matches: 5, sheets: 1 }, friend: { start: 40, talk: 14, follows: 50, passBonus: 0.14 }, exit: { loved: 62, hated: 38 }, mentor: { trust: 78, moveChance: 0.35, gap: 9, wage: 1.12, welcome: 74 } },
  /** Redes: los seguidores persiguen a la fama, `start · e^(fama · growth)`. */
  social: { start: 120, /** Nadie ha tenido más en el mundo. */ ceiling: 7e8, growth: 0.135, pull: 0.03, cool: 5, feed: 9, heatLimit: 60, dropChance: 0.3, sponsorPerDecade: 0.05, ad: { base: 25, perFollower: 0.01 } },
  /** Selección: `standing` 0–100 es lo que te has ganado con ella. */
  national: { standing: 45, standingPerOvr: 12, perRating: 7, qualifyingAfter: [4, 9, 13, 20, 26] as number[],
    /** Juegan la Eurocopa; el resto, la Copa América. */
    europe: ['es', 'fr', 'en', 'pt', 'de', 'nl', 'it', 'hr', 'be', 'ch', 'dk', 'tr', 'no', 'se', 'at', 'pl', 'rs', 'ua', 'sc', 'gr', 'hu', 'cz', 'ro', 'wl'] as string[], america: ['ar', 'br', 'co', 'uy', 'mx', 'do', 'ec', 've', 'cl', 'pe', 'us', 'py'] as string[] },
  shootout: { rounds: 5, resultSeconds: 1.6 },
  /** Jugadas especiales: qué atributo piden y cuánto cambian el partido. */
  skills: {
    startPoints: 1, slots: 2, slotOvr: [70, 80],
    rules: {
      ruleta: { key: 'dribbling', min: 58 }, elastica: { key: 'dribbling', min: 74 }, rosca: { key: 'finishing', min: 60 }, vaselina: { key: 'finishing', min: 70 }, misil: { key: 'finishing', min: 66 },
      cabezazo: { key: 'strength', min: 58 }, rabona: { key: 'passing', min: 60 }, 'pase-magico': { key: 'vision', min: 64 }, robo: { key: 'tackling', min: 55 }, lanzador: { key: 'setPieces', min: 55 }, pulmon: { key: 'stamina', min: 62 }, muralla: { key: 'goalkeeping', min: 58 },
      reflejos: { key: 'goalkeeping', min: 66 }, achique: { key: 'positioning', min: 58 }, parapenaltis: { key: 'goalkeeping', min: 74 }, saque: { key: 'passing', min: 48 }, anticipo: { key: 'positioning', min: 60 },
    } satisfies Record<SkillId, SkillRule>,
    fx: { ruleta: 0.14, ruletaImmune: 0.45, elasticaFloor: 0.3, rosca: 0.6, roscaKeeper: 0.09, roscaCurl: 0.4, misil: 1.13, vaselina: 0.2, cabezazo: 18, pass: 0.45, robo: 0.12, roboFoul: 0.6, lanzador: 0.5, pulmon: 0.67, muralla: 0.07, /** Reacciona en esta parte del tiempo y llega algo más lejos. */ reflejos: [0.65, 1.06], achique: 0.13, parapenaltis: 0.16, anticipo: 0.55, sim: 0.06 },
  },
  /** Vida fuera del campo. El personal cobra `share` del sueldo, con un mínimo. */
  life: {
    resale: 0.6, upkeep: 0.0015,
    perks: { energy: 4, care: 0.5, training: 1.15, injury: 0.75, wage: 1.12, morale: 2.5, moralePerHome: 0.4, sponsorPerLevel: 0.06 },
    items: { 'casa-1': { kind: 'casa', price: 9_000, level: 1 }, 'casa-2': { kind: 'casa', price: 140_000, level: 2 }, 'casa-3': { kind: 'casa', price: 650_000, level: 3 }, 'casa-4': { kind: 'casa', price: 2_400_000, level: 4 }, 'casa-5': { kind: 'casa', price: 7_500_000, level: 5 }, 'coche-1': { kind: 'coche', price: 4_000, level: 1 }, 'coche-2': { kind: 'coche', price: 26_000, level: 2 }, 'coche-3': { kind: 'coche', price: 85_000, level: 3 }, 'coche-4': { kind: 'coche', price: 290_000, level: 4 }, 'coche-5': { kind: 'coche', price: 1_600_000, level: 5 },
      'botas-rayo': { kind: 'botas', price: 900, level: 1, boost: { pace: 2 } }, 'botas-bisturi': { kind: 'botas', price: 900, level: 1, boost: { passing: 2 } }, 'botas-martillo': { kind: 'botas', price: 900, level: 1, boost: { finishing: 2 } },
      'botas-rayo-pro': { kind: 'botas', price: 45_000, level: 2, boost: { pace: 4 } }, 'botas-bisturi-pro': { kind: 'botas', price: 45_000, level: 2, boost: { passing: 4 } }, 'botas-martillo-pro': { kind: 'botas', price: 45_000, level: 2, boost: { finishing: 4 } },
      'botas-asfalto': { kind: 'botas', price: 0, level: 1, boost: { dribbling: 2 }, prize: true }, 'botas-corona': { kind: 'botas', price: 0, level: 2, boost: { dribbling: 4 }, prize: true },
      'ropa-1': { kind: 'ropa', price: 1_200, level: 1 }, 'ropa-2': { kind: 'ropa', price: 32_000, level: 2 }, 'ropa-3': { kind: 'ropa', price: 260_000, level: 3 },
      chef: { kind: 'personal', price: 0, level: 1, share: 0.05, min: 40 }, preparador: { kind: 'personal', price: 0, level: 1, share: 0.08, min: 60 }, fisio: { kind: 'personal', price: 0, level: 1, share: 0.07, min: 50 }, psicologo: { kind: 'personal', price: 0, level: 1, share: 0.04, min: 40 }, representante: { kind: 'personal', price: 0, level: 1, share: 0.1, min: 80 },
    },
  },
  /** Entrenamientos jugables: lo que rinden según tus aciertos (1 = entrenamiento normal). */
  drills: { smallPitch: { length: 96, width: 38 }, attempts: { faltas: 5, regates: 5, pases: 8, circuito: 8, paradas: 6, tutorial: 7, penales: 5, salidas: 5, aereos: 6, saque: 7, robos: 6, despejes: 6, anticipar: 6, hueco: 6, centros: 5, definicion: 6, remates: 6, 'tutorial-portero': 4 }, base: 0.5, perfect: 1.35, resultSeconds: 0.9 },
  /** Conversaciones de la semana. `fit`: cómo cae cada tono según el carácter (-1 mal, 0 regular, 1 bien). */
  talks: { /** Cuántas conversaciones y sucesos se recuerdan para no repetirlos. */ memory: 110,
    rounds: { 'hablar-dt': 2, vestuario: 2, prensa: 3, familia: 1, plaza: 2 }, gain: { 'hablar-dt': [-3, 1, 4], vestuario: [-3, 2, 5] },
    fit: {
      exigente: { humilde: 1, ambicioso: 0, tactico: 0, broma: -1, excusa: -1 }, cercano: { humilde: 1, ambicioso: 0, tactico: -1, broma: 1, excusa: 0 },
      estratega: { humilde: 0, ambicioso: -1, tactico: 1, broma: 0, excusa: -1 }, orgulloso: { humilde: -1, ambicioso: 1, tactico: 0, broma: 0, excusa: -1 },
    },
    /** Con la prensa no hay respuesta buena: cada una gana algo y cuesta algo. */
    press: {
      humilde: { press: 1, dressingRoom: 2, coach: 1, fans: -1 }, ambicioso: { fans: 4, charisma: 1, coach: -2, dressingRoom: -1 }, tactico: { press: 3, coach: 2, fans: -1 },
      broma: { charisma: 2, fans: 2, press: -1, coach: -1 }, excusa: { press: -4, fans: -2, energy: 2 },
    },
    reporters: ['Diario del Balón', 'Radio Grada', 'Canal Área', 'La Libreta', 'Onda Fútbol'],
  },
  save: { key: 'ballszn_fc_career', legacyKey: 'ballszn_fc_career_v5', version: 6, logLimit: 60, slots: 5 },
} as const;
