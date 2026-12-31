import type { DramaEffects } from '../types/index.ts';
import { btn, esc } from './kit.ts';

export interface Reply { label: string; line: string; effects: DramaEffects }
/** Marco de la gala y de las celebraciones: el escenario va en el lienzo y los diálogos encima. */
export const gala = (): string => `<main class="gala" aria-live="polite"><canvas id="gala-stage" aria-hidden="true"></canvas>
  <div class="gala-skip"><button class="btn" id="gala-peak">Ir al Balón de Oro</button>${btn('moment', 'Saltar')}</div>
  <section class="speech"><b id="gala-who"></b><p id="gala-text"></p><div class="replies" id="gala-replies"></div><small id="gala-next">Toca para seguir ▸</small></section></main>`;
export const replies = (b: { replies?: readonly Reply[] }): string => (b.replies ?? []).map((r, i) => `<button class="btn" data-reply="${i}"><span>${esc(r.label)}</span></button>`).join('');
