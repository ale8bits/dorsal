import { amount, type Spend } from '../app/purse.ts';
import { esc } from './kit.ts';

const COINS = 12;
/** El mostrador: lo que te llevas, lo que tenías bajando hasta lo que te queda y el sello. */
export const spendCard = (s: Spend): string => `<div class="till ${s.kind}" role="status" aria-label="${esc(`${s.title}. ${s.name}: de ${amount(s.kind, s.from)} a ${amount(s.kind, s.to)}`)}"><section aria-hidden="true">
  <i class="till-icon">${s.icon}</i><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>
  <div class="till-box"><small>${esc(s.name)}</small><b id="till-sum">${amount(s.kind, s.from)}</b><em>${s.to > s.from ? '+' : '−'}${amount(s.kind, Math.abs(s.from - s.to))}</em>${s.kind === 'entreno' ? '' : Array.from({ length: COINS }, (_, i) => `<u style="--i:${i};--x:${(i * 37) % 100 - 50}"></u>`).join('')}</div>
  ${s.gains.length ? `<div class="till-gains">${s.gains.map((g) => `<div><span>${esc(g.name)} <b>${g.plus}</b></span><span class="till-bar"><i style="--a:${g.from.toFixed(1)}%;--b:${g.to.toFixed(1)}%"></i></span></div>`).join('')}</div>` : ''}
  <strong class="till-stamp">${s.stamp}</strong></section></div>`;
