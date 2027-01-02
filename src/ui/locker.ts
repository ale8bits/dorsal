import type { LockerScript } from '../app/halftime.ts';
import { esc } from './kit.ts';

/** El vestuario: la escena va en el lienzo; lo que se dice y tus respuestas, encima. */
export const lockerRoom = (exit: string): string => `<div class="dealroom locker" aria-live="polite"><canvas id="locker-stage" aria-hidden="true"></canvas>
  <button class="btn" id="deal-skip" data-talk="saltar">${esc(exit)}</button>
  <section class="speech"><b id="deal-who"></b><p id="deal-text"></p><em id="deal-tags"></em><div id="deal-choices"></div><small id="deal-next">Toca para seguir ▸</small></section></div>`;
export const replies = (options: LockerScript['options']): string => `<div class="opts">${options.map((o, i) => `<button class="btn${o.fresh ? ' is-new' : ''}" data-talk="${i}"><span>${o.fresh ? '<em class="fresh">NUEVA</em> ' : ''}${esc(o.label)}</span><small>${esc(o.sub)}</small></button>`).join('')}</div>`;
