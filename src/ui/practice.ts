import type { practicePanel, practiceView } from '../app/practice.ts';
import { btn, esc } from './kit.ts';
import { hint } from './touch.ts';

type Panel = ReturnType<typeof practicePanel>;
type View = ReturnType<typeof practiceView>;
export const practiceShell = (touch: string): string => `<div class="match drill practice"><canvas id="pitch" aria-label="Campo de práctica"></canvas>
  <div class="task"><b id="p-title"></b><p><span id="p-score"></span> <small id="p-streak"></small></p><small id="p-detail"></small></div>
  <div class="tools">${btn('p-panel', 'Opciones')}${btn('p-again', 'Repetir')}<button class="btn" data-cmd="p-slow" id="p-slow" aria-pressed="false">Cámara lenta</button>${btn('p-exit', 'Salir')}</div>
  <p id="h-hint"></p><div id="banner"></div><div id="overlay"></div>${touch}</div>`;
export function updatePractice(v: View, slow: boolean): void {
  const set = (id: string, text: string) => { const el = document.getElementById(id); if (el && el.textContent !== text) el.textContent = text; };
  set('p-title', v.title); set('p-score', v.score); set('p-detail', v.detail); set('h-hint', hint(v.keys));
  set('p-streak', v.streak > 1 ? `racha de ${v.streak}` : v.best > 1 ? `mejor racha: ${v.best}` : '');
  document.getElementById('p-slow')?.setAttribute('aria-pressed', String(slow));
}
const option = (o: { set: string; name: string; on: boolean }): string => `<button class="btn${o.on ? ' on' : ''}" data-cmd="p-set" data-arg="${o.set}" aria-pressed="${o.on}">${esc(o.name)}</button>`;
export const practiceModal = (p: Panel, started: boolean): string => `<div class="menus"><div class="modal"><section class="panel practice-panel" role="dialog" aria-modal="true"><h2>Campo de práctica</h2>
  <div class="modes">${p.modes.map((m) => `<button class="btn${m.on ? ' on' : ''}" data-cmd="p-set" data-arg="mode=${m.id}" aria-pressed="${m.on}">${m.name}</button>`).join('')}</div><p class="about">${esc(p.mode.text)}</p>
  <div class="opts">${p.spots ? `<div class="spots"><span>Desde dónde</span><div>${p.spots.map((o) => `<button class="${o.on ? 'on' : ''}" data-cmd="p-set" data-arg="${o.set}" aria-label="${o.name}" aria-pressed="${o.on}"></button>`).join('')}</div></div>` : ''}
  <div class="rows">${p.rows.map((r) => `<div><span>${r.name}</span><div>${r.options.map(option).join('')}</div></div>`).join('')}</div></div>
  <div class="actions">${btn('p-go', started ? 'Seguir' : 'Al campo', { tone: 'go big' })}${btn('p-exit', 'Salir')}</div></section></div></div>`;
