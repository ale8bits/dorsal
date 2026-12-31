import { hint, isCoarse } from './touch.ts';
import type { shootoutView } from '../app/live.ts';
import { btn, crest, esc } from './kit.ts';

type View = ReturnType<typeof shootoutView>;
const row = (v: View, i: 0 | 1): string => { const t = v.teams[i]; return `${crest(t.club, 26)}<b>${esc(t.club.short)}</b><span class="dots">${t.dots.map((d) => `<i class="${d}"></i>`).join('')}</span><strong>${t.goals}</strong>`; };
const board = (v: View): string => `<div class="${v.turn === 0 ? 'now' : ''}">${row(v, 0)}</div><div class="${v.turn === 1 ? 'now' : ''}">${row(v, 1)}</div><p>${esc(v.taker)}</p>`;
const help = (v: View): string => (!v.duel ? hint(v.hint) : isCoarse() ? 'Quien tira apunta con la palanca y mantiene A, B o C · El portero elige lado con la suya' : v.hint);
export const shootoutShell = (v: View, touch: string): string => `<div class="match drill pens-stage"><canvas id="pitch" aria-label="Tanda de penaltis"></canvas>
  <div class="task pens" id="p-board">${board(v)}</div>${v.linked ? '' : '<button class="pausebtn wide" data-cmd="pens-skip">Simular tanda</button>'}
  <p id="h-hint">${esc(help(v))}</p><div id="banner"></div><div id="overlay"></div>${touch}</div>`;
export function updateShootout(v: View): void {
  document.getElementById('p-board')!.innerHTML = board(v);
  document.getElementById('h-hint')!.textContent = help(v);
}
export const shootoutEnd = (v: View): string => `<div class="modal"><section class="panel drama"><h2>${v.duel ? `Gana ${esc(v.winner)}` : v.won ? '¡Ganáis la tanda!' : 'Se escapa en los penaltis'}</h2><p class="final">${esc(v.teams[0].club.name)} <b>${v.teams[0].goals} – ${v.teams[1].goals}</b> ${esc(v.teams[1].club.name)}</p>${btn('settle', 'Al vestuario', { tone: 'go big' })}</section></div>`;
