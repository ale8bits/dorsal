import type { AfterView } from '../app/after.ts';
import type { hudView } from '../app/live.ts';
import { statsTable } from './hud.ts';
import { btn, esc } from './kit.ts';

type Hud = ReturnType<typeof hudView>;
const pct = (a: number, b: number): string => (b ? `${Math.round(a / b * 100)} %` : '–');

/** Tu partido: por dónde anduviste, desde dónde tiraste y qué hiciste. */
export function mineBody(v: AfterView): string {
  const t = v.track;
  if (!t) return '';
  const facts: [string, string | number][] = [['Nota', t.rating], ...t.facts, ...(t.keeper ? [] : [['Tiros', t.shots.length] as [string, number]]), ['Balones tocados', t.touches], ['Pases buenos', `${t.completed}/${t.passes} · ${pct(t.completed, t.passes)}`], ...(t.keeper || t.facts.some(([k]) => k === 'Robos') ? [] : [['Robos', t.steals] as [string, number]])];
  return `<div class="my-match"><canvas id="heat" role="img" aria-label="Mapa de tu partido: ${t.shots.length} tiros y las zonas donde más estuviste"></canvas>
  <p class="keys"><span class="zona">Dónde anduviste</span>${([['gol', 'Gol'], ['parada', 'Parada'], ['poste', 'Palo'], ['fuera', 'Fuera']] as const).filter(([k]) => t.shots.some((s) => s.result === k)).map(([k, n]) => `<span class="${k}">${n}</span>`).join('')}<em>Atacas hacia la derecha ▸</em></p>
  <dl class="facts">${facts.map(([n, x]) => `<div><dt>${n}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl></div>`;
}
export const teamsBody = (h: Hud): string => statsTable(h);

/** Final del partido: el mejor, en escena; al lado, los números. */
export const afterPanel = (h: Hud, v: AfterView, title: string): string => `<div class="modal"><section class="panel pause after" role="dialog" aria-modal="true"><h2>${esc(title)}</h2><p class="final">${esc(h.home.name)} <b>${h.score[0]} – ${h.score[1]}</b> ${esc(h.away.name)}</p>
  <div class="two"><figure><canvas id="after-stage" aria-hidden="true"></canvas><figcaption id="after-text"><b>${esc(v.star.name)}</b><strong>${v.star.rating}</strong><span>${esc(v.star.club)} · ${esc(v.star.deeds)}</span></figcaption></figure>
  <div>${v.track ? `<div class="seg" role="group" aria-label="Datos">${btn('end-tab', 'Los equipos', { arg: 'equipos' })}${btn('end-tab', 'Tu partido', { arg: 'mio' })}</div>` : ''}<div id="end-body"></div></div></div>
  <div class="actions">${v.shirt ? btn('shirt', 'Regalar la camiseta') : ''}${btn('settle', 'Al vestuario', { tone: 'go big' })}</div></section></div>`;
