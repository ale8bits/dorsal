import type { DealView } from '../app/bargain.ts';
import { esc } from './kit.ts';

const deal = (what: string, label: string, o: { sub?: string; tone?: string; why?: string | null } = {}): string => `<button class="btn ${o.tone ?? ''}" data-deal="${esc(what)}" ${o.why ? `disabled title="${esc(o.why)}"` : ''}><span>${esc(label)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`;
const rows = (list: DealView['rows']): string => `<table class="terms"><tbody>${list.map((r) => `<tr><td>${r.name}</td><td>${r.was === null ? '' : `<s>${r.was}</s>`}<span class="${r.tone}">${r.now}</span></td></tr>`).join('')}</tbody></table>`;

/** El despacho: la escena va en el lienzo; el diálogo, el contrato y las opciones, encima. */
export const dealRoom = (): string => `<main class="dealroom" aria-live="polite"><canvas id="deal-stage" aria-hidden="true"></canvas>
  <aside id="deal-paper"></aside><button class="btn" id="deal-skip" data-deal="saltar" hidden>Saltar entrada</button>
  <section class="speech"><b id="deal-who"></b><p id="deal-text"></p><div id="deal-choices"></div><small id="deal-next">Toca para seguir ▸</small></section></main>`;

/** Lo pactado hasta ahora, como un contrato sobre la mesa. */
export function contract(v: DealView, open: boolean): string {
  return `<button class="btn" data-deal="papel" aria-expanded="${open}"><span>Contrato</span>${v.alone ? '' : `<small aria-label="Paciencia: ${v.patience} de ${v.total}">${'●'.repeat(v.patience)}${'○'.repeat(v.total - v.patience)}</small>`}</button>${open ? `<div class="paper">${rows(v.rows)}<p>${esc(v.power)} · sin firmar</p></div>` : ''}`;
}
export function choices(v: DealView, group: string): string {
  const close = `${deal('firmar', v.vetoed ? 'Firmar y pagar la cláusula' : 'Firmar', { tone: 'go' })}${deal('irse', 'Levantarme')}`;
  if (v.counter) return `<div class="clock"><i id="deal-time"></i></div>${v.counter.exit ? '' : rows(v.counter.rows)}<div class="opts">${deal('contra|si', 'Acepto', { tone: 'go' })}${deal('contra|no', 'Así no', { sub: 'Gasta paciencia' })}</div>`;
  if (v.last) return `<div class="opts">${close}</div>`;
  const g = v.groups.find((x) => x.name === group);
  if (g) return `<div class="opts">${g.asks.map((a) => deal(`pedir|${a.id}`, a.label, { sub: a.why ?? a.odds, why: a.why })).join('')}${deal('grupo|', 'Volver')}</div>`;
  return `<div class="opts">${v.groups.map((x) => deal(`grupo|${x.name}`, x.name)).join('')}${close}</div>`;
}
