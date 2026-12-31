import type { KeyLayout } from '../types/index.ts';

export type ButtonName = 'pass' | 'shoot' | 'through' | 'cross' | 'sprint' | 'shield' | 'curl' | 'skill' | 'switch';
export interface Scheme { keys: Record<string, ButtonName>; move: [left: string[], right: string[], up: string[], down: string[]]; pad: boolean; mentality: boolean }

const WASD: Scheme['move'] = [['KeyA'], ['KeyD'], ['KeyW'], ['KeyS']];
const ARROWS: Scheme['move'] = [['ArrowLeft'], ['ArrowRight'], ['ArrowUp'], ['ArrowDown']];
const BOTH: Scheme['move'] = [['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight'], ['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']];
const solo = (keys: Scheme['keys'], move: Scheme['move']): Scheme => ({ keys, move, pad: true, mentality: true });

/**
 * Una mano mueve y la otra juega. Las cuatro acciones de siempre forman el rombo de un mando (abajo pase, derecha tiro,
 * izquierda elevado, arriba filtrado) bajo índice, corazón y anular. Correr, que se mantiene, va al pulgar y no al meñique.
 */
export const LAYOUTS: Record<KeyLayout, Scheme> = {
  wasd: solo({ KeyK: 'pass', KeyL: 'shoot', KeyJ: 'cross', KeyI: 'through', KeyU: 'skill', KeyO: 'shield', KeyH: 'curl', KeyQ: 'switch', Space: 'sprint', ShiftLeft: 'sprint', ShiftRight: 'sprint' }, BOTH),
  flechas: solo({ KeyS: 'pass', KeyD: 'shoot', KeyA: 'cross', KeyW: 'through', KeyE: 'skill', KeyC: 'shield', KeyF: 'curl', KeyQ: 'switch', Space: 'sprint', ShiftLeft: 'sprint', ShiftRight: 'sprint' }, ARROWS),
  clasico: solo({ Space: 'pass', KeyK: 'shoot', KeyI: 'cross', KeyL: 'through', KeyJ: 'skill', KeyF: 'skill', KeyC: 'shield', KeyE: 'curl', KeyQ: 'switch', ShiftLeft: 'sprint', ShiftRight: 'sprint' }, BOTH),
};
/** Dos en el mismo teclado: cada uno en su mitad, con el mismo rombo o lo más parecido que cabe. */
export const LEFT_HALF: Scheme = { keys: { KeyF: 'pass', KeyG: 'shoot', KeyR: 'through', KeyT: 'cross', KeyV: 'skill', KeyB: 'shield', KeyC: 'curl', KeyQ: 'switch', Space: 'sprint', ShiftLeft: 'sprint' }, move: WASD, pad: false, mentality: false };
export const RIGHT_HALF: Scheme = { keys: { KeyK: 'pass', KeyL: 'shoot', KeyI: 'through', KeyJ: 'cross', KeyO: 'skill', Comma: 'shield', KeyN: 'curl', KeyU: 'switch', KeyM: 'sprint', ShiftRight: 'sprint' }, move: ARROWS, pad: true, mentality: false };
