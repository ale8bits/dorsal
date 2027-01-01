import * as D from '../app/dt.ts';
import type { CareerState } from '../types/index.ts';
import { headerExit } from './exit.ts';
import { matchSheet } from './flow.ts';
import { characterCard } from './character.ts';
import { btn, crest, esc } from './kit.ts';
import { realLine, stars } from './dt-create.ts';
import { energyBar, staff, tactics } from './dt-team.ts';
import { academy, trade } from './dt-trade.ts';
import { inbox, pressCard, urgentCard } from './dt-press.ts';
import { pressDoor } from './scene.ts';
import { nationTable, table } from './screens.ts';

/** Cuatro sitios y los ajustes. Dentro de cada uno, como mucho cuatro apartados, siempre a la vista. */
const TABS = [['semana', 'Despacho'], ['plantilla', 'Equipo'], ['fichajes', 'Fichajes'], ['finanzas', 'Club'], ['ajustes', 'Ajustes']] as const;
const PARTS: Record<string, readonly (readonly [string, string])[]> = {
  plantilla: [['plantilla', 'Jugadores'], ['tactica', 'Pizarra'], ['ayudantes', 'Ayudantes']], finanzas: [['finanzas', 'Dinero'], ['club', 'Cantera'], ['tabla', 'Liga'], ['banquillos', 'Banquillos']],
};
/** Una selección no ficha ni tiene cuentas: dos sitios menos y la tabla de su grupo. */
const NATION_TABS = TABS.flatMap(([id, name]) => (id === 'fichajes' ? [] : [[id, id === 'finanzas' ? 'Torneos' : name] as const]));
const NATION_PARTS: typeof PARTS = { plantilla: [['plantilla', 'Convocados'], ['tactica', 'Pizarra']], finanzas: [['tabla', 'Grupo'], ['banquillos', 'Banquillos']] };
const homeOf = (tab: string): string => (tab === 'mensajes' ? 'semana' : Object.keys(PARTS).find((k) => PARTS[k]!.some(([id]) => id === tab)) ?? tab);
const hex = (v: string): string => (/^#[0-9a-f]{3,8}$/i.test(v) ? v : '#888888');
const dot = (n: number): string => (n ? `<i class="dot-n">${n}</i>` : '');

export function dtShell(st: CareerState, tab: string, settings: () => string, full: boolean): string {
  const h = D.headView(st);
  const home = homeOf(tab);
  const parts = (h.nation ? NATION_PARTS : PARTS)[home];
  if (h.nation && parts && !parts.some(([id]) => id === tab)) tab = parts[0]![0];
  const signed = (what: string, body: (s: CareerState) => string) => (s: CareerState): string => (h.jobless ? none(what) : body(s));
  const body = {
    semana: (s: CareerState) => desk(s, full), mensajes: (s: CareerState) => inbox(s), finanzas: money, plantilla: squad, banquillos: market, tabla: h.nation ? nationTable : table, tactica: signed('Cuando firmes por un club tendrás aquí tu pizarra.', tactics),
    ayudantes: signed('Cuando firmes por un club verás aquí a tus ayudantes.', (s) => `<div class="col">${staff(s)}</div>`), club: signed('Cuando firmes por un club verás aquí la cantera.', (s) => `<div class="col">${academy(s)}</div>`), fichajes: signed('Sin club no puedes fichar.', trade),
  }[tab];
  const next = tab === 'semana' && D.deskView(st).next !== null;
  const badge: Record<string, number> = { fichajes: h.buyers, finanzas: h.offers, banquillos: h.offers };
  return `<header class="top dt-top"><div class="who">${h.club ? crest(h.club, 34) : ''}<div><b>${esc(h.name)}</b><small>${h.club ? esc(h.club.name) : 'Sin equipo'} · ${h.season} · Prestigio ${h.fame}</small></div></div>
  <nav>${(h.nation ? NATION_TABS : TABS).map(([id, name]) => `<button data-cmd="tab" data-arg="${id}" class="${id === home ? 'on' : ''}">${name}${dot(badge[id] ?? 0)}</button>`).join('')}</nav>
  ${h.nation ? '' : `<div class="cash"><small>Saldo del club</small><b>${h.club ? h.cash : '–'}</b></div>`}${headerExit(tab)}</header>
  ${parts ? `<div class="subnav"><div class="switch" style="--n:${parts.length}" role="group" aria-label="Apartados">${parts.map(([id, name]) => `<button data-cmd="tab" data-arg="${id}" class="${id === tab ? 'on' : ''}" aria-pressed="${id === tab}">${name}${dot(id === 'finanzas' ? 0 : badge[id] ?? 0)}</button>`).join('')}</div></div>` : ''}
  <main class="hub dt" style="--club:${hex(h.colors.primary)};--trim:${hex(h.colors.secondary)}">${body ? body(st) : settings().replace(/<div class="actions"><button[^>]*data-cmd="tutorial".*?<\/button><\/div>/, '')}</main>${next ? `<div class="playbar">${playButtons()}</div>` : ''}`;
}
const playButtons = (): string => `${btn('play', 'Jugar', { tone: 'go big' })}${btn('dt-watch', 'Dirigir')}${btn('dt-sim', 'Simular')}${btn('dt-skip', 'Simular 5')}`;

/** Un medidor con sus dos rayas: la del ultimátum y la del despido. */
const meter = (label: string, value: number, say: string, marks: readonly number[] = []): string => `<div class="dial ${value < 20 ? 'red' : value < 35 ? 'warn' : value < 55 ? 'mid' : 'good'}"><span>${label}</span><b>${value} %</b>
  <i role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><u style="width:${value}%"></u>${marks.map((m) => `<s style="left:${m}%"></s>`).join('')}</i><small>${esc(say)}</small></div>`;
const news = (list: { icon: string; tone: string; text: string; when: string }[], empty: string): string =>
  list.map((n) => `<p class="news ${n.tone}"><i>${n.icon}</i><span>${esc(n.text)}</span><small>${n.when}</small></p>`).join('') || `<p class="fine">${empty}</p>`;
const goalRows = (goals: ReturnType<typeof D.deskView>['goals']): string => goals.map((g) => `<div class="goal-row ${g.state} ${g.ok ? 'ok' : ''}"><em class="p-${g.level}">${g.priority}</em><div><b>${esc(g.text)}</b><small>${g.kind} · ${g.state === 'cumplido' ? 'Cumplido' : g.state === 'fallido' ? `Fallado (${g.now.replace(/^Ahora, |^Llevas |^Vas /, '')})` : g.now}</small></div><i><u style="width:${g.share}%"></u></i></div>`).join('');

type Job = ReturnType<typeof D.offersView>[number];
const jobCard = (j: Omit<Job, 'left'>, foot: string, extra = ''): string => `<article class="vacant"><header>${crest(j.club, 42)}<div><b>${esc(j.club.name)}</b><small>${esc(j.league)}</small>${stars(j.stars)}</div><em class="${j.good ? 'yes' : 'no'}">Encaje ${j.chance.toLowerCase()}</em></header>
  <ul>${j.reasons.map((r) => `<li class="${r.ok ? 'up' : 'dn'}">${r.ok ? '▲' : '▼'} ${esc(r.text)}</li>`).join('')}</ul><p class="fine">${esc(j.ask)} ${j.nation ? '' : ` · Fichajes ${j.transfers}`} · Vienen de: ${esc(j.school)}${extra.replace(/ · Esperan .*/, (x) => (j.nation ? ' · Contesta antes de abrir el curso' : x))}</p>${realLine(j.real)}<div class="actions">${foot}</div></article>`;
const offerCard = (o: Job): string => jobCard(o, `${btn('dt-accept', 'Aceptar', { arg: o.club.id, tone: 'go' })}${btn('dt-decline', 'Rechazar', { arg: o.club.id })}`, ` · Esperan ${o.left} ${o.left === 1 ? 'fecha' : 'fechas'}`);

/** La ficha abierta del despacho; `null`: la que más importa. */
let sheet: string | null = null;
export const toggleSheet = (id: string): void => { sheet = sheet === id ? '' : id; };
interface Card { id: string; name: string; value: string; tone: string; body: string }
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
function desk(st: CareerState, full: boolean): string {
  const v = D.deskView(st);
  const h = D.headView(st);
  const offers = v.offers.length ? `<section class="panel"><h3>Te quieren <span>${v.offers.length}</span></h3><div class="vacants">${v.offers.map(offerCard).join('')}</div></section>` : '';
  const newsPanel = `<section class="panel"><h3>Noticias</h3>${news(v.notes, 'Nada todavía.')}</section>`;
  if (h.jobless) {
    return `<div class="col"><section class="panel keep"><h3>Sin equipo <span>Fecha ${v.progress}</span></h3><p>${v.offers.length ? 'Tienes ofertas sobre la mesa. Acepta una o espera algo mejor: cada fecha que pasa, se enfrían.' : 'El teléfono no suena todavía. Deja pasar una fecha o mira qué banquillos están vacíos.'}</p>
      <div class="actions">${btn('dt-next', 'Pasar una fecha', { tone: 'go' })}${btn('tab', 'Ver banquillos', { arg: 'banquillos' })}</div></section>${newsPanel}</div><div class="col">${offers.replace('class="panel"', 'class="panel" data-open')}</div>`;
  }
  const n = v.next;
  const { urgent, press } = v.mail;
  // Lo que te espera antes del partido, en una sola lista. Con las escenas quitadas, se contesta aquí mismo.
  const todo = [
    ...(full ? urgent.map((m) => btn('ml-scene', `${m.icon} ${m.title}`, { arg: m.key, sub: m.left <= 1 ? 'Decide ahora' : `Tienes ${m.left} fechas` })) : []), ...(full && press ? [btn('pr-room', '🎙️ Rueda de prensa', { sub: press.when })] : []),
    ...(h.buyers ? [btn('tab', '💶 Ofertas por tus jugadores', { arg: 'fichajes', sub: plural(h.buyers, 'club espera', 'clubes esperan') })] : []), ...(h.offers ? [btn('dt-sheet', '📞 Otro club te quiere', { arg: 'ofertas', sub: plural(h.offers, 'oferta', 'ofertas') })] : []),
  ];
  const cards: Card[] = [
    { id: 'puesto', name: 'Directiva', value: `${v.board} %`, tone: v.board < 35 ? 'red' : v.board < 55 ? 'gold' : 'mint', body: `<section class="panel"><h3>Tu puesto ${v.form.length ? `<span class="last5">${v.form.map((f) => `<i class="${f}">${f}</i>`).join('')}</span>` : ''}</h3><div class="gauges">${meter('Directiva', v.board, v.boardMood, [v.limits.sack, v.limits.ultimatum])}${meter('Afición', v.fans, v.fansMood)}</div><p class="fine">Por debajo de ${v.limits.ultimatum} % hay ultimátum. Por debajo de ${v.limits.sack} %, despido.</p>${v.real ? `<h3>Cómo te encuentras al club</h3>${realLine(v.real)}` : ''}</section>` },
    { id: 'metas', name: 'Objetivos', value: `${v.goals.filter((g) => g.ok).length} de ${v.goals.length}`, tone: 'gold', body: `<section class="panel"><h3>Objetivos del curso</h3>${goalRows(v.goals)}</section>` },
    { id: 'noticias', name: 'Noticias', value: v.notes[0] ? v.notes[0].when : 'Nada nuevo', tone: 'blue', body: newsPanel },
    ...(offers ? [{ id: 'ofertas', name: 'Te quieren', value: plural(h.offers, 'club', 'clubes'), tone: 'violet', body: offers }] : []),
  ];
  const open = cards.some((c) => c.id === sheet) || sheet === '' ? sheet : 'puesto';
  const shown = cards.find((c) => c.id === open);
  return `<div class="col dt-main">${v.ultimatum ? `<section class="panel alarm keep" role="alert"><h3>Ultimátum</h3><p>Suma <b>${Math.max(0, v.ultimatum.need - v.ultimatum.got)}</b> puntos en ${v.ultimatum.left} ${v.ultimatum.left === 1 ? 'partido' : 'partidos'} o la directiva te destituye.</p></section>` : ''}
    ${n ? `<section class="panel next"><p class="over"><b>${esc(n.competition)}</b><span>${esc(n.round)} · Fecha ${v.progress}</span></p>
      <div class="versus"><div>${crest(n.home, 58)}<b>${esc(n.home.name)}</b></div><em>VS</em><div>${crest(n.away, 58)}<b>${esc(n.away.name)}</b></div></div>
      <p class="role">${n.odds}</p><p class="scout">${esc(n.coach)}: ${esc(n.rival.name)}. ${esc(n.rival.tip)}</p><div class="actions">${playButtons()}</div></section>` : ''}
    <section class="panel keep todo"><h3>Antes del partido <span>${todo.length ? plural(todo.length, 'pendiente', 'pendientes') : 'Todo listo'}</span></h3>${todo.length ? `<div class="stack">${todo.join('')}</div>` : ''}<div class="actions">${btn('tab', 'Ver la pizarra', { arg: 'tactica' })}</div></section>
    ${full ? '' : `${urgent.map(urgentCard).join('')}${press ? pressCard(press) : ''}`}</div>
  <div class="col side info keep"><div class="facts-grid">${cards.map((c) => `<button class="tile ${c.tone} ${c.id === open ? 'on' : ''}" data-cmd="dt-sheet" data-arg="${c.id}" aria-expanded="${c.id === open}"><small>${c.name}</small><b>${esc(c.value)}</b></button>`).join('')}<button class="tile violet" data-cmd="tab" data-arg="mensajes"><small>Buzón y redes</small><b>${h.mail ? plural(h.mail, 'nuevo', 'nuevos') : 'Al día'}</b></button></div>
  ${shown ? `<div class="sheet-open">${shown.body.replace('class="panel', 'class="panel keep')}</div>` : ''}</div>`;
}

const none = (what: string): string => `<section class="panel wide"><h3>Sin equipo</h3><p>${what}</p><div class="actions">${btn('tab', 'Ver banquillos', { arg: 'banquillos', tone: 'go' })}</div></section>`;
function money(st: CareerState): string {
  if (D.headView(st).jobless) return none('Cuando firmes por un club verás aquí sus cuentas.');
  const v = D.moneyView(st);
  return `<div class="col"><section class="panel"><h3>Reparto de fondos <span>${v.split.share} / ${100 - v.split.share}</span></h3>
    <div class="split"><div><small>Presupuesto de fichajes</small><b id="split-a">${v.transfers}</b></div><div><small>Sueldos nuevos por semana</small><b id="split-b">${v.room}</b></div></div>
    <input type="range" id="dt-split" min="${v.split.min}" max="${v.split.max}" step="${v.split.step}" value="${v.split.share}" data-pot="${v.pot}" aria-label="Parte de los fondos para fichajes, en porcentaje">
    <p class="ends"><span>Más sueldos</span><span>Más fichajes</span></p>
    <p class="fine">Es el mismo dinero: lo que quitas de un lado va al otro. Los sueldos nuevos sirven para fichar y renovar; los traspasos, los ayudantes, la cantera y las rescisiones salen de fichajes.</p></section>
    <section class="panel"><h3>Presupuesto salarial</h3><p class="tie"><span>Pagas cada semana</span><b>${v.bill}</b></p><p class="tie"><span>Tope semanal</span><b>${v.wageBudget}</b></p><div class="gauge" role="img" aria-label="Usado el ${v.used} %"><u style="width:${Math.min(100, v.used)}%"></u></div><p class="fine">Usas el ${v.used} % de lo que la directiva te deja pagar.</p></section></div>
  <div class="col"><section class="panel"><h3>Dinero del club</h3><p class="bigmoney ${v.red ? 'dn' : ''}">${v.wealth}</p><p class="fine">En caja: ${v.balance}. Apartado para fichar: ${v.transfers}.</p><p class="fine">Estadio al ${v.crowd} %: la gente viene más si está contigo y si encadenas victorias.</p>
    ${v.season.map((f) => `<p class="tie"><span>${f.name}</span><b class="${f.value > 0 ? 'up' : 'dn'}">${f.text}</b></p>`).join('') || '<p class="fine">El curso acaba de empezar.</p>'}<p class="tie total"><span>Balance del curso</span><b class="${v.good ? 'up' : 'dn'}">${v.total}</b></p></section>
    ${v.last.length ? `<section class="panel"><h3>Últimas fechas</h3>${v.last.map((s) => `<p class="tie"><small>${s.when}</small><span>${s.home ? 'Partido en casa' : 'Sin taquilla'}</span><b class="${s.good ? 'up' : 'dn'}">${s.total}</b></p>`).join('')}</section>` : ''}</div>`;
}

/** Jugador abierto en la lista. Es de la pantalla, no de la partida. */
let open = '';
export const toggleRow = (id: string): void => { open = open === id ? '' : id; };
function squad(st: CareerState): string {
  const v = D.squadView(st);
  const { nation } = D.headView(st);
  if (!v) return none('Cuando firmes por un club verás aquí a tu gente.');
  return `<section class="panel wide squad"><h3>${esc(v.club.name)} <span>${v.formation} · ${esc(v.style)}</span></h3><p class="fine">Toca a un jugador para ver cómo está, hablar con él${nation ? '' : ' y llevar su contrato'}.${v.auto ? ` Fijos en el once: ${v.picks} de ${v.maxPicks}.` : ''}${v.ending ? ` <b class="dn">${v.ending} ${v.ending === 1 ? 'acaba' : 'acaban'} contrato este verano y se ${v.ending === 1 ? 'irá' : 'irán'} gratis.</b>` : ''}</p>
  ${v.rows.map((r) => `<div class="man ${r.id === open ? 'open' : ''}"><button data-cmd="dt-row" data-arg="${r.id}" aria-expanded="${r.id === open}"><i>${r.position}</i><b>${r.starts ? '<u title="Titular">●</u> ' : ''}${esc(r.name)}${r.pinned ? ' 📌' : ''}${r.loan ? ' <small>cedido</small>' : r.listed ? ` <small>en ${r.listed === 'venta' ? 'venta' : 'cesión'}</small>` : ''}</b><small class="${r.shape.out ? 'dn' : ''}">${r.shape.out ? '🚑 ' : `${r.shape.mood.icon} `}${r.age} años${r.young ? ' · joven' : ''}</small>${energyBar(r.shape.energy)}${nation ? '<small></small><small></small>' : `<small class="${r.ending ? 'dn' : ''}">${r.until}</small><small class="${r.dear ? 'dn' : ''}">${r.wage}/sem</small>`}<em class="pill">${r.ovr}</em></button>
    ${r.id === open ? `<div class="man-do">${characterCard(st, r.id)}<p class="fine">${nation ? 'Está con su club entre fecha y fecha.' : ''}</p><p class="fine" ${nation ? 'hidden' : ''}>Vale ${r.value}. ${r.loan ? `Cedido por el ${esc(r.loan.from)} hasta el verano.` : `Contrato hasta el verano de ${r.until}.`}${r.dear ? ' Cobra por encima de su precio.' : ''}</p><div class="dtfacts"><span>Ánimo<b>${r.shape.mood.text}</b></span><span>Forma<b class="${r.shape.up ? 'up' : r.shape.down ? 'dn' : ''}">${r.shape.form}</b></span><span>Partidos<b>${r.shape.apps}</b></span><span>Goles y pases<b>${r.shape.goals} + ${r.shape.assists}</b></span><span>Nota<b>${r.shape.rating}</b></span></div>${r.shape.out ? `<p class="fine dn">${esc(r.shape.out)}.</p>` : ''}${r.shape.promise ? `<p class="fine">Le prometiste minutos: quedan ${r.shape.promise} partidos.</p>` : ''}
    ${v.chats.list.map((c) => btn('dt-chat', c.name, { arg: `${c.id}:${r.id}`, sub: c.text, off: v.chats.left <= 0 })).join('')}${v.auto ? btn('dt-pin', r.pinned ? 'Dejar de fijar' : 'Fijar en el once', { arg: r.id }) : ''}${nation ? '' : `${r.renew ? btn('dt-renew', `Renovar hasta ${r.renew.until}`, { arg: r.id, sub: `Pide ${r.renew.wage}/sem${r.renew.fits ? '' : ': no te cabe'}`, off: !r.renew.fits, tone: r.renew.fits ? 'go' : '' }) : ''}${r.loan ? btn('tr-keep', 'Comprarlo ya', { arg: r.id, sub: r.loan.option, off: !r.loan.fits }) : `${btn('tr-list', r.listed === 'venta' ? 'Quitar de la venta' : 'Poner en venta', { arg: `${r.id}:${r.listed === 'venta' ? 'no' : 'venta'}` })}${btn('tr-list', r.listed === 'cesion' ? 'Ya no cederlo' : 'Ofrecer cedido', { arg: `${r.id}:${r.listed === 'cesion' ? 'no' : 'cesion'}` })}${btn('dt-release', 'Rescindir', { arg: r.id, sub: `Cuesta ${r.out}` })}`}`}</div>` : ''}</div>`).join('')}</section>`;
}

function market(st: CareerState): string {
  const v = D.marketView(st);
  const h = D.headView(st);
  return `<div class="col">${v.offers.length ? `<section class="panel" data-open><h3>Te quieren</h3><div class="vacants">${v.offers.map(offerCard).join('')}</div></section>` : ''}
    <section class="panel"><h3>Banquillos vacíos <span>${v.open.length}</span></h3>${v.open.length ? `<p class="fine">Responden tras la próxima fecha. Te quedan ${v.left} candidaturas.</p>` : '<p class="fine">Ahora mismo nadie busca entrenador. Cuando un club despida al suyo, saldrá aquí.</p>'}
    <div class="vacants">${v.open.map((j) => jobCard(j, btn('dt-apply', j.applied ? 'Candidatura enviada' : 'Presentar candidatura', { arg: j.club.id, off: j.applied || v.left <= 0, tone: j.good && !j.applied ? 'go' : '' }), `${j.interim ? ` · Interino: ${esc(j.interim)}` : ''} · Deciden en ${j.left} ${j.left === 1 ? 'fecha' : 'fechas'}`)).join('')}</div></section></div>
  <div class="col"><section class="panel"><h3>${esc(v.league)} <span>Quién peligra</span></h3>${v.rows.map((r) => `<p class="tie bench ${r.mine ? 'mine' : ''}">${crest(r.club, 22)}<span>${esc(r.name)}<small>${esc(r.club.name)} · ${esc(r.style)}</small></span><b class="${r.safe < 35 ? 'dn' : r.safe < 55 ? '' : 'up'}">${r.state}</b></p>`).join('')}</section>
    <section class="panel"><h3>Movimientos</h3>${news(v.notes, 'Todavía no ha caído nadie.')}</section>
    ${v.stints.length ? `<section class="panel"><h3>Tu trayectoria</h3>${v.stints.map((s) => `<p class="tie bench">${crest(s.club, 22)}<span>${esc(s.club.name)}<small>${s.years}${s.why ? ` · ${s.why}` : ''}</small></span><b>${s.won}-${s.drawn}-${s.lost}${s.titles ? ` · 🏆 ${s.titles}` : ''}</b></p>`).join('')}<p class="fine">Victorias, empates y derrotas.</p>${h.jobless ? '' : `<div class="actions">${btn('dt-resign', 'Dimitir')}</div>`}</section>` : ''}</div>`;
}

export function dtReport(st: CareerState, full: boolean): string {
  const v = D.dtReportView(st);
  if (!v) return '';
  const { report: r, swing: s } = v;
  return `<main class="flow"><section class="panel report ${r.outcome.toLowerCase()}"><p class="over">${esc(r.competition)}<span>${r.outcome}</span></p>
  <div class="score">${crest(r.homeClub, 60)}<b>${esc(r.homeClub.name)}</b><strong>${r.score[0]} – ${r.score[1]}</strong><b>${esc(r.awayClub.name)}</b>${crest(r.awayClub, 60)}</div>
  ${r.penalties ? `<p class="center">Pasa ${esc(r.penalties === r.home ? r.homeClub.name : r.awayClub.name)} por penaltis</p>` : ''}
  ${s ? `<div class="swing"><div><small>Directiva</small><b>${v.board} %</b><i class="${s.boardUp ? 'up' : 'dn'}">${s.board}</i></div><div><small>Afición</small><b>${v.fans} %</b><i class="${s.fansUp ? 'up' : 'dn'}">${s.fans}</i></div><div><small>Caja</small><b class="${s.moneyUp ? 'up' : 'dn'}">${s.money}</b><i>esta fecha</i></div></div>` : ''}
  ${v.ultimatum ? `<p class="note alarm-note">Ultimátum: te faltan ${Math.max(0, v.ultimatum.need - v.ultimatum.got)} puntos y quedan ${v.ultimatum.left} partidos.</p>` : ''}
  ${v.press ? (full ? pressDoor(v.press.when) : pressCard(v.press)) : ''}${matchSheet(r)}${news(v.notes, '')}<div class="actions">${btn('dt-next', 'Continuar', { tone: 'go big' })}</div></section></main>`;
}
export function dtFired(st: CareerState): string {
  const last = D.marketView(st).stints[0];
  return `<main class="flow"><section class="panel fired"><p class="over center"><b>Comunicado oficial</b></p><h1>Destituido</h1>${last ? `<div class="center">${crest(last.club, 70)}</div><p>El ${esc(last.club.name)} prescinde de tus servicios tras ${last.played} partidos: ${last.won} victorias, ${last.drawn} empates y ${last.lost} derrotas.</p>` : ''}
  <p>Tu prestigio baja y toca volver a empezar. Ya hay clubes más modestos preguntando por ti.</p><div class="actions">${btn('dt-next', 'Ver ofertas', { tone: 'go big' })}</div></section></main>`;
}
/** Las selecciones que te llaman en verano: hay que contestar antes de abrir el curso. */
const calls = (st: CareerState): string => { const list = D.offersView(st); return list.length ? `<h3>Te quieren <span>${list.length}</span></h3><div class="vacants">${list.map(offerCard).join('')}</div>` : ''; };
export function dtReview(st: CareerState): string {
  const v = D.dtReviewView(st);
  if (!v) return '';
  if (!v.club) return `<main class="flow"><section class="panel"><h1>Termina el curso ${v.season}</h1><p>Lo viste desde el sofá. En verano se mueven los banquillos.</p>${calls(st)}<div class="actions">${btn('dt-next', 'Nuevo curso', { tone: 'go big' })}</div></section></main>`;
  return `<main class="flow"><section class="panel review"><p class="over">Temporada ${v.season}<span>${esc(v.competition)}</span></p><div class="score">${crest(v.club, 66)}<h1>${v.position}.º puesto</h1></div>
  ${v.honours.map((h) => `<p class="note">🏆 ${esc(h)}</p>`).join('')}${v.notes.map((n) => `<p class="note">${esc(n)}</p>`).join('')}
  <div class="swing"><div><small>Directiva</small><b>${v.board} %</b></div><div><small>Afición</small><b>${v.fans} %</b></div><div><small>Prestigio</small><b>${v.fame[1]}</b><i class="${v.fame[1] >= v.fame[0] ? 'up' : 'dn'}">antes ${v.fame[0]}</i></div></div>
  ${v.fired ? '<p class="note alarm-note">La directiva no sigue contigo: quedas sin equipo.</p>' : ''}
  <h3>Lo que te pidieron</h3>${goalRows(v.goals)}
  ${v.nation ? '' : '<h3>Cuentas del curso</h3>'}${v.flows.map((f) => `<p class="tie"><span>${f.name}</span><b class="${f.value > 0 ? 'up' : 'dn'}">${f.text}</b></p>`).join('')}
  ${v.leavers.length ? `<h3>Se marchan <span>${v.leavers.length}</span></h3><p>${esc(v.leavers.join(', '))}. Sus puestos los cubren chicos del club.</p>` : ''}
  ${v.fired || v.nation ? '' : `<h3>Para el curso que viene</h3><p class="tie"><span>Presupuesto de fichajes</span><b>${v.grant.transfers}</b></p><p class="tie"><span>Sueldos nuevos por semana</span><b>${v.grant.room}</b></p>`}
  ${calls(st)}<div class="actions">${btn('dt-next', v.fired ? 'Buscar equipo' : 'Nuevo curso', { tone: 'go big' })}</div></section></main>`;
}
