import { agentView, aimsView, chapterView, numberView, personaView } from '../app/journey.ts';
import { playerView } from '../app/views.ts';
import type { CareerState } from '../types/index.ts';
import { bar, btn, crest, esc, hero } from './kit.ts';

const check = (done: boolean, text: string, now: string): string => `<p class="step ${done ? 'done' : ''}"><i>${done ? '✔' : '○'}</i><span>${esc(text)}</span><b>${now}</b></p>`;

/** Metas del curso: elegir tres o ver cómo van. */
export function aimsPanel(st: CareerState): string {
  const a = aimsView(st);
  if (!a) return '';
  if (!a.choosing) return `<section class="panel aims"><h3>Tus metas del curso</h3>${a.list.map((o) => check(o.done, o.text, o.now)).join('')}</section>`;
  return `<section class="panel aims keep"><h3>Elige tres metas <span>${a.left ? `Faltan ${a.left}` : 'Listo'}</span></h3><div class="picks">${a.list.map((o) => `<button class="btn ${o.on ? 'on' : ''}" data-cmd="aim" data-arg="${o.index}" aria-pressed="${o.on}" ${!o.on && !a.left ? 'disabled' : ''}><span>${esc(o.text)}</span><small>${'★'.repeat(o.level)} · ${o.pay}</small></button>`).join('')}</div>
  <p class="fine">Se cobran al acabar el curso. Las tres juntas dan un punto de jugada.</p></section>`;
}
export function chapterPanel(st: CareerState): string {
  const c = chapterView(st);
  return c ? `<section class="panel chapter"><h3>Capítulo ${c.n} · ${esc(c.name)}</h3>${c.list.map((m) => check(m.done, m.text, m.now)).join('')}<p class="fine">${c.cleared ? 'Hitos cumplidos: punto de jugada cobrado.' : 'Los tres hitos dan un punto de jugada.'}</p></section>` : '';
}
export function personaPanel(st: CareerState): string {
  const p = personaView(st);
  return `<section class="panel persona"><h3>Tu carácter <span>${esc(p.name)}</span></h3><p class="fine">${esc(p.text)}</p>${p.bars.map((b) => `<div title="${esc(b.how)}">${bar(b.name, b.value)}</div>`).join('')}</section>`;
}
/** Agente: pedir salida y el club soñado. */
export function agentPanel(st: CareerState): string {
  const a = agentView(st);
  return `<section class="panel agent"><h3>Tu agente</h3>
  ${a.blocked && a.loanBlocked ? `<p class="fine">${esc(a.blocked)}</p>` : `<div class="actions">${btn('ask', a.ask === 'traspaso' ? 'Retirar la petición' : 'Pedir traspaso', { arg: 'traspaso', sub: a.ask === 'traspaso' ? 'Pedido' : 'Más ofertas y sin veto; enfada al club', off: a.blocked !== null })}${btn('ask', a.ask === 'cesion' ? 'Retirar la petición' : 'Pedir cesión', { arg: 'cesion', sub: a.ask === 'cesion' ? 'Pedida' : 'Un curso en otro club para jugar', off: a.loanBlocked !== null })}</div><p class="fine">Se resuelve en el próximo mercado.</p>`}
  <label class="dream">Club soñado<select id="f-dream"><option value="">Ninguno todavía</option>${a.clubs.map((c) => `<option value="${c.id}" ${c.on ? 'selected' : ''}>${esc(c.name)} · ${c.ovr}</option>`).join('')}</select></label>
  ${a.dream ? `<div class="tie">${crest(a.dream, 34)}<b>${esc(a.dream.name)}</b></div>${a.steps.map((s) => check(s.done, s.text, s.now)).join('')}<p class="fine">${a.ready ? 'Todo listo: espera su llamada en el próximo mercado.' : 'Cuando cumplas los cuatro, tu agente los llama.'}</p>` : '<p class="fine">Elige uno y tu agente te dirá qué te falta para llegar.</p>'}</section>`;
}
export function numberPanel(st: CareerState): string {
  const n = numberView(st);
  return `<section class="panel number"><h3>Tu dorsal <span>${n.mine}</span></h3><p class="fine">${n.ten === null ? `Llevas el ${n.star}. ${n.star === 1 ? 'La portería es tuya.' : 'Todos los niños lo piden.'}` : n.ten === 'libre' ? `El ${n.star} está libre.` : `El ${n.star} es de ${esc(n.ten.name)} (${n.ten.ovr}). Para quitárselo: ser titular, tener al DT contigo y rendir más.`}</p>
  <div class="row"><label class="short">Número<input id="f-number" type="number" min="1" max="99" value="${n.mine === n.star ? n.star + 11 : n.star}" ${n.asked ? 'disabled' : ''}></label>${btn('number', n.asked ? 'Ya pediste este curso' : 'Pedir dorsal', { off: n.asked })}</div></section>`;
}
/** Antes de colgar las botas. */
export function goodbye(st: CareerState): string {
  const p = playerView(st);
  return `<main class="moment despedida" style="--club:${esc(p.club.primary)};--trim:${esc(p.club.secondary)}"><div class="beams" aria-hidden="true"></div><div class="faceoff">${hero(p.look, p.club, p.jersey, { size: 250, keeper: p.positionShort === 'POR' })}</div>
  <div class="words"><p>Tu último partido</p><h1>Gracias, ${esc(p.name)}</h1><p class="lead">El estadio de ${esc(p.club.name)} está lleno y nadie mira el marcador. En el 80 te cambian, y entonces se levantan todos.</p>
  <div class="actions">${btn('goodbye-play', 'Jugar la despedida', { tone: 'go big' })}${btn('goodbye-skip', 'Despedirme sin jugar')}</div></div></main>`;
}
