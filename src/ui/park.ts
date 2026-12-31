import type { parkHud, ParkEnd, ParkView } from '../app/park.ts';
import { btn, esc, portrait } from './kit.ts';

export const parkScreen = (v: ParkView): string => `<main class="park"><header><div><h1>El Parque</h1><p>${v.king ? 'Ya no queda nadie que te gane. El mural de la entrada lleva tu cara.' : 'Una pista, dos porterías y gente que no sabe quién eres.'}</p></div><p class="tally"><b>${v.beaten} de ${v.total}</b><small>${v.wins} ganados · ${v.losses} perdidos</small></p>${btn('park-leave', 'Volver')}</header>
  <p class="notice${v.blocked ? ' off' : ''}">${esc(v.blocked ?? `Un reto por fecha. Cuesta ${v.energy} de energía.`)}</p>
  <div class="ladder">${v.list.map((c) => `<article class="${c.done ? 'done' : c.open ? 'now' : 'shut'}">${c.open ? portrait(c.look, c.kit.primary, c.kit.secondary, 0, 84) : '<span class="who" aria-hidden="true">?</span>'}<div><h2>${esc(c.name)}${c.done ? ' <i>Ganado</i>' : ''}</h2><p>${esc(c.text)}</p>${c.open ? `<p class="rule"><b>${c.versus}</b> ${esc(c.rule)}</p><p class="prize">${esc(c.prize)}</p>` : ''}</div>${c.open ? btn('park-play', c.done ? 'Revancha' : 'Retar', { arg: c.id, tone: c.now ? 'go' : '', off: v.blocked !== null }) : ''}</article>`).join('')}</div></main>`;
export const parkShell = (touch: string): string => `<div class="match drill practice parkmatch"><canvas id="pitch" aria-label="La pista del parque"></canvas>
  <div class="task"><b id="k-score"></b><p><span id="k-clock"></span></p><small id="k-rule"></small></div><div class="tools">${btn('park-quit', 'Rendirse')}</div>
  <p id="h-hint"></p><div id="banner"></div><div id="overlay"></div>${touch}</div>`;
export function updatePark(v: ReturnType<typeof parkHud>): void {
  const set = (id: string, text: string) => { const el = document.getElementById(id); if (el && el.textContent !== text) el.textContent = text; };
  set('k-score', v.score); set('k-clock', v.clock); set('k-rule', v.rule);
  document.querySelector('.parkmatch')?.classList.toggle('hurry', v.hurry);
}
export const parkEnd = (e: ParkEnd): string => `<div class="modal"><section class="panel captain" role="dialog" aria-modal="true"><h2>${e.title}</h2><div class="trio">${portrait(e.look, e.kit.primary, e.kit.secondary, 0, 92)}<b class="big">${e.score}</b></div><p>${esc(e.text)}</p>${e.lines.map((l) => `<p class="prize">${esc(l)}</p>`).join('')}<div class="actions">${btn('park-end', 'Volver al parque', { tone: 'go' })}</div></section></div>`;
