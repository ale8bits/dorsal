import type { HalftimeView } from '../app/halftime.ts';
import { esc } from './kit.ts';

/** El vestuario: la escena va en el lienzo; lo que se dice y tus respuestas, encima. */
export const lockerRoom = (): string => `<div class="dealroom locker" aria-live="polite"><canvas id="locker-stage" aria-hidden="true"></canvas>
  <button class="btn" id="deal-skip" data-talk="saltar">Volver al campo</button>
  <section class="speech"><b id="deal-who"></b><p id="deal-text"></p><div id="deal-choices"></div><small id="deal-next">Toca para seguir ▸</small></section></div>`;
export const replies = (options: HalftimeView['options']): string => `<div class="opts">${options.map((o, i) => `<button class="btn${o.fresh ? ' is-new' : ''}" data-talk="${i}"><span>${o.fresh ? '<em class="fresh">NUEVA</em> ' : ''}${esc(o.label)}</span><small>${esc(o.sub)}</small></button>`).join('')}</div>`;
