import * as P from '../app/dt-press.ts';
import type { CareerState } from '../types/index.ts';
import { btn, esc } from './kit.ts';

/** Qué se mira a la derecha: redes o noticias. De la pantalla, no de la partida. */
export const view = { part: 'redes' as 'redes' | 'mundo', open: '' };
export const pressCard = (p: P.PressView): string => `<section class="panel mic keep" data-open><h3>🎙️ Rueda de prensa <span>${p.when}</span></h3><p class="ask">${esc(p.ask)}</p><div class="answers">${p.answers.map((a) => `<button data-cmd="pr-say" data-arg="${a.tone}"><small>${a.name}</small><b>“${esc(a.say)}”</b></button>`).join('')}</div><div class="actions">${btn('pr-skip', 'No atender a la prensa')}</div></section>`;
export const urgentCard = (m: P.MailView): string => `<section class="panel letter keep" data-open><h3>${m.icon} ${esc(m.title)} <span>${m.left <= 1 ? 'Decide ahora' : `Tienes ${m.left} fechas`}</span></h3><p>${esc(m.text)}</p><div class="actions">${m.options.map((o) => btn('ml-pick', o.name, { arg: `${m.key}:${o.n}`, ...(o.hint ? { sub: o.hint } : {}) })).join('')}</div></section>`;
function mail(m: P.MailView): string {
  const open = view.open === m.key;
  return `<div class="mail ${m.read ? '' : 'new'}"><button data-cmd="ml-open" data-arg="${m.key}" aria-expanded="${open}"><i>${m.icon}</i><b>${esc(m.title)}${m.answer ? `<small>${esc(m.answer)}</small>` : ''}</b><small>${m.when}</small></button>${open ? `<div class="mail-in"><p>${esc(m.text)}</p>${m.luck ? `<p class="${m.luck === 'bien' ? 'up' : 'dn'}">${m.luck === 'bien' ? 'Salió bien.' : 'No salió como esperabas.'}</p>` : ''}${m.changes.length ? `<p class="effects">${m.changes.map((c) => `<em class="${c.good ? 'up' : 'dn'}">${c.text}</em>`).join('')}</p>` : ''}</div>` : ''}</div>`;
}
export function inbox(st: CareerState): string {
  const v = P.inboxView(st);
  const rest = v.mails.filter((m) => !m.open);
  return `<div class="col">${v.urgent.map(urgentCard).join('')}${v.press ? pressCard(v.press) : ''}<section class="panel keep"><h3>Buzón <span>${rest.length}</span></h3>${rest.map(mail).join('') || '<p class="fine">Nada por aquí. Los asuntos del club y tus decisiones quedarán guardados.</p>'}</section></div>
  <div class="col"><section class="panel keep"><div class="chips">${([['redes', 'Redes'], ['mundo', 'Noticias']] as const).map(([id, name]) => `<button class="chip ${view.part === id ? 'on' : ''}" data-cmd="ml-part" data-arg="${id}" aria-pressed="${view.part === id}">${name}</button>`).join('')}</div>
    ${view.part === 'redes' ? v.feed.map((p) => `<article class="tweet"><i style="--h:${p.hue}">${p.letter}</i><div><b>${esc(p.name)} <small>${p.tag} · ${p.when}</small></b><p>${esc(p.text)}</p><small>♥ ${p.likes}</small></div></article>`).join('') || '<p class="fine">Aún no se habla de ti. Tras el primer partido, se hablará.</p>' : v.world.map((n) => `<p class="news"><i>${n.icon}</i><span>${esc(n.text)}</span><small>${n.when}</small></p>`).join('') || '<p class="fine">El mundo está tranquilo. De momento.</p>'}</section></div>`;
}
