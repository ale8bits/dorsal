import { plotResultView, plotView } from '../app/plot.ts';
import type { CareerState } from '../types/index.ts';
import { esc } from './kit.ts';

type Fx = { name: string; up: boolean }[];
const chips = (list: Fx): string => list.map((e) => `<i class="${e.up ? 'up' : 'dn'}">${e.up ? '▲' : '▼'} ${esc(e.name)}</i>`).join(' ');

/** Lo primero que se lee de la semana: qué tiene de especial el partido y qué te juegas. */
export function plotCard(st: CareerState): string {
  const x = plotView(st);
  return x ? `<div class="plot"><b>${esc(x.title)}</b><p>${esc(x.text)}</p><p class="mission">🎯 ${esc(x.mission)}</p><p class="stakes"><span>Si sale: ${chips(x.win)}</span><span>Si no: ${chips(x.lose)}</span></p></div>` : '';
}
/** Lo que ya llevas en la mochila para el partido. */
export function packed(st: CareerState): string {
  const x = plotView(st);
  if (!x) return '';
  return `<p class="packed">${x.prep.length ? `<b>Para el partido</b>${x.prep.map((p) => `<span class="${p.fit ? 'fit' : ''}">${esc(p.name)}: ${esc(p.gives)}${p.fit ? ' ×2' : ''}</span>`).join('')}` : 'Lo que hagas aquí se nota en el partido. Hoy hay tres cosas que valen doble y solo te da tiempo a dos: elige.'}</p>`;
}
export function plotResult(st: CareerState): string {
  const x = plotResultView(st);
  return x ? `<div class="plot ${x.done ? 'won' : 'lost'}"><b>${esc(x.title)}</b><p>${esc(x.text)}</p><p class="mission">${x.done ? '✔' : '✘'} ${esc(x.mission)} ${chips(x.effects)}</p><p class="small">${esc(x.prep)}</p></div>` : '';
}
/** En las alineaciones: el último recordatorio. */
export function plotLine(st: CareerState): string {
  const x = plotView(st);
  return x ? `<p class="ref plotline"><b>${esc(x.title)}</b> · 🎯 ${esc(x.mission)}${x.prep.length ? ` · Preparado: ${x.prep.map((p) => `${esc(p.name)}${p.fit ? ' ×2' : ''}`).join(', ')}` : ''}</p>` : '';
}
