import * as T from '../app/dt-trade.ts';
import type { CareerState, ScoutLine, ScoutProfile } from '../types/index.ts';
import { btn, crest, esc, headshot } from './kit.ts';

/** Lo que está abierto en estas pantallas. No es de la partida. */
export const ui = { /** Con escenas, se negocia en la mesa. */ tables: true, part: 'buscar', row: '', filter: T.newFilter(), years: {} as Record<string, number>, scout: { region: 'mundo', line: 'todas' as ScoutLine, profile: 'promesa' as ScoutProfile } };
const PARTS = [['buscar', 'Buscar'], ['tratos', 'Negociaciones'], ['ojeadores', 'Ojeadores']] as const;
const chips = (cmd: string, list: readonly { id: string; name: string; on: boolean }[]): string => `<div class="chips">${list.map((x) => `<button class="chip ${x.on ? 'on' : ''}" data-cmd="${cmd}" data-arg="${x.id}" aria-pressed="${x.on}">${esc(x.name)}</button>`).join('')}</div>`;
const fine = (t: string): string => `<p class="fine">${t}</p>`;

function lead(p: T.LeadView): string {
  const open = ui.row === p.id;
  const why = p.buy && p.buy === p.loan ? p.buy : p.buy ?? '';
  return `<div class="prospect ${open ? 'open' : ''}"><button data-cmd="tr-row" data-arg="${p.id}" aria-expanded="${open}">${p.club ? crest(p.club, 24) : '<i class="nobody">–</i>'}<b>${esc(p.name)}${p.watched ? ' ⭐' : ''}<small>${p.position} · ${p.age} años · ${p.club ? esc(p.club.name) : 'Sin equipo'}</small></b><span>${p.trend > 0 ? '<i class="up">▲</i> ' : p.trend < 0 ? '<i class="dn">▼</i> ' : ''}${p.value}</span><em class="pill">${p.ovr}</em></button>
  ${open ? `<div class="prospect-do"><div class="face">${headshot(p.look)}</div><div class="dtfacts"><span>Interés<b class="${p.keen === 'encantado' ? 'up' : p.keen === 'no' ? 'dn' : ''}">${p.mood}</b></span><span>Cobraría<b>${p.wage}/sem</b></span>${p.club ? `<span>Contrato<b>${p.until}</b></span><span>Liga<b>${esc(p.league)}</b></span>` : ''}<span>Techo<b>${p.potential ?? 'Mándale un ojeador'}</b></span>${p.price ? `<span>Lo dejan salir por<b>${p.price}</b></span>` : ''}</div>
  <div class="actions">${p.bid ? btn('tr-part', 'Ver negociación', { arg: 'tratos', tone: 'go' }) : p.club ? `${btn('tr-buy', 'Negociar fichaje', { arg: p.id, off: p.buy !== null, tone: p.buy ? '' : 'go' })}${btn('tr-loan', 'Pedir cesión', { arg: p.id, off: ui.tables ? p.buy !== null : p.loan !== null })}` : btn('tr-free', 'Negociar contrato', { arg: p.id, off: p.buy !== null, tone: p.buy ? '' : 'go' })}${btn('tr-watch', p.watched ? 'Dejar de seguir' : 'Seguir', { arg: p.id })}</div>${why ? `<p class="fine dn">${esc(why)}</p>` : p.loan && p.club && p.loan !== p.buy ? fine(esc(p.loan)) : ''}</div>` : ''}</div>`;
}
/** Solo la lista: se rehace mientras escribes sin perder el cursor. */
export function results(st: CareerState): string {
  const v = T.searchView(st, ui.filter);
  return `<p class="fine">${v.total === 1 ? 'Un jugador' : `${v.total} jugadores`}. El precio es lo que se paga hoy y cambia con las fechas: ▲ sube, ▼ baja. Su club pide más por los importantes.</p>${v.rows.map(lead).join('') || fine('Nadie encaja con lo que pides. Quita algún filtro.')}${v.more ? `<div class="actions">${btn('tr-more', 'Ver más', { arg: String(v.page) })}</div>` : ''}`;
}
function search(st: CareerState): string {
  const f = ui.filter;
  const v = T.searchView(st, { ...f, shown: 0 });
  return `<div class="col find"><section class="panel keep"><h3>Buscar jugador</h3><input id="tr-text" type="search" value="${esc(f.text)}" placeholder="Nombre o club" aria-label="Nombre del jugador o del club" autocomplete="off">
    ${chips('tr-line', v.lines)}${chips('tr-age', v.ages)}${chips('tr-order', v.orders)}<select id="tr-league" aria-label="Liga">${v.leagues.map((l) => `<option value="${l.id}" ${l.id === f.league ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>
    <label class="tick"><input type="checkbox" id="tr-afford" ${f.afford ? 'checked' : ''}> Solo los que puedo pagar y vendrían</label></section></div><div class="col"><section class="panel keep"><h3>Resultados</h3><div id="tr-list">${results(st)}</div></section></div>`;
}
const KIND = { compra: 'Fichaje', cesion: 'Cesión', libre: 'Jugador libre' } as const;
function deals(st: CareerState): string {
  const v = T.dealsView(st, ui.years);
  const bid = (b: (typeof v.bids)[number]): string => {
    const atClub = b.stage === 'club';
    if (ui.tables) return `<article class="deal"><header>${b.club ? crest(b.club, 34) : ''}<div><b>${esc(b.name)}</b><small>${b.position} · ${b.age} años · ${KIND[b.kind]}</small></div><em class="pill">${b.ovr}</em></header><p class="saying">${atClub ? 'Falta convencer a su club.' : 'Su club ha dicho que sí. Falta convencerle a él.'}</p><div class="actions">${btn('tr-sit', 'Volver a la mesa', { arg: b.id, tone: 'go' })}${btn('tr-drop', 'Dejarlo', { arg: b.id })}</div></article>`;
    return `<article class="deal"><header>${b.club ? crest(b.club, 34) : ''}<div><b>${esc(b.name)}</b><small>${b.position} · ${b.age} años · ${KIND[b.kind]}</small></div><em class="pill">${b.ovr}</em></header>
      <p class="saying">“${esc(b.said)}” <b>${atClub ? `Piden ${b.ask}` : `Pide ${b.ask}/sem`}</b></p>${atClub ? '' : fine(`${b.kind === 'compra' ? 'Traspaso' : b.kind === 'cesion' ? 'Pago por la cesión' : 'Prima de fichaje'}: ${b.fee}.${b.kind === 'cesion' ? ' Llega hasta el verano, con opción de compra.' : ''}`)}
      ${!atClub && b.kind !== 'cesion' ? `<div class="dialrow years"><span>Años</span><div class="chips">${[1, 2, 3, 4, 5].map((n) => `<button class="chip ${n === b.years ? 'on' : ''}" data-cmd="tr-years" data-arg="${b.id}:${n}">${n}</button>`).join('')}</div></div>` : ''}
      <div class="actions">${b.offers.map((o) => btn(atClub ? 'tr-fee' : 'tr-wage', o.text, { arg: `${b.id}:${o.value}` })).join('')}${btn(atClub ? 'tr-fee' : 'tr-wage', atClub ? 'Pagar lo que piden' : 'Darle lo que pide', { arg: `${b.id}:${b.askValue}`, tone: b.fits ? 'go' : '', off: !b.fits })}${btn('tr-drop', 'Dejarlo', { arg: b.id })}</div>
      <p class="fine ${b.tries === 1 ? 'dn' : ''}">${b.fits ? '' : 'No te alcanza el presupuesto para eso. '}${b.kind === 'cesion' ? '' : `Aguantan ${b.tries} ${b.tries === 1 ? 'oferta baja más' : 'ofertas bajas'}. Si ofreces muy poco, se levantan.`}</p></article>`;
  };
  return `<div class="col"><section class="panel keep"><h3>Quieres fichar <span>${v.bids.length}</span></h3>${v.bids.map(bid).join('') || fine('No tienes negociaciones abiertas. Busca a alguien y habla con su club.')}</section>
    ${v.watch.length ? `<section class="panel"><h3>Sigues a <span>${v.watch.length}</span></h3>${v.watch.map(lead).join('')}</section>` : ''}</div>
  <div class="col"><section class="panel keep"><h3>Quieren a los tuyos <span>${v.buyers.length}</span></h3>${v.buyers.map((b) => `<article class="deal"><header>${crest(b.club, 34)}<div><b>${esc(b.name)}</b><small>${esc(b.club.name)} · ${b.kind === 'cesion' ? 'Lo pide cedido' : `Vale ${b.value}`}</small></div><em class="pill">${b.ovr}</em></header><p class="saying"><b>${b.kind === 'cesion' ? 'Pagan todo su sueldo hasta el verano' : `Ofrecen ${b.fee}`}</b></p>
      <div class="actions">${ui.tables ? btn('tr-meet', 'Recibirles y negociar', { arg: `${b.id}:${b.club.id}`, tone: 'go' }) : ''}${btn('tr-accept', 'Aceptar', { arg: `${b.id}:${b.club.id}`, tone: 'go' })}${b.kind === 'compra' && !b.pushed ? btn('tr-push', 'Pedir más', { arg: `${b.id}:${b.club.id}` }) : ''}${btn('tr-reject', 'Rechazar', { arg: `${b.id}:${b.club.id}` })}</div>${fine(`Esperan ${b.left} ${b.left === 1 ? 'fecha' : 'fechas'}.`)}</article>`).join('') || fine('Nadie ha llamado. Pon a alguien en venta desde Plantilla y llegarán ofertas.')}
      ${v.listed.length ? fine(`En el escaparate: ${v.listed.map((x) => `${esc(x.name)} (${x.how === 'venta' ? 'venta' : 'cesión'})`).join(', ')}.`) : ''}</section>
    ${v.coming.length ? `<section class="panel keep"><h3>Ya han firmado <span>${v.coming.length}</span></h3>${v.coming.map((l) => `<p class="tie bench">${crest(l.club, 22)}<span>${esc(l.name)}<small>${l.when} · ${esc(l.club.name)} · ${l.paid}</small></span><b>${l.ovr}</b></p>`).join('')}</section>` : ''}
    ${v.going.length ? `<section class="panel"><h3>Se van a ir</h3>${v.going.map((l) => `<p class="tie bench">${crest(l.club, 22)}<span>${esc(l.name)}<small>${l.when} · ${esc(l.club.name)} · ${l.how}</small></span></p>`).join('')}</section>` : ''}
    ${v.dues.length ? `<section class="panel"><h3>Pagos a plazos</h3>${v.dues.map((d) => `<p class="tie"><span>${esc(d.name)}<small>${d.text}</small></span><b class="${d.good ? 'up' : 'dn'}">${d.amount}</b></p>`).join('')}</section>` : ''}
    ${v.out.length ? `<section class="panel"><h3>Cedidos fuera</h3>${v.out.map((l) => `<p class="tie bench">${crest(l.club, 22)}<span>${esc(l.name)}<small>${esc(l.club.name)}</small></span><b>${l.ovr}</b></p>`).join('')}</section>` : ''}
    <section class="panel"><h3>Últimos fichajes</h3>${[...v.mine, ...v.news].map((n) => `<p class="news ${n.tone}"><i>${n.icon}</i><span>${esc(n.text)}</span><small>${n.when}</small></p>`).join('') || fine('Todavía no se ha movido nadie.')}</section></div>`;
}
function scouts(st: CareerState): string {
  const v = T.scoutsView(st, ui.scout);
  return `<div class="col"><section class="panel keep"><h3>Mandar a buscar <span>${v.missions.length}/${v.slots}</span></h3><select id="sc-region" aria-label="Dónde buscar">${v.regions.map((r) => `<option value="${r.id}" ${r.on ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>${chips('sc-profile', v.profiles)}${fine(v.profiles.find((p) => p.on)!.text)}${ui.scout.profile === 'juvenil' ? '' : chips('sc-line', v.lines)}
    <div class="actions">${btn('sc-send', v.busy ? 'Están todos de viaje' : 'Enviar', { sub: `Viaje: ${v.cost}`, off: !v.can, tone: v.can ? 'go' : '' })}</div>${v.missions.map((m) => `<p class="tie"><span>${esc(m.text)}</span><b>Vuelve en ${m.left} ${m.left === 1 ? 'fecha' : 'fechas'}</b></p>`).join('')}${fine(v.level ? `Tu jefe de ojeadores es de nivel ${v.level} de 5. Cuanto mejor, más nombres y mejores.` : 'No tienes jefe de ojeadores. Contrata uno en Club.')}</section></div>
  <div class="col">${v.reports.map((r) => `<section class="panel" data-open><h3>${esc(r.title)} <span>${r.when}</span></h3>${r.kids.length ? `<p>Se vienen a tu cantera: ${esc(r.kids.join(', '))}.</p>` : r.rows.map(lead).join('') || fine('No encontraron a nadie que encaje con tu club y tu dinero.')}</section>`).join('') || `<section class="panel keep"><h3>Informes</h3>${fine('Aquí llegarán los nombres que encuentren, con su techo y el precio al que su club lo deja salir.')}</section>`}</div>`;
}
export function trade(st: CareerState): string {
  const h = T.tradeHead(st);
  return `<div class="halls trade"><section class="panel wide keep tradebar"><p class="${h.open ? 'up' : ''}"><b>${h.text}</b></p><div class="dtfacts"><span>Dinero del club<b>${h.wealth}</b></span><span>Para fichar<b>${h.transfers}</b></span><span>Para sueldos<b>${h.room}/sem</b></span><span>Plantilla<b>${h.size}</b></span><span>Gastado<b>${h.spent}</b></span><span>Vendido<b>${h.sold}</b></span></div>
    ${chips('tr-part', PARTS.map(([id, name]) => ({ id, on: id === ui.part, name: id === 'tratos' && h.bids + h.buyers ? `${name} (${h.bids + h.buyers})` : name })))}</section>${ui.part === 'tratos' ? deals(st) : ui.part === 'ojeadores' ? scouts(st) : search(st)}</div>`;
}
export function academy(st: CareerState): string {
  const v = T.academyView(st);
  if (!v) return '';
  return `<section class="panel"><h3>Cantera <span class="lv">${'●'.repeat(v.level)}${'○'.repeat(v.max - v.level)}</span></h3>${fine(`Cada verano llega una hornada. A los ${v.out} años, o suben contigo o se van.`)}
    <div class="actions">${btn('ac-build', v.level >= v.max ? 'Instalaciones al máximo' : v.built ? 'Obras hechas este curso' : 'Mejorar instalaciones', { ...(v.level < v.max && !v.built ? { sub: `Cuesta ${v.cost}. Tienes ${v.budget}` } : {}), off: !v.can })}</div>
    ${v.kids.map((k) => `<div class="prospect youth ${ui.row === k.id ? 'open' : ''}"><button data-cmd="tr-row" data-arg="${k.id}" aria-expanded="${ui.row === k.id}"><i class="nobody">${k.position}</i><b>${k.gem ? '💎 ' : ''}${esc(k.name)}<small>${k.age} años${k.last ? ' · último año' : ''}${k.ready ? ' · listo para probar' : ''}</small></b><span>Techo ${k.range}</span><em class="pill">${k.ovr}</em></button>${ui.row === k.id ? `<div class="prospect-do"><div class="face">${headshot(k.look)}</div><div class="actions">${btn('ac-raise', 'Subir al primer equipo', { arg: k.id, sub: `Cobrará ${k.wage}/sem`, off: !k.fits, tone: k.fits ? 'go' : '' })}${btn('ac-let', 'Dejarle ir', { arg: k.id })}</div></div>` : ''}</div>`).join('') || fine('No queda nadie. En verano llega la próxima hornada, y un ojeador puede traerte juveniles.')}</section>`;
}
