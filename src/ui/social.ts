import { socialView } from '../app/social.ts';
import * as V from '../app/views.ts';
import type { CareerState } from '../types/index.ts';
import { bar, btn, esc, hero } from './kit.ts';

export function socialTab(st: CareerState): string {
  const s = socialView(st);
  const p = V.playerView(st);
  return `<div class="col"><section class="panel profile">${hero(p.look, p.club, p.jersey, { size: 130, keeper: p.positionShort === 'POR' })}<div><h2>${esc(p.name)}</h2><p><b>${s.followers}</b> seguidores <span class="${s.up ? 'up' : 'dn'}">${s.change}</span></p>${bar('Polémica', s.heat)}<p class="fine">Con mucha polémica, los patrocinadores se van.</p></div></section>
  <section class="panel"><h3>Publicar <span>Una vez por fecha</span></h3>${s.posted ? `<p>Hoy ya has publicado: ${esc(s.posted)}.</p>` : `<div class="grid shop">${s.posts.map((x) => btn('post', x.name, { arg: x.id, sub: x.text, price: x.price })).join('')}</div>`}</section></div>
  <section class="panel feedbox"><h3>Lo que dicen</h3>${s.feed.length ? s.feed.map((r) => `<article class="t${r.tone}"><b>${r.who}</b><p>${esc(r.text)}</p><small>♥ ${r.likes}</small></article>`).join('') : '<p>Todavía nadie habla de ti. Juega un partido.</p>'}</section>`;
}
