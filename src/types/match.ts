import type { CaptainState } from './captain.ts';
import type { ClubId, CompetitionId, Formation, Mentality, Percent, PlayerId } from './common.ts';
import type { Attributes, Position } from './player.ts';
import type { Flow, PlotLive } from './plot.ts';
import type { SkillId } from './skills.ts';
import type { TakerId, Tweak } from './team.ts';

/**
 * Unidades SI: metros, segundos, m/s. El render convierte a píxeles.
 * Origen en el centro del campo; +x hacia la portería que ataca el local; z = altura.
 */
export interface Vec2 { x: number; y: number }

export interface BallState {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  /** Efecto: velocidad de giro de la trayectoria, rad/s (+ = izquierda del sentido de marcha). */
  curl: number;
  /** Balón largo dirigido, hasta el primer bote. */
  soft?: true;
  /** Golpeo con el balón cayendo antes de lo normal: veces la gravedad, hasta que toca algo. */
  dip?: number;
}

export type Surface = 'cesped' | 'cesped-mojado' | 'barro' | 'cemento';
/** muros: el balón rebota (callejero/barrio). lineas: sale y hay saque (partido oficial). */
export type BoundaryMode = 'muros' | 'lineas';

export interface PitchSpec {
  length: number;
  width: number;
  goalWidth: number;
  goalHeight: number;
  surface: Surface;
  boundary: BoundaryMode;
}

export type Side = 'local' | 'visitante';
export type BallEvent =
  | { type: 'gol'; scoringSide: Side }
  | { type: 'fuera'; line: 'banda' | 'fondo'; at: Vec2 }
  | { type: 'rebote'; against: 'suelo' | 'muro' | 'poste' };

export type PlayerAction =
  | 'libre' | 'conduce' | 'sprint' | 'protege' | 'pase' | 'tiro' | 'control'
  | 'entrada' | 'barrida' | 'estirada' | 'suelo' | 'celebra' | 'regate' | AirMove | 'barrera';
export type AirMove = 'cabezazo' | 'volea' | 'chilena';
export type RefereeStyle = 'normal' | 'dialogante' | 'estricto' | 'tarjetero' | 'casero';
/** Lo que puedes contestar en el vestuario al descanso. */
export type HalftimeId = 'animar' | 'balon' | 'calma' | 'atacar' | 'cerrar' | 'aceptar' | 'contestar' | 'promesa'
  | 'punteria' | 'encarar' | 'pausa' | 'zancada' | 'choque' | 'falta' | 'espacios' | 'aguante' | 'apretar' | 'toque' | 'vertical' | 'ayudas' | 'rabia' | 'colmillo' | 'abrazo' | 'video' | 'silencio' | 'historia' | 'broma' | 'capitan' | 'marcaje' | 'anticipar' | 'salida' | 'linea' | 'reflejos' | 'achique' | 'saque' | 'mandar' | 'guantes';
/** Lo que puede decir el entrenador al descanso. */
export type SpeechId = 'bronca' | 'aplauso' | 'calma' | 'pizarra' | 'reto' | 'grada' | 'confianza' | 'silencio';
/** Tu partido apuntado: por dónde anduviste (casillas, fila a fila) y qué hiciste. */
export interface UserTrack {
  cells: number[];
  shots: { x: number; y: number; minute: number; result: 'gol' | 'parada' | 'poste' | 'fuera' }[];
  touches: number; passes: number; completed: number; steals: number;
}

export type Celebration = 'brazos' | 'rodillas' | 'avion' | 'salto' | 'baile' | 'corazon' | 'calma' | 'robot' | 'voltereta';
/** Gestos: solo se ven, no cambian el juego. */
export type Mood = 'lamento' | 'protesta' | 'aplauso' | 'abatido' | 'pide' | 'pecho' | 'pisa' | 'baja' | 'banda' | 'lanza' | /** Rabia al fallar una clara. */ 'cesped' | 'rodillas' | /** Le hacen falta y sigue en pie. */ 'tropieza';
export type SaveKind = 'raso' | 'alto' | 'bloca' | 'punos' | 'pie' | 'mano';
/** Gestos de las escenas: solo se ven. */
export type Gesture = /** En una mesa. */ 'cruzado' | 'reloj' | 'golpe' | 'piensa' | 'mano' | 'tarjeta' | 'tabla' | 'firme' | 'saludo' | 'aplaude' | 'palma' | 'cabizbajo' | 'lamenta' | 'agradece' | 'saltos' | 'cielo' | 'anima' | 'estira' | 'cojea' | 'encara' | 'empuja' | 'sujeta' | /** En el banco del vestuario. */ 'sentado' | 'hundido';

/** Penalti: `aim` y `dive`, de −1 a 1 a lo ancho de la portería; `wait`, lo que se lo piensa la máquina. */
export interface Penalty { stage: 'apunta' | 'carrera' | 'tirado'; timer: number; wait: number; takerId: PlayerId; keeperId: PlayerId; spot: Vec2; aim: number; dive: number; power: number; /** Botón con que se tira: tiro, pase a colocar o toque picado. */ style: 'fuerte' | 'raso' | 'picado' }

export interface MatchPlayer {
  /** Sin barba, le toque o no. */
  shaved?: true;
  celebration?: Celebration;
  mood?: { kind: Mood; left: number } | null;
  /** Cómo para el portero esta vez. */
  save?: SaveKind | undefined;
  /** Portero lanzado: segundos desde que saltó, lado (−1 o 1), altura y segundos de vuelo. */
  dive?: { t: number; side: number; lift: number; air: number } | null | undefined;
  gesture?: Gesture;
  /** Escenas: quien arbitra viste de negro. */
  referee?: boolean;
  /** Escenas: lo que enseña quien arbitra. */
  prop?: { kind: 'amarilla' | 'roja' } | { kind: 'tabla'; out: number; in: number } | { kind: 'trofeo' };
  /** Has pedido rematar de cabeza el balón que viene: segundos que vale, fuerza y hacia dónde. */
  heading?: { left: number; power: number; aim: Vec2 } | null;
  /** Portero con el balón en las manos. */
  hands?: boolean;
  id: PlayerId;
  name: string;
  side: Side;
  position: Position;
  jersey: number;
  skill: Attributes;
  look: Look;
  /** Jugadas de las figuras de la IA. */
  gifts?: SkillId[];
  /** Puesto en la formación, −1 a 1, visto por su propio equipo (x = 1 es la portería rival). */
  slot: Vec2;
  pos: Vec2;
  vel: Vec2;
  /** Orientación corporal, radianes. */
  facing: number;
  /** Tarea táctica decidida por la IA; el render no la usa. */
  intent: 'zona' | 'presion' | 'cobertura' | 'apoyo' | 'ruptura' | 'marca' | 'portero' | 'usuario';
  action: PlayerAction;
  /** Segundos hasta poder cambiar de acción. */
  actionLock: number;
  /** Segundos hasta poder volver a tocar el balón. */
  touchLock: number;
  /** Recién recibido: segundos que faltan para tenerla dominada, y lo que pediste mientras tanto. */
  settle?: number;
  order?: { command: NonNullable<MatchInput['command']>; move: Vec2 } | null;
  /** Segundos hasta la próxima decisión de la IA con balón. */
  think: number;
  goals: number;
  assists: number;
  /** Minuto en que entró; null si está en el banquillo. */
  enteredAt: number | null;
  energy: Percent;
  yellow: boolean;
  /** No puede seguir: sale en la próxima parada. */
  hurt?: boolean;
  sentOff: boolean;
  rating: number;
}

/** Lo que no se ha elegido se queda como estaba: barba al azar, complexión normal y sin adornos. */
export interface Look { skin: number; hair: number; hairColor: number; bootColor?: string; beard?: number; build?: number; extra?: number }

/** Lo que la carrera entrega al motor para montar un equipo. */
export interface SheetPlayer {
  id: PlayerId; name: string; jersey: number; position: Position;
  skill: Attributes; energy: Percent; look: Look; celebration?: Celebration;
}
export interface TeamSheet {
  style?: PlayStyle;
  clubId: ClubId;
  formation: Formation;
  mentality: Mentality;
  /** En el orden de los puestos de la formación; el primero es el portero. */
  starters: SheetPlayer[];
  bench: SheetPlayer[];
  /** Equipo de un mánager: retoques de la pizarra, quién manda y quién tira, y sin cambios automáticos. */
  tweak?: Tweak;
  takers?: Record<TakerId, PlayerId>;
  manual?: true;
}

export type PlayStyle = 'presion' | 'cierre' | 'contra' | 'posesion' | 'directo' | 'bandas' | 'equilibrio';
export type Difficulty = 'auto' | 'facil' | 'normal' | 'dificil' | 'leyenda';

export interface TeamMatchState {
  style?: PlayStyle;
  clubId: ClubId;
  formation: Formation;
  mentality: Mentality;
  pressing: Percent;
  goals: number;
  substitutionsLeft: number;
  bench: MatchPlayer[];
  /** Los que ya salieron, para el resumen. */
  replaced: MatchPlayer[];
  tweak?: Tweak;
  takers?: Record<TakerId, PlayerId>;
  /** Los cambios los pide el DT; `orders`, los que esperan a que se pare el juego. */
  manual?: true;
  orders?: { outId: PlayerId; inId: PlayerId }[];
  stats: {
    shots: number;
    shotsOnTarget: number;
    xg: number;
    possessionSeconds: number;
    passes: number;
    passesCompleted: number;
    fouls: number;
    corners: number;
  };
}

/** Por qué te cambia el DT: juegas mal, estás cansado o te reserva. */
export type HookReason = 'nota' | 'cansancio' | 'rotacion' | /** Tu último partido: el estadio en pie. */ 'despedida';
export interface MatchEvent {
  minute: number;
  type: 'gol' | 'amarilla' | 'roja' | 'lesion' | 'cambio' | 'parada' | 'poste' | 'tiro' | 'falta' | 'fuera-de-juego' | 'rina' | /** `side` es quien la aprovecha. */ 'ventaja';
  /** Gol: rematado en el aire. */
  how?: AirMove;
  side: Side;
  playerId: PlayerId | null;
  /** Cambio: quién se va. */
  outId?: PlayerId;
  /** Cambio: por qué te saca el DT. */
  why?: HookReason;
  /** Falta sin tarjeta: el árbitro para el juego y avisa. */
  warn?: true;
  /** Cambio obligado por una lesión. */
  hurt?: boolean;
  /** Fuera de juego: dónde estaba la línea al salir el pase, cuántos metros sobraban y hace cuántos segundos. */
  offside?: { line: number; by: number; ago: number; still?: OffsideStill };
  /** Gol: quién dio el pase. */
  assistId?: PlayerId;
  /** Riña: con quién se encara y quiénes se meten. */
  against?: PlayerId;
  others?: PlayerId[];
  /** Roja por segunda amarilla. */
  second?: boolean;
}

/** Serializable y sin referencias cruzadas: el dueño del balón es un id, no un objeto. */
/** `auto`: al mejor situado; `sueltos`: solo con balones sueltos y altos; `manual`: solo con el botón. */
export type SwitchMode = 'auto' | 'sueltos' | 'manual';
/** Reparto de las teclas en el ordenador. */
export type KeyLayout = 'wasd' | 'flechas' | 'clasico';
export interface MatchState {
  id: string;
  competitionId: CompetitionId;
  /** Semilla propia: mismo seed + mismas entradas = mismo partido. */
  seed: number;
  rngStep: number;
  tick: number;
  halfSeconds: number;
  half: 1 | 2;
  /** Segundos jugados de la parte actual. */
  clock: number;
  /** Minutos que se añaden a esta parte; hasta cumplirse los 45, sin decidir. */
  added?: number | null;
  /** Segundos que faltan para salir de una fase parada. */
  phaseTimer: number;
  kickoffSide: Side;
  /** Quien saca no puede ser atacado hasta que juega el balón o pasan estos segundos. */
  ownerImmune: number;
  /** Obligación de la IA al ejecutar un saque. */
  forcedKick: 'centro' | 'tiro' | null;
  /** Tiro en vuelo: el portero solo tira el dado una vez por tiro. */
  shot: { shooterId: PlayerId; side: Side; xg: number; how?: AirMove; keeperActed: boolean; reaction: number; /** Lo que le resta al portero para pararlo. */ tricky?: number; /** Penalti: a dónde se lanza el portero, ya elegido, y cuánto le vale. */ dive?: { y: number; high: boolean; save: number } } | null;
  /** Pase en vuelo. */
  pass: { /** Qué clase de pase es. */ kind?: string; fromId: PlayerId; toId: PlayerId | null; side: Side; age: number; offside: PlayerId[]; /** Dónde estaba la línea y cuánto la pasaba cada uno de `offside`. */ line?: number; ahead?: number[]; still?: OffsideStill } | null;
  /** Partido caliente: derbi, clásico o cuentas pendientes. */
  spicy?: boolean;
  /** Quién pita y cómo. */
  referee?: { style: RefereeStyle; who: number };
  /** Falta sin pitar: si se pierde el balón antes de que venza, se vuelve a ella. */
  advantage?: { side: Side; byId: PlayerId; at: Vec2; left: number; card: 'amarilla' | null } | null;
  /** Amarillas de una ventaja, a la espera de que se pare el juego. */
  owed?: PlayerId[];
  /** Acaba de fallar una clara: la cámara se queda con esta persona. */
  rueId?: PlayerId | null;
  /** Tu partido apuntado, en la carrera. */
  track?: UserTrack;
  /** Tus jugadas encadenadas. */
  flow?: Flow;
  /** De qué va el partido. */
  plot?: PlotLive;
  /** Llevas el brazalete. */
  captain?: CaptainState;
  /** Lo que dijiste al descanso y los goles y asistencias que llevabas. */
  said?: { id: HalftimeId; from: number; /** Cayó mal. */ bad?: true };
  /** La charla del entrenador y cómo cayó; `who`: a quién le habló a solas. */
  speech?: { id: SpeechId; side: Side; good: boolean; who?: PlayerId };
  /** Se señala el fuera de juego. */
  offside?: boolean;
  /** Saque del que no puede haber fuera de juego; se borra al tocar. */
  restart?: boolean;
  /** Dificultad: cuánto muerde el rival. */
  bite?: { side: Side; rate: number; gloves?: number };
  /** Balón parado: ya están todos colocados y solo falta el silbato. */
  staged?: boolean;
  /** Partido rápido: jugador elegido a mano y cuánto dura la elección. */
  switched?: Partial<Record<Side, { left: number; since: number; glide: number; behind: number; about: string }>>;
  /** Partido rápido: cuándo cambia solo de jugador. Sin él, siempre. */
  switching?: SwitchMode;
  /** Córner que saca una persona: el punto del campo al que apunta. */
  cornerAim?: Vec2 | null;
  /** Saque pendiente: quien saca no puede conducir; tiene que pasarla o tirar. */
  takerId?: PlayerId | null;
  /** El portero la acaba de soltar de las manos: por un instante ningún rival la toca. */
  handOff?: { side: Side; left: number } | null;
  /** Penalti en marcha: tirador y portero eligen a escondidas y nadie se mueve hasta el golpeo. */
  penalty?: Penalty | null;
  /** Quien acaba de sacar no la vuelve a tocar hasta que la toque otro. */
  barredId?: PlayerId | null;
  /** Saque de meta: hasta que sale el balón, en esa área solo está quien saca. */
  goalKick?: Side | null;
  /** Los que forman la barrera hasta que sale el balón. */
  wall?: PlayerId[];
  /** Último pase completado, para dar la asistencia. */
  lastPasser: { fromId: PlayerId; toId: PlayerId; clock: number } | null;
  /** Solo en ejercicios: quienes no se mueven del sitio. */
  still?: PlayerId[];
  userId: PlayerId | null;
  /** Jugadas que lleva tu jugador. */
  friendId?: string | null;
  /** Con quien te entiendes de memoria. */
  partner?: { id: PlayerId; level: number };
  perks?: SkillId[];
  /** 0–100: cuánto te buscan los compañeros. */
  userTrust: Percent;
  /** Segundos que dura la petición de balón. */
  callForBall: number;
  /** Lo último que pediste con C sin balón. */
  help?: { side: Side; left: number; kind: 'presion' | 'hueco' };
  phase: 'saque-centro' | 'en-juego' | 'balon-parado' | 'gol' | 'descanso' | 'final';
  setPiece: { type: 'banda' | 'corner' | 'puerta' | 'falta' | 'penalti'; side: Side; at: Vec2 } | null;
  pitch: PitchSpec;
  ball: BallState;
  ballOwnerId: PlayerId | null;
  lastTouchId: PlayerId | null;
  /** Tu jugador mientras está en el campo; nunca otro. */
  controlledPlayerId: PlayerId | null;
  /** Partido rápido: lados que lleva una persona, y a quién mueve la segunda. */
  humans?: Side[];
  /** Un DT lo mira desde la banda. */
  watched?: true;
  secondPlayerId?: PlayerId | null;
  /** Receptor previsto y riesgo 0–1 de la línea de pase, para el indicador de la UI. */
  passTarget: { playerId: PlayerId; risk: number; /** Tramo de la barra que sale perfecto. */ sweet: [from: number, to: number] } | null;
  players: MatchPlayer[];
  teams: Record<Side, TeamMatchState>;
  /** Lo que piensa el DT de ti; falta si no puede cambiarte. */
  coach?: { trust: Percent; restAt: number | null; farewell?: number; warned?: { why: HookReason; at: number } };
  events: MatchEvent[];
}

export interface KitColors { primary: string; secondary: string; pattern: 'liso' | 'rayas' | 'franja' | 'mitades'; text: string }
/** Lo que cuelga y enciende la grada local. */
export interface Support { banners: string[]; /** Letras del mosaico gigante. */ mosaic: string | null; flares: boolean }
/** Lo que el render necesita saber además del estado. */
/** Foto exacta del campo al salir un pase con alguien adelantado. `last`: el defensa que marca la línea; null si la marca el balón o el medio campo. */
export interface OffsideStill { last: PlayerId | null; ball: Vec2; spots: { id: PlayerId; x: number; y: number; facing: number }[] }

export interface MatchVisuals {
  kits: Record<Side, KitColors>;
  /** Los colores chocaban: el visitante juega con la segunda camiseta. */
  change?: true;
  keepers: Record<Side, KitColors>;
  stadium: 'barrio' | 'modesto' | 'grande';
  /** Campo pequeño de la etapa juvenil: manda sobre el decorado del estadio. */
  ground?: 'calle' | 'colegio' | 'parque' | 'solar' | 'poli';
  boards: string[];
  light: 'dia' | 'tarde' | 'noche';
  weather: 'seco' | 'lluvia' | 'nieve';
  support?: Support;
  /** Campo de práctica: solo se usa esta mitad. */
  half?: 1 | -1;
}

/** Lo ÚNICO que entra al motor cada tick; teclado, mando y táctil producen esto. */
export interface MatchInput {
  move: Vec2;
  sprint: boolean;
  shield: boolean;
  /** Mantener la presión: tu jugador va a por el balón y mete el pie en cuanto llega. */
  press?: boolean;
  /** Potencia del pase que estás cargando, para enseñar a quién va. */
  passCharge?: number;
  /** Y del pase al espacio. */
  throughCharge?: number;
  /** Barra de tiro mientras vas a por un balón suelto. */
  shotCharge?: number;
  /** Lo mismo con el balón alto. */
  loftCharge?: number;
  command:
    | null
    /** Balón alto: vaselina, centro o cambio de juego según dónde estés. */
    | { type: 'elevado'; power?: number }
    | { type: 'pase'; kind: 'raso' | 'filtrado' | 'seguridad' | 'cambio-banda' | 'centro'; power: number }
    | { type: 'tiro'; power: number; curl: number; /** Toque corto: sale ya y suave, tiro o pase según dónde estés. */ tap?: true }
    /** Con el balón suelto: ve a por él y remata de primeras, de cabeza si viene por alto, hacia donde apuntes. */
    | { type: 'cabezazo'; power: number }
    | { type: 'regate'; long: boolean }
    | { type: 'entrada' } | { type: 'barrida' } | { type: 'pedir-balon' }
    /** Llevando al equipo, pasa a otro jugador; en la carrera, pide ayuda o el balón al hueco. */
    | { type: 'cambiar' }
    | { type: 'mentalidad'; value: Mentality }
    | { type: 'sustitucion'; outId: PlayerId; inId: PlayerId };
}
