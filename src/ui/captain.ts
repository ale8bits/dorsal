import type { CallView, TossView } from '../app/captain.ts';
import { esc, portrait } from './kit.ts';

type Person = TossView['you'];
const face = (p: Person, role: string): string => `<figure>${portrait(p.look, p.shirt, p.trim, p.jersey, 92)}<figcaption><b>${esc(p.name)}</b><small>${role}</small></figcaption></figure>`;
const options = (list: readonly { id: string; label: string; sub: string }[]): string => `<div class="actions">${list.map((o, i) => `<button class="btn${i === 0 ? ' go' : ''}" data-cmd="captain" data-arg="${o.id}"><span>${esc(o.label)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`).join('')}</div>`;
export const tossPanel = (v: TossView): string => `<div class="modal"><section class="panel captain" role="dialog" aria-modal="true"><h2>${v.title}</h2>
  <div class="trio">${face(v.you, 'Tú · capitán')}<div class="coin${v.coin ? ` fell ${v.coin}` : ''}" aria-hidden="true"><i>${v.coin === 'cruz' ? '✕' : '★'}</i></div>${face(v.other, 'Capitán rival')}</div>
  <p aria-live="polite">${esc(v.text)}</p>${options(v.options)}</section></div>`;
export const callPanel = (v: CallView): string => `<div class="modal"><section class="panel captain ${v.kind}" role="dialog" aria-modal="true"><h2>${v.title}</h2>
  <div class="trio">${face(v.you, 'Tú · capitán')}${v.kind === 'rina' ? face(v.other, 'Rival') : face(v.referee, 'Árbitro')}</div><p>${esc(v.text)}</p>${options(v.options)}</section></div>`;
