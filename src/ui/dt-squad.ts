import { characterView, mateOf } from '../app/character.ts';
import { squadView } from '../app/dt.ts';
import type { CareerState } from '../types/index.ts';
import { duo, energyBar } from './dt-board.ts';
import { bar, btn, esc, headshot } from './kit.ts';

/** De quién es la ficha que se ve, y su apartado. */
let open = '';
let side = 'estado';
export const toggleRow = (id: string): void => { open = id; };
export const turnCard = (id: string): void => { side = id; };
type View = NonNullable<ReturnType<typeof squadView>>;
type Row = View['rows'][number];

/** La ficha: quién es arriba, y debajo una sola cosa a la vez. */
function card(st: CareerState, v: View, r: Row, nation: boolean): string {
  const fact = (name: string, value: string | number, tone = '') => `<div><small>${name}</small><b class="${tone}">${value}</b></div>`;
  const s = r.shape;
  const who = mateOf(st, r.id)!;
  const estado = () => `<div class="tiles-5">${fact('Forma', s.form, s.up ? 'up' : s.down ? 'dn' : '')}${fact('Ánimo', `${s.mood.icon} ${s.mood.text}`)}${fact('Energía', `${s.energy} %`, s.tired ? 'dn' : '')}${fact('Partidos', s.apps)}${fact('Goles + pases', `${s.goals} + ${s.assists}`)}${fact('Nota media', s.rating)}</div>
    ${s.promise ? `<p class="fine">Le prometiste minutos: quedan ${s.promise} partidos.</p>` : ''}<h4>Hablar a solas <span>${v.chats.left > 0 ? `Te ${v.chats.left === 1 ? 'queda' : 'quedan'} ${v.chats.left} esta semana` : 'Ya no más esta semana'}</span></h4>
    <div class="do-3">${v.chats.list.map((c) => btn('dt-chat', c.name, { arg: `${c.id}:${r.id}`, sub: c.text, off: v.chats.left <= 0 })).join('')}</div>${v.auto ? `<div class="do-3">${btn('dt-pin', r.pinned ? 'Dejar de fijar' : 'Fijar en el once', { arg: r.id })}</div>` : ''}`;
  const contrato = () => `<div class="tiles-5">${fact('Vale', r.value)}${fact('Sueldo', `${r.wage}/sem`, r.dear ? 'dn' : '')}${fact(r.loan ? 'Cedido por' : 'Contrato', r.loan ? esc(r.loan.from) : `Verano ${r.until}`, r.ending ? 'dn' : '')}</div>${r.dear ? '<p class="fine">Cobra por encima de su precio.</p>' : ''}
    <div class="do-3 pair">${r.renew ? btn('dt-renew', `Renovar hasta ${r.renew.until}`, { arg: r.id, sub: `Pide ${r.renew.wage}/sem${r.renew.fits ? '' : ': no te cabe'}`, off: !r.renew.fits, tone: r.renew.fits ? 'go' : '' }) : ''}${r.loan ? btn('tr-keep', 'Comprarlo ya', { arg: r.id, sub: r.loan.option, off: !r.loan.fits }) : `${btn('tr-list', r.listed === 'venta' ? 'Quitar de la venta' : 'Poner en venta', { arg: `${r.id}:${r.listed === 'venta' ? 'no' : 'venta'}` })}${btn('tr-list', r.listed === 'cesion' ? 'Ya no cederlo' : 'Ofrecer cedido', { arg: `${r.id}:${r.listed === 'cesion' ? 'no' : 'cesion'}` })}${btn('dt-release', 'Rescindir', { arg: r.id, sub: `Cuesta ${r.out}` })}`}</div>`;
  const caracter = () => { const c = characterView(st, who); return `<div class="soul"><section><h4>Carácter <span>${esc(c.kind)}</span></h4>${c.traits.map((t) => bar(t.name, t.value)).join('')}</section><section><h4>Relaciones</h4>${c.relations.map((t) => bar(t.name, t.value)).join('')}</section></div>`; };
  const list = [['estado', 'Estado'], ...(nation ? [] : [['contrato', 'Contrato']]), ['caracter', 'Carácter']] as const;
  const now = list.some(([id]) => id === side) ? side : 'estado';
  return `<header class="who-head"><span class="face">${headshot(r.look)}</span><div><h3>${esc(r.name)}</h3><p>${r.position} · ${r.age} años · dorsal ${r.jersey}${r.starts ? ' · <b class="up">titular</b>' : ''}${r.pinned ? ' · fijo' : ''}</p>${s.out ? `<p class="dn">🚑 ${esc(s.out)}</p>` : ''}</div><em class="pill big">${r.ovr}</em></header>
    <div class="pages" role="group" aria-label="Ficha">${list.map(([id, name]) => `<button data-cmd="dt-card" data-arg="${id}" aria-pressed="${id === now}">${name}</button>`).join('')}</div>${now === 'contrato' ? contrato() : now === 'caracter' ? caracter() : estado()}`;
}
export function squadScreen(st: CareerState, nation: boolean): string {
  const v = squadView(st);
  if (!v) return '';
  const now = v.rows.find((r) => r.id === open) ?? v.rows.find((r) => r.starts) ?? v.rows[0]!;
  const left = `<div class="roster" data-hold="a">${v.rows.map((r) => `<button class="mate ${r === now ? 'on' : ''}" data-cmd="dt-row" data-arg="${r.id}" aria-pressed="${r === now}"><i>${r.position}</i><b>${r.starts ? '<u title="Titular">●</u> ' : ''}${esc(r.name)}${r.pinned ? ' 📌' : ''}${r.loan ? ' <small>cedido</small>' : r.listed ? ` <small>${r.listed === 'venta' ? 'en venta' : 'se cede'}</small>` : ''}</b>${nation ? '' : `<small class="until ${r.ending ? 'dn' : ''}">${r.until}</small>`}<span>${r.shape.out ? '🚑' : r.shape.mood.icon}</span>${energyBar(r.shape.energy)}<em class="pill">${r.ovr}</em></button>`).join('')}</div>
    <footer class="duo-foot"><span>${v.ending ? `<b class="dn">${v.ending} ${v.ending === 1 ? 'acaba' : 'acaban'} contrato este verano</b>` : `<u>●</u> Titular${nation ? '' : ' · el año es el fin de contrato'}`}</span></footer>`;
  return duo(left, card(st, v, now, nation), 'squad');
}
