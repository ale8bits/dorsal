import { characterView, mateOf } from '../app/character.ts';
import type { CareerState } from '../types/index.ts';
import { bar, esc } from './kit.ts';

/** A quién estás mirando. De la pantalla, no de la partida. */
export const looking = { id: '' };
export function characterCard(st: CareerState, id: string): string {
  const q = mateOf(st, id);
  if (!q) return '';
  const v = characterView(st, q);
  return `<div class="soul"><section><h4>Carácter <span>${esc(v.kind)}</span></h4>${v.traits.map((t) => bar(t.name, t.value)).join('')}</section><section><h4>Relaciones</h4>${v.relations.map((t) => bar(t.name, t.value)).join('')}</section></div>`;
}
