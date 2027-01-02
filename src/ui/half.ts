import type { BreakView } from '../app/half.ts';
import { scoreline, statsTable, type Hud } from './hud.ts';
import { btn, esc } from './kit.ts';

/** Entre los dos tiempos: resultado, qué ha pasado y qué haces antes de volver. */
export function breakPanel(h: Hud, v: BreakView): string {
  const list = v.events.map((e) => `<li class="${e.side}"><b>${e.minute}'</b><span>${e.icon} ${esc(e.who)}${e.other ? `<small>de ${esc(e.other)}</small>` : ''}</span></li>`).join('');
  const star = (p: BreakView['best'][number]) => `<p class="${p.side}"><span>${esc(p.name)}</span><em class="pill">${p.rating}</em></p>`;
  const [main, more] = v.boss
    ? v.talk ? [btn('half-talk', 'Entrar al vestuario', { tone: 'go' }), btn('half-bench', 'Cambios y pizarra') + btn('half-go', 'Segundo tiempo')] : [btn('half-go', 'Segundo tiempo', { tone: 'go' }), btn('half-bench', 'Cambios y pizarra')]
    : v.talk ? [btn('half-talk', 'Al vestuario', { tone: 'go' }), btn('half-go', 'Segundo tiempo')] : [btn('half-go', 'Segundo tiempo', { tone: 'go' }), ''];
  return `<div class="modal stop"><section class="stopbox interval" role="dialog" aria-modal="true" aria-label="Descanso">${scoreline(h, 'Descanso')}
    <div class="half-what"><h3>Primer tiempo</h3><ul>${list || '<li class="none">Sin goles ni tarjetas.</li>'}</ul><h3>Los mejores</h3><div class="half-best">${v.best.map(star).join('')}</div>
      ${v.mine ? `<p class="half-me">Tú: nota <b>${v.mine.rating}</b> · energía <b>${v.mine.energy} %</b></p>` : ''}${v.tags ? `<p class="half-me ${v.good ? 'up' : 'dn'}">${v.good ? 'La charla gustó.' : 'La charla no gustó.'} ${esc(v.tags)}</p>` : ''}</div>
    <div class="stopbody">${statsTable(h)}</div><nav class="half-do">${main}${more}</nav></section></div>`;
}
