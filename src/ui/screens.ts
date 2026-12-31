import { headerExit } from './exit.ts';
import type { Game } from '../app/game.ts';
import * as V from '../app/views.ts';
import { keyboard, keyText, layout, LAYOUT_NAMES } from './keys.ts';
import { isCoarse, TOUCH_KEYS } from './touch.ts';
import { museum, shadowPanel } from './museum.ts';
import { agentPanel, aimsPanel, chapterPanel, numberPanel, personaPanel } from './journey.ts';
import { peoplePanel, pledgeCard } from './memory.ts';
import type { CareerState, Difficulty } from '../types/index.ts';
import { feed, goalCard, rivalPanel } from './story.ts';
import { bootColor } from '../app/life.ts';
import { specialMatch } from '../app/story.ts';
import { bar, btn, crest, esc, hero } from './kit.ts';


/** El gajo de un balón, cortado por un regate que sube. */
const isotype = (): string => `<svg class="iso" viewBox="25 25 58 53" aria-hidden="true"><mask id="iso-cut"><rect width="108" height="108" fill="#fff"/><path d="M34,76L54,52L62,60L82,34" fill="none" stroke="#000" stroke-width="6.5"/></mask><path mask="url(#iso-cut)" d="M54.0,28.0L29.27,45.97L38.72,75.03L69.28,75.03L78.73,45.97z" fill="#c8f04b" stroke="#c8f04b" stroke-width="4" stroke-linejoin="round"/></svg>`;
export const title = (game: Game): string => `
<main class="title"><canvas id="title-scene" aria-hidden="true"></canvas>
  <div class="logo" aria-label="Dorsal">${isotype()}${[...'Dorsal'].map((c, i) => `<b style="--i:${i}">${c}</b>`).join('')}</div>
  <p class="tag">De la cancha del barrio al último baile.</p>
  <div class="stack">
    ${game.hasSave() ? btn('resume', 'Continuar carrera', { tone: 'go' }) : ''}
    ${btn('create', 'Nueva carrera', { tone: game.hasSave() ? '' : 'go' })}
    ${btn('quick', 'Partido rápido')}
    ${btn('practice', 'Campo de práctica')}
    ${btn('import', 'Importar partida')}
  </div>
  <p class="fine">Proyecto personal, sin relación con clubes, ligas, jugadores ni con Savassi Limited.</p>
</main>`;

/** Las primeras, siempre a la vista; en el celular el resto se abre con «Más». */
const TABS = [['semana', 'Semana'], ['tabla', 'Tabla'], ['vida', 'Vida'], ['jugadas', 'Jugadas'], ['equipo', 'Equipo'], ['redes', 'Redes'], ['contrato', 'Contrato'], ['historial', 'Museo'], ['ajustes', 'Ajustes']] as const;
const MAIN_TABS = 4;

export function shell(st: CareerState, tab: string, body: string): string {
  const p = V.playerView(st);
  const m = tab === 'semana' ? V.nextMatchView(st) : null;
  const more = TABS.findIndex(([id]) => id === tab) >= MAIN_TABS;
  return `<header class="top"><div class="who">${crest(p.club, 34)}<div><b>${esc(p.name)}</b><small>${esc(p.club.name)}${p.loan ? ' (cedido)' : ''} · ${p.age} años · ${p.stage}</small></div></div>
  <nav>${TABS.map(([id, name], i) => `<button data-cmd="tab" data-arg="${id}" class="${id === tab ? 'on' : ''} ${i >= MAIN_TABS ? 'extra' : ''}">${name}</button>`).join('')}<button data-cmd="more" class="more ${more ? 'on' : ''}" aria-haspopup="true">Más</button></nav>
  <div class="cash"><small>Caja</small><b>${p.bank}</b></div>${headerExit(tab)}</header><main class="hub" style="--club:${esc(p.club.primary)};--trim:${esc(p.club.secondary)}">${body}</main>${m ? `<div class="playbar">${playButtons(m.canPlay)}</div>` : ''}`;
}
const playButtons = (can: boolean): string => `${btn('play', 'Jugar partido', { tone: 'go big', off: !can })}${btn('sim', 'Simular')}${btn('skip', 'Simular 5')}`;

export function playerCard(st: CareerState): string {
  const p = V.playerView(st);
  return `<section class="panel card"><h3 class="phone">Tu jugador</h3><div class="cardtop">${hero(p.look, p.club, p.jersey, { size: 168, energy: p.energy, boots: bootColor(st), keeper: p.positionShort === 'POR' })}
    <div class="ovr"><small>OVR</small><b>${p.ovr}</b><span>${p.positionShort}</span></div></div>
    <p class="status">${p.status}${p.potential ? `<small>Techo según ojeadores: ${p.potential}</small>` : `<small>Mejor OVR: ${p.peak}</small>`}</p>
    ${bar('Energía', p.energy)}${bar('Moral', p.morale)}${bar('Cuidado físico', p.care)}
    <dl><dt>Forma</dt><dd>${p.form}</dd><dt>Valor</dt><dd>${p.value}</dd><dt>Fama</dt><dd>${p.reputation}</dd><dt>Riesgo de lesión</dt><dd>${p.risk} %</dd></dl></section>`;
}

export function week(st: CareerState): string {
  const p = V.playerView(st);
  const m = V.nextMatchView(st);
  if (!m) return playerCard(st);
  const left = m.actionsLeft;
  const special = specialMatch(st);
  // `how` es cómo se juega; en el celular solo queda para qué sirve.
  const act = (arg: string, name: string, how: string, gain: string, off = false) => `<button class="btn" data-cmd="act" data-arg="${arg}" ${off || left <= 0 ? 'disabled' : ''}><span>${name}</span><small><i class="how">${how} · </i>${gain}</small></button>`;
  return `<div class="mini"><span><small>OVR</small><b>${p.ovr}</b></span><span><small>Energía</small><b>${p.energy}</b></span><span><small>Moral</small><b>${p.morale}</b></span><span><small>Forma</small><b>${p.form}</b></span></div>${playerCard(st)}
  <div class="col">
  <section class="panel next"><p class="over"><b>${esc(m.competition)} · ${m.round}${special ? ` <em class="tagline">${esc(special)}</em>` : ''}</b><span>Fecha ${m.progress}</span></p>
    <div class="versus"><div>${crest(m.home, 74)}<b>${esc(m.home.name)}</b><small>${m.home.ovr}</small></div><em>vs</em><div>${crest(m.away, 74)}<b>${esc(m.away.name)}</b><small>${m.away.ovr}</small></div></div>
    <p class="role">${esc(m.role)}${m.street ? ' · 5 contra 5 en la calle' : ''}</p>
    <p class="scout"><b>${esc(m.style.name)}</b> ${esc(m.style.tip)}</p>
    ${p.academy ? `<p class="note">${esc(p.academy)}</p>` : ''}${goalCard(st)}${pledgeCard(st)}
    <div class="actions">${playButtons(m.canPlay)}</div></section>
  ${p.injury ? `<section class="panel hurt keep"><h3>${p.injury.name} <span>${p.injury.left} ${p.injury.left === 1 ? 'fecha' : 'fechas'}</span></h3>
    <p>${p.injury.playing ? 'Has vuelto antes del alta: juegas mermado y con riesgo alto de recaída.' : 'Las fechas pasan simulando. Volver antes del alta es posible al final, y peligroso.'}</p>
    <div class="actions">${btn('physio', p.injury.treated ? 'Fisio ya contratado' : `Fisio privado (${p.injury.physio})`, { off: !p.injury.canPay })}${btn('early', 'Forzar la vuelta', { tone: 'warn', off: !p.injury.canReturn })}</div></section>` : ''}
  <section class="panel keep"><h3>Tu semana <span>${left} ${left === 1 ? 'hueco' : 'huecos'}</span></h3><div class="grid">
    ${act('fisico', 'Físico', 'Circuito contrarreloj', 'ritmo, fuerza, aguante', !m.canTrain)}${act('tecnica', 'Técnica', p.positionShort === 'POR' ? 'Paradas' : 'Uno contra uno', p.positionShort === 'POR' ? 'reflejos' : 'remate, regate', !m.canTrain)}
    ${act('tactica', 'Táctica', 'Rondo de pases', 'pase, visión', !m.canTrain)}${act('balon-parado', 'Balón parado', 'Faltas con barrera', 'remate', !m.canTrain)}
    ${act('descansar', 'Descansar', 'Respira a ritmo', '+Energía')}${act('vestuario', 'Vestuario', 'Escucha a dos compañeros', '+Vestuario')}
    ${act('hablar-dt', 'Hablar con el DT', 'Elige bien el tono', 'más minutos')}${V.isYouth(st) ? act('plaza', 'La plaza', 'Charla con el barrio', 'afición y carisma') : act('prensa', 'Prensa', 'Tres preguntas', 'afición y carisma')}${act('familia', 'Los tuyos', 'Alguien te llama', '+Moral')}</div><div class="places">${btn('practice', 'Campo de práctica', { sub: 'Sin gastar hueco' })}${btn('park', 'El Parque', { sub: 'Un reto por fecha, con premio' })}</div></section>
  </div>
  <div class="col side">${aimsPanel(st)}${chapterPanel(st)}${peoplePanel(st)}${shadowPanel(st)}${rivalPanel(st)}<section class="panel"><h3>Relaciones</h3>${p.relations.map((r) => bar(r.name, r.value)).join('')}</section>${personaPanel(st)}
  <section class="panel"><h3>Atributos</h3>${p.attributes.map((a) => bar(a.name, a.value, 'attr')).join('')}</section>
  <section class="panel feed"><h3>Últimas noticias</h3>${feed(st)}${st.log.slice(0, 7).map((l) => `<p>${esc(l)}</p>`).join('') || '<p>Todo está por escribir.</p>'}</section></div>`;
}

const groupRows = (rows: NonNullable<ReturnType<typeof V.clubWorldView>>['rows']): string => `<table><tbody>${rows.map((r) => `<tr class="${r.mine ? 'mine' : ''} ${r.through ? 'euro' : ''}"><td>${r.position}</td><td>${crest(r.club, 22)} ${esc(r.club.name)}</td><td>${r.played}</td><td>${r.goalsFor - r.goalsAgainst}</td><td><b>${r.points}</b></td></tr>`).join('')}</tbody></table>`;
function clubWorld(st: CareerState): string {
  const g = V.clubWorldView(st);
  return g ? `<section class="panel"><h3>${esc(g.name)}</h3>${groupRows(g.rows)}</section>` : '';
}
function national(st: CareerState): string {
  const n = V.nationalView(st);
  if (!n) return '';
  return `<section class="panel"><h3>${esc(n.name)} <span>${n.caps} · ${n.goals}</span></h3>${bar('Crédito con el seleccionador', n.standing)}
  ${n.rows.length ? `<p class="fine">${esc(n.competition)}</p>${groupRows(n.rows)}` : ''}</section>`;
}

export function table(st: CareerState): string {
  const t = V.tableView(st);
  return `<section class="panel wide"><h3>${esc(t.name)}</h3><table><thead><tr><th></th><th>Club</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts</th></tr></thead><tbody>
  ${t.rows.map((r) => `<tr class="${r.mine ? 'mine' : ''} ${r.position <= t.up ? 'euro' : r.zone} ${r.position > t.rows.length - t.down ? 'down' : ''}"><td>${r.position}</td><td>${crest(r.club, 22)} ${esc(r.club.name)}</td><td>${r.played}</td><td>${r.won}</td><td>${r.drawn}</td><td>${r.lost}</td><td>${r.goalsFor - r.goalsAgainst}</td><td><b>${r.points}</b></td></tr>`).join('')}</tbody></table>
  <p class="fine">${t.up ? 'Borde verde: ascenso.' : t.south ? 'Borde verde: Copa Libertadores.' : t.europe ? 'Borde verde: Champions League. Naranja: Europa League. Azul: Conference League.' : ''}${t.down ? ' Borde rojo: descenso.' : ''}</p></section>
  <div class="col">${clubWorld(st)}${national(st)}${V.cupsView(st).map((c) => `<section class="panel"><h3>${esc(c.name)}</h3>${c.ties.map((x) => `<p class="tie ${x.mine ? 'mine' : ''}"><small>${x.round}</small><span>${esc(x.home.name)}</span><b>${x.score}</b><span>${esc(x.away.name)}</span></p>`).join('')}</section>`).join('')}</div>`;
}

export function squad(st: CareerState): string {
  const s = V.squadView(st);
  return `<section class="panel wide"><h3>${esc(s.club.name)} <span>${s.formation} · DT ${esc(s.coach)}</span></h3><table><thead><tr><th>N.º</th><th>Jugador</th><th>Pos.</th><th>Edad</th><th>OVR</th></tr></thead><tbody>
  ${s.rows.map((r) => `<tr class="${r.mine ? 'mine' : ''}"><td>${r.jersey}</td><td>${esc(r.name)}</td><td>${r.position}</td><td>${r.age}</td><td><b class="pill">${r.ovr}</b></td></tr>`).join('')}</tbody></table></section><div class="col">${numberPanel(st)}</div>`;
}

export function contract(st: CareerState): string {
  const c = V.contractView(st);
  return `<section class="panel"><h3>Contrato <span>${c.kind}</span></h3><dl class="big"><dt>Club dueño</dt><dd>${esc(c.owner)}</dd><dt>Sueldo por fecha</dt><dd>${c.wage}</dd><dt>Prima por gol</dt><dd>${c.goal}</dd><dt>Prima portería a cero</dt><dd>${c.cleanSheet}</dd>${c.titleBonus ? `<dt>Prima por título</dt><dd>${c.titleBonus}</dd>` : ''}${c.promise ? `<dt>Papel prometido</dt><dd>${c.promise}</dd>` : ''}${c.buyOption ? `<dt>Opción de compra</dt><dd>${c.buyOption}</dd>` : ''}<dt>Hasta</dt><dd>Verano de ${c.until}</dd><dt>Cláusula</dt><dd>${c.clause ?? 'Sin cláusula'}</dd><dt>Valor de mercado</dt><dd>${c.value}</dd><dt>Ganado en tu carrera</dt><dd>${c.earnings}</dd></dl></section>
  <div class="col">${agentPanel(st)}<section class="panel"><h3>Negociar la cláusula <span>Una vez por temporada</span></h3><p>Baja: salir será fácil, pero cobras menos. Blindada: cobras más y casi nadie podrá pagarla.</p>
  ${c.options.map((o) => btn('clause', `${{ rebajada: 'Rebajar', estandar: 'Estándar', blindada: 'Blindar' }[o.policy]} · ${o.clause}`, { arg: o.policy, sub: o.current ? 'Actual' : `Sueldo ${o.pay > 0 ? '+' : ''}${o.pay} %`, off: !c.canNegotiate || o.current })).join('')}
  <p class="fine">Margen del club: ${c.range}.${c.canNegotiate ? '' : ' Ahora no se puede negociar.'}</p></section>
  <section class="panel"><h3>Patrocinadores</h3>${c.sponsors.map((s) => `<p class="tie"><span>${esc(s.brand)}</span><b>${s.pay} por fecha</b></p>`).join('') || '<p>Ninguno todavía. Llegan con la fama y el carisma.</p>'}</section></div>`;
}

export function history(st: CareerState): string {
  const rows = V.historyView(st);
  const h = V.honoursView(st);
  return `<section class="panel enter-hall"><p><b>Tu museo</b><br>Copas, camisetas, botas y récords, en una sala para recorrer.</p>${btn('hall', 'Entrar al museo', { tone: 'go' })}</section><div class="halls"><section class="panel wide"><h3>Temporadas</h3><table><thead><tr><th>Curso</th><th>Club</th><th>PJ</th><th>G</th><th>A</th><th>Nota</th><th>OVR</th></tr></thead><tbody>
  ${rows.map((r) => `<tr><td>${r.season}</td><td>${crest(r.club, 22)} ${esc(r.club.name)}${r.loan ? ' (c)' : ''}</td><td>${r.appearances}</td><td>${r.goals}</td><td>${r.assists}</td><td>${r.averageRating?.toFixed(2) ?? '–'}</td><td>${r.ovr}</td></tr>`).join('') || '<tr><td colspan="7">Tu primera temporada está en marcha.</td></tr>'}</tbody></table></section>
  <section class="panel"><h3>Palmarés</h3>${trophies(h)}</section></div><div class="halls">${museum(st)}</div>`;
}
export const trophies = (h: ReturnType<typeof V.honoursView>): string =>
  h.map((x) => `<p class="trophy ${x.individual ? 'solo' : ''}"><b>${esc(x.name)}</b><small>${x.year}${x.club ? ` · ${esc(x.club)}` : ''}</small></p>`).join('') || '<p>La vitrina espera.</p>';

const LEVELS: [Difficulty, string][] = [['auto', 'Se adapta'], ['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil'], ['leyenda', 'Leyenda']];
export const settings = (half: number, muted: boolean, offside: boolean, difficulty: Difficulty, music: boolean): string => `<section class="panel"><h3>Partido</h3><p>Duración de cada parte</p><div class="chips">${[60, 90, 120, 180].map((s) => `<button class="chip ${s === half ? 'on' : ''}" data-cmd="half" data-arg="${s}">${s / 60} min</button>`).join('')}</div>
  <p>Dificultad</p><div class="chips">${LEVELS.map(([id, name]) => `<button class="chip ${id === difficulty ? 'on' : ''}" data-cmd="difficulty" data-arg="${id}">${name}</button>`).join('')}</div><p class="fine">«Se adapta» mide cómo te va en los partidos que juegas y ajusta al rival.</p>
  <p>Encender o apagar</p><div class="chips">${([['mute', 'Sonido', !muted], ['music', 'Música', music], ['offside', 'Fuera de juego', offside]] as const).map(([cmd, name, on]) => `<button class="chip ${on ? 'on' : ''}" data-cmd="${cmd}" aria-pressed="${on}">${name}: ${on ? 'sí' : 'no'}</button>`).join('')}</div></section>
  <section class="panel"><h3>Partida</h3><p>Se guarda sola en este navegador. Exporta una copia para no perderla o pasarla a otro.</p><div class="stack">${btn('export', 'Exportar partida')}${btn('import', 'Importar partida')}${btn('title', 'Volver a la portada')}</div></section>
  <section class="panel wide"><h3>Controles</h3>${isCoarse() ? '' : keyChoice()}${controls()}<div class="actions">${btn('tutorial', 'Repetir el tutorial')}</div></section>`;

const KEYS: [string, string][] = [['WASD', 'Moverse'], ['Mayús', 'Correr'], ['Espacio', 'Pase: más tiempo, más fuerte y más lejos · Sin balón: mantener presiona, o pedirla'], ['K', 'Tiro: mantener da fuerza · Balón suelto o por arriba: carga y remata al llegar; con la dirección hacia tu campo, de chilena · Si lo tiene el rival: barrida'], ['L', 'Pase al espacio (mantener): más barra, más fuerte y más largo'], ['I', 'Elevado (mantener): vaselina, centro o cambio de juego'], ['Con balón', 'Pase, tiro y elevado miran a dónde apuntas: a portería, los tres tiran; a tu gente, los tres pasan'], ['En tu córner', 'WASD elige dónde cae · I centro, Espacio raso, K con rosca'], ['En un penalti', 'W o S apunta · K tiro, I picado, Espacio raso: mantener da fuerza · De portero, W o S elige tu lado'], ['J', 'Regate'], ['Mayús + J', 'Toque largo'], ['C', 'Proteger el balón'], ['E + K', 'Tiro con efecto'], ['Q', 'Sin balón: pedir ayuda para robar, o pedirla al hueco · Si llevas al equipo, cambiar de jugador'], ['1–5', 'Del autobús a ultraofensiva'], ['Esc', 'Pausa']];
const keyChoice = (): string => `<div class="chips">${LAYOUT_NAMES.map(([id, name]) => `<button class="chip ${id === layout() ? 'on' : ''}" data-cmd="keys" data-arg="${id}" aria-pressed="${id === layout()}">${name}</button>`).join('')}</div><p class="fine">${LAYOUT_NAMES.find(([id]) => id === layout())![2]}</p>${keyboard()}`;
export const controls = (): string => `<dl class="keys">${(isCoarse() ? TOUCH_KEYS : KEYS.map(([k, t]) => [keyText(k), keyText(t)])).map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl>`;
