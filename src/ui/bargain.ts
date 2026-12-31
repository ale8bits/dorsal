import { canSit, ownTableView } from '../app/bargain.ts';
import type { CareerState, TransferOffer } from '../types/index.ts';
import { btn, esc } from './kit.ts';

const why = (list: { up: boolean; text: string }[]): string => `<p class="why">${list.map((w) => `<span class="${w.up ? 'up' : 'dn'}">${w.up ? '▲' : '▼'} ${esc(w.text)}</span>`).join('')}</p>`;
const pair = (id: string): string => `${btn('sit', 'Voy yo', { arg: `tu|${id}`, sub: 'Más premio, más riesgo' })}${btn('sit', 'Va mi agente', { arg: `agente|${id}`, sub: 'Acuerdo seguro' })}`;

export const sitButtons = (o: TransferOffer): string => (canSit(o) ? `<div class="sit">${pair(o.id)}</div>` : o.talked ? '<p class="fine">Ya negociada: es su última palabra.</p>' : '');
/** Encima de las ofertas: negociar con tu propio club, y reclamar lo que no cumplió. */
export function ownTable(st: CareerState): string {
  const v = ownTableView(st);
  if (!v) return '';
  return `<section class="panel owntable"><h3>Negociar con ${esc(v.club.name)} <span>${v.power}</span></h3>${why(v.why)}
  ${v.broken ? `<div class="counter"><b>No cumplieron el papel que firmaste.</b><div class="actions">${btn('claim', 'Pedir compensación', { arg: 'dinero', sub: v.claim })}${btn('claim', 'Irme más barato', { arg: 'salida', sub: 'Cláusula a la mitad y sin veto' })}</div></div>` : ''}
  ${v.blocked ? `<p class="fine">${esc(v.blocked)}</p>` : `<div class="actions">${pair('')}</div>`}</section>`;
}
