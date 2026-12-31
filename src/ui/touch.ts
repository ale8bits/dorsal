import { keyText } from './keys.ts';

/** En pantalla táctil, las instrucciones hablan de botones y no de teclas. */
const coarse = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const WORDS: [RegExp, string][] = [
  [/K remata/g, 'A remata'], [/WASD elige/g, 'Palanca: elige'], [/WASD para moverte|WASD conducir/g, 'Palanca para moverte'], [/con WASD/g, 'con la palanca'], [/W o S (para elegir|eligen) palo/g, 'Palanca arriba o abajo para elegir palo'], [/W o S para elegir tu lado/g, 'Palanca arriba o abajo para elegir tu lado'], [/W o S para moverte/g, 'Palanca para moverte'],
  [/Mantén Mayús para correr/g, 'Lleva la palanca más allá del borde para correr'], [/Mayús (para )?correr/g, 'al borde, corres'], [/ · Mayús\+J autopase/g, ''], [/ · E con efecto/g, ''],
  [/Pulsa Espacio para pedirla/g, 'Toca B para pedirla'], [/pulsa Espacio para pasársela/g, 'toca B'], [/pulsa Espacio para robar/g, 'mantén B para robársela'],
  [/pulsa J\b/g, 'desliza el pulgar derecho'], [/\bJ\b/g, 'Deslizar'], [/\bK\b/g, 'A'], [/\bL\b/g, 'B a tope'], [/\bI\b/g, 'C'], [/\bQ\b/g, 'C'], [/Espacio/g, 'B'],
];
export const isCoarse = coarse;
export const hint = (text: string): string => (coarse() ? WORDS.reduce((t, [from, to]) => t.replace(from, to), text) : keyText(text));
export const TOUCH_KEYS: [string, string][] = [['Palanca', 'Moverse · Al borde, correr'], ['B', 'Pase: más tiempo, más fuerte y más lejos · Sin balón: mantener presiona, o pedirla'], ['A', 'Tiro; mantener da fuerza y un toque la suelta al momento, más suave (tiro o pase, según dónde estés) · Balón suelto o por arriba: carga y remata al llegar; con la palanca hacia tu campo, de chilena · Si lo tiene el rival: barrida'], ['C', 'Elevado: más tiempo, más lejos; vaselina, centro o cambio de juego · Sin balón: si lo tiene el rival, un compañero sube a robar contigo; si lo tienen los tuyos, la pides al hueco · Si llevas al equipo, cambia de jugador'], ['A, B y C', 'Miran a dónde apuntas: a portería, los tres tiran; a tu gente, los tres pasan'], ['Penalti', 'Palanca: a dónde · A tiro, C picado, B raso; mantener da fuerza · De portero, la palanca elige tu lado'], ['Tu córner', 'Palanca: dónde cae · C centro, B raso, A con rosca'], ['Deslizar', 'A la derecha: regate · Corriendo: toque largo'], ['Dejar el dedo', 'A la derecha: cubrir el balón']];
