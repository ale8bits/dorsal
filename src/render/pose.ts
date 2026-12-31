import type { Celebration, Gesture, MatchPlayer } from '../types/index.ts';

/** Postura que manda sobre la de correr. Ángulos en radianes; [brazo de atrás, brazo de delante]. */
export interface Shape {
  arms?: [number, number];
  elbows?: [number, number];
  /** [muslo de atrás, muslo de delante, rodilla de atrás, rodilla de delante]. */
  legs?: [number, number, number, number];
  tilt?: number;
  /** Giro completo sobre la cintura. */
  flip?: number;
  /** Píxeles hacia arriba; negativo se agacha. */
  rise?: number;
  /** Ancho aparente, para girar sobre sí mismo. */
  turn?: number;
  heart?: boolean;
  headDown?: boolean;
  /** Tumbado de lado. */
  lie?: boolean;
  /** Dónde lleva el balón entre las manos, en píxeles del muñeco. */
  grip?: [x: number, y: number];
}
/** Balón contra el pecho, con un brazo por debajo y el otro por delante. */
const HUG: Shape = { arms: [-0.85, 0.5], elbows: [-0.65, -1.75], grip: [2.9, -11.9] };
/** Las dos manos arriba, detrás del balón. */
const REACH: Shape = { arms: [-2.3, -2.6], elbows: [-0.15, 0], grip: [6.6, -21.2] };
const KNEEL: [number, number, number, number] = [0.1, -0.15, 1.5, 1.5];
const T: [number, number] = [1.5, -1.5];
const ON_HEAD: Shape = { arms: [2.2, -2.2], elbows: [1.5, -1.5] };

const DANCES: Record<Celebration, (t: number) => Shape> = {
  brazos: (t) => ({ arms: [Math.PI - 0.35 + Math.sin(t * 9) * 0.2, Math.PI + 0.35 + Math.sin(t * 9) * 0.2], elbows: [0, 0], rise: Math.abs(Math.sin(t * 7)) * 4 }),
  rodillas: () => ({ arms: [1.9, -1.9], elbows: [0.2, -0.2], legs: KNEEL, rise: -2.8, tilt: -0.22 }),
  avion: (t) => ({ arms: T, elbows: [0, 0], tilt: Math.sin(t * 3.2) * 0.32 }),
  salto: (t) => {
    const k = (t * 0.75) % 1;
    if (k < 0.4) return { arms: [2.6, -2.6], elbows: [0, 0], rise: Math.sin(k / 0.4 * Math.PI) * 9, turn: Math.cos(k / 0.4 * Math.PI * 2) };
    return { arms: [0.75, -0.75], elbows: [0, 0], legs: [0.32, -0.32, 0, 0], rise: -0.5 };
  },
  baile: (t) => { const s = Math.sin(t * 8); return { arms: [1.2 + s, -1.2 + s], elbows: [1.1, -1.1], tilt: s * 0.13, legs: [s * 0.35, s * 0.35 - 0.1, 0.2 + s * 0.2, 0.2 - s * 0.2], rise: Math.abs(s) * 1.4 }; },
  corazon: (t) => ({ arms: [2.5, -2.5], elbows: [0.9, -0.9], heart: true, rise: Math.abs(Math.sin(t * 3)) * 1 }),
  calma: (t) => { const s = Math.sin(t * 4) * 0.22; return { arms: [1.1 + s, -1.1 - s], elbows: [0.35, -0.35], legs: [0.16, -0.16, 0, 0] }; },
  robot: (t) => { const k = Math.floor(t * 3) % 4; return { arms: k % 2 ? [0.1, -1.55] : [1.55, -0.1], elbows: k < 2 ? [1.55, -1.55] : [-1.55, 1.55], tilt: k > 1 ? 0.08 : -0.08 }; },
  voltereta: (t) => { const k = (t * 0.8) % 1; return k < 0.55 ? { flip: -k / 0.55 * Math.PI * 2, rise: Math.sin(k / 0.55 * Math.PI) * 11, legs: [-1.2, -1.2, 1.6, 1.6], arms: [-1, -1] } : { arms: [2.4, -2.4], elbows: [0, 0] }; },
};
export const CELEBRATION_ORDER = Object.keys(DANCES) as Celebration[];

const GESTURES: Record<Gesture, (t: number, run: number) => Shape> = {
  cruzado: (t) => ({ arms: [-0.55, 0.45], elbows: [-1.75, -1.95 + Math.sin(t * 1.4) * 0.05], tilt: -0.07, legs: [0.05, -0.05, 0, 0] }),
  // Mira la hora y mueve el pie.
  reloj: (t) => (t % 3.4 < 2 ? { arms: [0.12, -0.95], elbows: [0, -1.35], headDown: true, legs: [0, -0.1 - Math.max(0, Math.sin(t * 11)) * 0.18, 0, 0.1] } : { arms: [0.6, -0.5], elbows: [-1.3, 1.2], legs: [0, -0.1 - Math.max(0, Math.sin(t * 11)) * 0.18, 0, 0.1] }),
  golpe: (t) => { const k = Math.max(0, Math.sin(t * 7)); return { arms: [-0.5, -1.9 + (1 - k) * 1.2], elbows: [-0.6, -0.5], tilt: 0.2 + (1 - k) * 0.08 }; },
  piensa: (t) => ({ arms: [-0.5, -0.6], elbows: [-1.5, -2.05 + Math.sin(t * 2) * 0.05], tilt: 0.04, headDown: t % 5 < 2 }),
  mano: (t) => ({ arms: [0.1, -1.35 + Math.sin(t * 9) * 0.1], elbows: [0, -0.1], tilt: 0.08 }),
  tarjeta: () => ({ arms: [0.25, -2.95], elbows: [0, 0], legs: [0.12, -0.12, 0, 0] }),
  tabla: () => ({ arms: [Math.PI - 0.1, Math.PI + 0.1], elbows: [0, 0], legs: [0.12, -0.12, 0, 0] }),
  firme: () => ({ arms: [0.05, -0.75], elbows: [0, 2.2], legs: [0.04, -0.04, 0, 0] }),
  saludo: (t) => ({ arms: [0.1, -1.25 + Math.sin(t * 16) * 0.14], elbows: [0, -0.15] }),
  aplaude: (t) => { const k = Math.abs(Math.sin(t * 9)) * 0.4; return { arms: [-2 + k, -2.1 - k * 0.4], elbows: [-0.4, -0.35] }; },
  palma: (t) => ({ arms: [0.1, -1.9 + Math.sin(t * 10) * 0.12], elbows: [0, -0.35] }),
  cabizbajo: () => ({ headDown: true, arms: [0.08, -0.08], elbows: [0, 0], tilt: 0.05 }),
  lamenta: () => ({ ...ON_HEAD, headDown: true }),
  agradece: (t) => ({ arms: [2.5 + Math.sin(t * 7) * 0.22, -2.5 + Math.sin(t * 7) * 0.22], elbows: [0.2, -0.2] }),
  saltos: (t) => { const k = Math.abs(Math.sin(t * 7)); return { rise: k * 5, legs: [-0.9 * k, -1.1 * k, 1.5 * k, 1.6 * k], arms: [0.5, -0.5], elbows: [-1.3, -1.3] }; },
  cielo: (t) => (t % 1.6 < 0.7 ? { arms: [0.1, -0.7 - Math.sin(t * 14) * 0.5], elbows: [0, 2.3], headDown: true } : { arms: [2.95, -2.95], elbows: [0, 0] }),
  anima: (t) => ({ arms: [2 + Math.sin(t * 11) * 0.6, -2 + Math.sin(t * 11) * 0.6], elbows: [0.4, -0.4], rise: Math.abs(Math.sin(t * 5.5)) * 1.2 }),
  cojea: (t) => ({ headDown: true, tilt: 0.12 + Math.sin(t * 6) * 0.09, arms: [0.3, -0.45], elbows: [-0.2, -0.9], legs: [Math.sin(t * 6) * 0.45, 0.1 - Math.sin(t * 6) * 0.2, 0.1, 0.05] }),
  // De frente, pecho fuera y cabeza adelantada.
  encara: (t) => ({ arms: [0.75, 0.35], elbows: [-0.3, -0.2], tilt: 0.15 + Math.sin(t * 9) * 0.03, legs: [0.3, -0.3, 0.1, 0.1] }),
  empuja: (t) => ({ arms: [-1.5, -1.65], elbows: [Math.sin(t * 12) * 0.15, 0], tilt: 0.26, legs: [0.55, -0.5, 0.1, 0.3] }),
  sujeta: (t) => ({ arms: [1.55, -1.55], elbows: [0.25, -0.25], tilt: Math.sin(t * 7) * 0.06, legs: [0.25, -0.25, 0.1, 0.1] }),
  sentado: (t) => ({ legs: [-1.35, -1.5, 1.4, 1.5], rise: -2.2, arms: [-0.55, -0.75], elbows: [-0.35, -0.45], tilt: 0.1 + Math.sin(t * 2.2) * 0.02 }),
  hundido: () => ({ legs: [-1.35, -1.5, 1.4, 1.5], rise: -2.2, arms: [-1.75, -1.95], elbows: [-1.1, -0.95], tilt: 0.36, headDown: true }),
  estira: (t) => { const k = Math.sin(t * 6); return { legs: [k > 0 ? -1.3 * k : 0, k < 0 ? 1.3 * k : 0, k > 0 ? 1.7 * k : 0, k < 0 ? -1.7 * k : 0], arms: [0.9, -0.9], elbows: [-1.2, -1.2], rise: Math.abs(k) }; },
};

/** El portero con el balón: lo caza, se lo lleva al pecho y, si se ha tirado, cae con él y se levanta. */
function holding(p: MatchPlayer): Shape {
  const left = p.action === 'estirada' ? p.actionLock : 0;
  if (left <= 0) return HUG;
  if (p.save === 'punos') return left > 0.22 ? { ...REACH, rise: 4.5, legs: [0.25, -0.8, 0.9, 1.1] } : { ...HUG, rise: 1 };
  if (p.save === 'bloca') return left > 0.18 ? { arms: [-0.75, -0.9], elbows: [-0.35, -0.35], legs: [0.45, -0.75, 0.9, 0.95], rise: -2, tilt: 0.22, grip: [6.4, -10] } : { ...HUG, legs: [0.25, -0.3, 0.4, 0.4], rise: -0.8 };
  return HUG;
}

/** Volea de costado: carga la pierna, el cuerpo se vence y el golpeo cruza a la altura de la cadera. Se golpea con 0,3 s por delante. */
function volley(left: number): Shape {
  if (left > 0.36) return { legs: [0.25, 1.15, 0.2, 1.5], arms: [1.5, -1.7], elbows: [-0.2, 0.2], tilt: -0.22, rise: 0.6 };
  if (left > 0.2) return { legs: [0.3, -1.75, 0.35, 0.05], arms: [2.1, 1.2], elbows: [-0.2, -0.3], tilt: -0.62, rise: 1.4 };
  if (left > 0.1) return { legs: [0.35, -1.95, 0.5, 0.45], arms: [1.8, 0.8], elbows: [-0.3, -0.4], tilt: -0.42, rise: 0.4 };
  return { legs: [0.2, -0.6, 0.4, 0.6], arms: [1, -0.8], elbows: [-0.4, -0.4], tilt: 0.05, rise: -0.6 };
}
const mix = (a: number, b: number, k: number): number => a + (b - a) * Math.max(0, Math.min(1, k));
/** Chilena: salta de espaldas, tijera en el aire con el cuerpo tumbado, golpe por encima de la cabeza, caída y arriba. Se golpea con 0,92 s por delante. */
function bicycle(left: number): Shape {
  const t = 1.25 - left;
  // Impulso y vuelo: el cuerpo gira hacia atrás mientras sube.
  if (t < 0.33) {
    const k = t / 0.33;
    return { flip: mix(0, -1.75, k), rise: Math.sin(k * Math.PI / 2) * 8.5, legs: k < 0.55 ? [-1.5, 0.35, 1.2, 0.9] : [mix(-1.5, 0.15, (k - 0.55) / 0.45), mix(0.35, -1.55, (k - 0.55) / 0.45), 0.5, mix(0.9, 0, k)], arms: [2.2, -1.6], elbows: [-0.2, 0.2] };
  }
  // Sigue el golpe y cae.
  if (t < 0.62) { const k = (t - 0.33) / 0.29; return { flip: mix(-1.75, -1.6, k), rise: mix(8.5, -5.6, k * k), legs: [mix(0.15, -0.9, k), mix(-1.75, -1.1, k), 0.5, mix(0, 0.9, k)], arms: [2.4, -2.2], elbows: [0, 0] }; }
  if (t < 0.88) return { flip: -1.6, rise: -5.6, legs: [-0.7, -1.05, 1.1, 1.35], arms: [1.9, -1.9], elbows: [0.2, -0.2] };
  const k = (t - 0.88) / 0.37;
  return { flip: mix(-1.6, 0, k), rise: mix(-5.6, -1.6, k), legs: [0.1, -0.9, 1.3, 1.3], arms: [0.9, -0.6], elbows: [-0.5, -0.6] };
}

/** Estirada: impulso, cuerpo entero en el aire, golpe contra el césped, abrazado al balón y arriba por la rodilla. */
function dived(p: MatchPlayer): Shape {
  const d = p.dive!;
  if (d.t < d.air) {
    const k = d.t / d.air;
    return { ...REACH, legs: k < 0.3 ? [-0.2, -1.3, 0.3, 1.6] : [0.35, -0.25, 0.5, 0.15] };
  }
  if (p.actionLock > 0.36) return p.hands ? { ...HUG, legs: [-0.7, -1.1, 1.1, 1.4] } : { arms: [2.7, -2.5], elbows: [0.2, -0.5], legs: [0.25, -0.75, 0.3, 1.1] };
  return p.hands ? { ...HUG, legs: KNEEL, rise: -2.8 } : { legs: KNEEL, rise: -2.8, arms: [0.3, -0.9], tilt: 0.3 };
}

export function shapeOf(p: MatchPlayer, time: number, run: number): Shape | null {
  if (p.action === 'celebra') return DANCES[p.celebration ?? CELEBRATION_ORDER[p.jersey % CELEBRATION_ORDER.length]!](time + p.jersey * 0.13);
  if (p.gesture) return GESTURES[p.gesture](time + p.jersey * 0.17, run);
  if (p.dive && p.action === 'estirada') return dived(p);
  if (p.hands) return holding(p);
  if (p.action === 'cabezazo' && p.actionLock > 0) {
    // Arma el cuello atrás y golpea al bajar.
    const k = 1 - p.actionLock / 0.4;
    const rise = Math.sin(Math.min(1, k * 0.85 + 0.15) * Math.PI) * 9.5;
    // Sube arqueado con los brazos abiertos, da el latigazo con el tronco y cae amortiguando.
    if (k < 0.38) return { rise, tilt: -0.42, legs: [0.95, 0.55, 1.5, 1.35], arms: [2, -2], elbows: [-0.4, 0.4] };
    if (k < 0.75) return { rise, tilt: 0.55, legs: [-0.5, -0.8, 0.3, 0.35], arms: [1.15, 0.7], elbows: [-0.7, -0.6] };
    return { rise, tilt: 0.2, legs: [0.25, -0.35, 0.6, 0.6], arms: [0.9, -0.9], elbows: [-0.5, -0.5] };
  }
  if (p.action === 'volea' && p.actionLock > 0) return volley(p.actionLock);
  if (p.action === 'chilena' && p.actionLock > 0) return bicycle(p.actionLock);
  if (p.action === 'barrera' && p.actionLock > 0) {
    // Manos abajo y juntos; al golpeo, todos arriba.
    if (p.actionLock > 0.7) return { arms: [-0.25, 0.25], elbows: [-0.5, 0.5], legs: [0.05, -0.05, 0, 0], rise: Math.sin(time * 3 + p.jersey) * 0.25 };
    const k = 1 - p.actionLock / 0.7;
    return { arms: [-0.2, 0.2], elbows: [-0.6, 0.6], legs: k < 0.75 ? [0.35, 0.2, 0.7, 0.6] : [0.1, -0.1, 0.3, 0.3], rise: Math.sin(Math.min(1, k / 0.8) * Math.PI) * 7.5 };
  }
  // Entrada de pie: planta un pie y mete la otra pierna al balón.
  if (p.action === 'entrada' && p.actionLock > 0) return { legs: [0.55, -1.05, 0.75, 0.15], arms: [1.3, -1], elbows: [-0.4, -0.3], tilt: -0.16, rise: -1.6 };
  if (p.action === 'pase' && p.save === 'mano' && p.actionLock > 0) {
    // Saque con la mano, por encima del hombro.
    const k = 1 - p.actionLock / 0.36;
    return { arms: [0.7, -3 + k * 2.3], elbows: [0, -0.2], legs: [0.5, -0.5, 0.2, 0.1], tilt: -0.12 + k * 0.32 };
  }
  if (p.action === 'estirada' && p.actionLock > 0) {
    if (p.save === 'bloca') return { arms: [-1.35, -1.35], elbows: [-0.5, -0.5], legs: [0.4, -0.5, 0.7, 0.7], rise: -1.6, tilt: 0.16 };
    if (p.save === 'punos') return { arms: [Math.PI - 0.1, Math.PI + 0.1], elbows: [0, 0], rise: 5, legs: [0.3, -0.7, 0.8, 1] };
    if (p.save === 'pie') return { arms: T, elbows: [0, 0], legs: [0.5, -1.35, 0.9, 0], rise: -2.4, tilt: -0.2 };
    return null;
  }
  if (p.action === 'barrida' && p.actionLock > 0) {
    // Se lanza con una pierna por delante, resbala sentado apoyando la mano y se levanta por la rodilla.
    if (p.actionLock > 0.42) return { rise: -3.4, tilt: -0.92, legs: [-0.15, -0.62, 1.75, 0], arms: [1.35, -1.7], elbows: [0.1, -0.5] };
    if (p.actionLock > 0.18) return { rise: -2.8, tilt: 0.2, legs: [0.15, -1.35, 1.5, 1.35], arms: [0.5, -0.3], elbows: [-0.2, -0.5] };
    return { rise: -1.2, tilt: 0.25, legs: [0.5, -0.7, 0.8, 0.7], arms: [0.6, -0.6], elbows: [-0.6, -0.6] };
  }
  // Lesionado: en el suelo, encogido y agarrándose la pierna.
  if (p.action === 'suelo' && p.hurt && p.actionLock > 0.3) return { lie: true, legs: [-1.2, -1.75 + Math.sin(time * 7) * 0.12, 1.5, 2], arms: [-0.7, -0.6], elbows: [-0.5, -0.4] };
  if (p.action === 'suelo') return p.actionLock < 0.3 ? { legs: KNEEL, rise: -2.8, arms: [0.3, -0.9], tilt: 0.3 } : null;
  // Cansado y quieto: de pie, con las manos en la cintura. Nada de agacharse.
  if (!p.mood && p.energy < 25 && run < 0.08 && p.action === 'libre') return { arms: [0.8, -0.8], elbows: [-1.45, 1.45], legs: [0.08, -0.08, 0, 0], rise: Math.sin(time * 5) * 0.25 };
  if (p.mood?.kind === 'lanza') { const k = 1 - p.mood.left / 0.36; return { arms: [-3.1 + k * 2, -2.9 + k * 2], elbows: [-0.3 + k * 0.3, -0.3 + k * 0.3], tilt: -0.2 + k * 0.5, legs: [0.4, -0.35, 0.3, 0.1] }; }
  if (!p.mood || p.action === 'barrida' || p.action === 'tiro' || p.action === 'pase') return null;
  switch (p.mood.kind) {
    case 'lamento': return { ...ON_HEAD, headDown: run < 0.4 };
    // Patea el césped, con rabia, y mira al suelo.
    case 'cesped': {
      const k = (time * 1.5) % 1;
      if (p.mood.left < 1) return { ...ON_HEAD, headDown: true };
      return k < 0.35 ? { legs: [0.1, 0.95, 0.1, 1.2], arms: [-0.8, 0.9], elbows: [-0.6, -0.4], tilt: 0.12, headDown: true } : k < 0.6 ? { legs: [0.15, -0.95, 0.1, 0.1], arms: [1.1, -0.9], elbows: [-0.5, -0.5], tilt: -0.12, rise: 0.5 } : { arms: [0.5, -0.5], elbows: [-1.5, -1.5], headDown: true, tilt: 0.1 };
    }
    // De rodillas: manos a la cabeza y golpes al suelo.
    case 'rodillas': return p.mood.left > 2 ? { legs: KNEEL, rise: -2.8, ...ON_HEAD, tilt: -0.12 } : p.mood.left > 0.9 ? { legs: KNEEL, rise: -2.8, arms: [0.2, -1 + Math.abs(Math.sin(time * 9)) * 0.8], elbows: [-0.3, -0.3], tilt: 0.62, headDown: true } : { legs: KNEEL, rise: -2.8, arms: [0.3, -0.3], elbows: [-0.6, -0.6], tilt: 0.2, headDown: true };
    // Trastabilla y se rehace.
    case 'tropieza': { const k = p.mood.left / 0.5; return { tilt: 0.6 * k, arms: [1.6 * k, -1.7 * k], elbows: [-0.2, -0.3], legs: [0.75 * k, -0.85 * k, 0.9, 0.4], rise: -1.4 * k }; }
    case 'protesta': return { arms: [1.35 + Math.sin(time * 11) * 0.25, -1.35 + Math.sin(time * 11) * 0.25], elbows: [0.6, -0.6] };
    case 'aplauso': { const k = Math.abs(Math.sin(time * 11)) * 0.35; return { arms: [-1.9 + k, -1.9 - k], elbows: [-0.3, -0.3] }; }
    case 'pide': return { arms: [0.3, -2.95 + Math.sin(time * 13) * 0.3], elbows: [-0.3, 0] };
    case 'pecho': return p.mood.left > 0.16 ? { arms: [1.5, -1.3], elbows: [-0.5, 0.5], tilt: -0.34, legs: [0.3, -0.4, 0.3, 0.3], rise: 1.5 } : { arms: [0.9, -0.9], elbows: [-0.4, -0.4], tilt: 0.12, legs: [0.2, -0.65, 0.4, 0.5] };
    // Pierna arriba a esperar el balón y abajo con él, amortiguando.
    case 'baja': return p.mood.left > 0.2 ? { arms: [1.35, -1.2], elbows: [-0.4, -0.4], legs: [0.1, -1.35, 0.3, 0.75], tilt: -0.24, rise: 0.4 } : { arms: [0.95, -0.85], elbows: [-0.4, -0.4], legs: [0.2, -0.6, 0.35, 0.5], tilt: 0.05, rise: -0.6 };
    case 'pisa': return { arms: [0.95, -0.8], elbows: [-0.4, -0.4], legs: [0.25, -0.85, 0.35, 0.55], tilt: -0.1, rise: -0.6 };
    case 'banda': return { arms: [-2.75, -3], elbows: [-0.35, -0.25], legs: [0.3, -0.3, 0.15, 0.1], tilt: -0.12, grip: [1.6, -24.6] };
    case 'abatido': return run < 0.3 ? { legs: KNEEL, rise: -2.8, arms: [-0.5, -0.7], tilt: 0.25, headDown: true } : { headDown: true };
  }
}
