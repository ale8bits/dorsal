import type { KeyLayout } from '../types/index.ts';

/** Los textos del juego nombran las teclas clásicas; aquí se traducen a las que estén puestas. */
export const LABELS: Record<KeyLayout, Record<string, string>> = {
  wasd: { Espacio: 'K', K: 'L', L: 'I', I: 'J', J: 'U', C: 'O', E: 'H', Mayús: 'Mayús o Espacio' },
  flechas: { Espacio: 'S', K: 'D', L: 'W', I: 'A', J: 'E', C: 'C', E: 'F', Mayús: 'Mayús o Espacio' },
  clasico: {},
};
export const LAYOUT_NAMES: [KeyLayout, string, string][] = [
  ['wasd', 'WASD + JKL', 'La izquierda mueve y la derecha juega: índice, corazón y anular descansan en J, K y L, y el pulgar izquierdo corre.'],
  ['flechas', 'Flechas + ASD', 'Al revés: la derecha mueve con las flechas y la izquierda juega con A, S, D y W.'],
  ['clasico', 'Como antes', 'Las teclas de las versiones anteriores: Espacio pasa y K tira.'],
];
let current: KeyLayout = 'wasd';
export const useLayout = (layout: KeyLayout): void => { current = layout; };
export const layout = (): KeyLayout => current;

/** De una sola pasada: si no, K pasaría a L y luego L a I. */
export function keyText(text: string, to: KeyLayout = current): string {
  const words = to === 'flechas' ? text.replace(/WASD elige/g, 'Flechas: elige').replace(/^WASD/, 'Flechas').replace(/WASD/g, 'las flechas').replace(/W o S/g, '↑ o ↓') : text;
  return words.replace(/(?<![\p{L}\d])(Espacio|Mayús|[JKLICE])(?![\p{L}\d])/gu, (k) => LABELS[to][k] ?? k);
}

const ROWS = ['QWERTYUIO', 'ASDFGHJKL', 'ZXCVBNM'];
/** Dibujo del teclado: qué hace cada tecla y con qué mano. */
export function keyboard(): string {
  const act: Record<string, string> = { Q: 'Ayuda' };
  for (const [key, name] of [['Espacio', 'Pase'], ['K', 'Tiro'], ['L', 'Filtrado'], ['I', 'Elevado'], ['J', 'Regate'], ['C', 'Cubrir'], ['E', 'Efecto'], ['Mayús', 'Correr']] as const) act[key === 'Mayús' && current !== 'clasico' ? 'Espacio' : keyText(key)] = name;
  act['Mayús'] = 'Correr';
  const arrows = current === 'flechas';
  const cap = (k: string) => {
    const move = !arrows && 'WASD'.includes(k);
    return `<i class="${move ? 'move' : act[k] ? `act ${['Pase', 'Tiro', 'Filtrado', 'Elevado'].includes(act[k]) ? 'main' : ''}` : ''}"><b>${k}</b>${move ? { W: '↑', A: '←', S: '↓', D: '→' }[k] : act[k] ?? ''}</i>`;
  };
  return `<div class="keymap" aria-hidden="true">${ROWS.map((r) => `<div>${[...r].map(cap).join('')}</div>`).join('')}<div>${act['Mayús'] ? `<i class="act"><b>Mayús</b>${act['Mayús']}</i>` : ''}<i class="space act"><b>Espacio</b>${act['Espacio'] ?? ''}</i>${arrows ? '<i class="move wide"><b>← ↑ ↓ →</b>Moverse</i>' : ''}</div></div>`;
}
