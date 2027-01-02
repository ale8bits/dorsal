import { headerExit } from './exit.ts';
import type { Game } from '../app/game.ts';
import * as V from '../app/views.ts';
import { keyboard, keyText, layout, LAYOUT_NAMES } from './keys.ts';
import { isCoarse, TOUCH_KEYS } from './touch.ts';
import { museum } from './museum.ts';
import { agentPanel, numberPanel } from './journey.ts';
import type { CareerState, Difficulty, SceneLevel } from '../types/index.ts';
import { characterCard, looking } from './character.ts';
import { logo } from './logo.ts';
import { playButtons } from './week.ts';
import { levelPicker } from './scene.ts';
import { bar, btn, crest, esc } from './kit.ts';


const DOOR = {
  careers: 'M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 3-7 3-8 0zM10 13h4M10 17h4',
  quick: 'M13 2L5 14h6l-1 8 9-13h-6z', practice: 'M12 3a9 9 0 1 0 .1 0M12 8a4 4 0 1 0 .1 0M12 12h.1', import: 'M12 3v11M7 10l5 5 5-5M4 20h16',
} as const;
const door = (cmd: keyof typeof DOOR, label: string): string => `<button class="btn door" data-cmd="${cmd}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${DOOR[cmd]}"/></svg><span>${label}</span></button>`;
/** Arriba, lo que casi siempre se quiere; debajo, el resto a partes iguales. */
export const title = (game: Game): string => `
<main class="title"><canvas id="title-scene" aria-hidden="true"></canvas>
  ${logo()}
  <p class="tag">De la cancha del barrio al último baile.</p>
  <div class="stack">
    ${game.hasSave() ? btn('resume', 'Continuar carrera', { tone: 'go' }) : btn('create', 'Nueva carrera', { tone: 'go' })}
    <div class="doors">${game.hasSave() ? door('careers', 'Mis carreras') : ''}${door('quick', 'Partido rápido')}${door('practice', 'Campo de práctica')}${door('import', 'Importar partida')}</div>
  </div>
  <p class="fine">Proyecto personal, sin relación con clubes, ligas, jugadores ni con Savassi Limited.</p><span class="edition">v${V.VERSION}</span>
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
const groupRows = (rows: NonNullable<ReturnType<typeof V.clubWorldView>>['rows']): string => `<table><tbody>${rows.map((r) => `<tr class="${r.mine ? 'mine' : ''} ${r.through ? 'euro' : 'playoff' in r && r.playoff ? 'uel' : ''}"><td>${r.position}</td><td>${crest(r.club, 22)} ${esc(r.club.name)}</td><td>${r.played}</td><td>${r.goalsFor - r.goalsAgainst}</td><td><b>${r.points}</b></td></tr>`).join('')}</tbody></table>`;
function clubWorld(st: CareerState): string {
  const g = V.clubWorldView(st);
  return g ? `<section class="panel"><h3>${esc(g.name)}</h3>${groupRows(g.rows)}</section>` : '';
}
/** Fase de liga europea o grupo de la Libertadores. */
export function phase(st: CareerState): string {
  const g = V.phaseView(st);
  if (!g) return '';
  const { through, playoff } = g.cut;
  return `<section class="panel phase"><h3>${esc(g.name)}</h3>${groupRows(g.rows).replace('<table>', '<table class="tight">')}<p class="fine">Verde: pasan los ${through} primeros.${playoff > through ? ` Naranja: del ${through + 1} al ${playoff}, play-off.` : ''}</p></section>`;
}
function national(st: CareerState): string {
  const n = V.nationalView(st);
  if (!n) return '';
  return `<section class="panel"><h3>${esc(n.name)} ${st.manager ? '' : `<span>${n.caps} · ${n.goals}</span>`}</h3>${st.manager ? '' : bar('Crédito con el seleccionador', n.standing)}
  ${n.rows.length ? `<p class="fine">${esc(n.competition)}</p>${groupRows(n.rows)}` : ''}</section>`;
}

/** Lo que se mira cuando diriges una selección: su grupo y el cuadro del torneo. */
export const nationTable = (st: CareerState): string => `<div class="col">${national(st)}</div><div class="col">${cups(st)}</div>`;
export function table(st: CareerState): string {
  const t = V.tableView(st);
  return `<section class="panel wide"><h3>${esc(t.name)}</h3><table><thead><tr><th></th><th>Club</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>DG</th><th>Pts</th></tr></thead><tbody>
  ${t.rows.map((r) => `<tr class="${r.mine ? 'mine' : ''} ${r.position <= t.up ? 'euro' : r.zone} ${r.position > t.rows.length - t.down ? 'down' : ''}"><td>${r.position}</td><td>${crest(r.club, 22)} ${esc(r.club.name)}</td><td>${r.played}</td><td>${r.won}</td><td>${r.drawn}</td><td>${r.lost}</td><td>${r.goalsFor - r.goalsAgainst}</td><td><b>${r.points}</b></td></tr>`).join('')}</tbody></table>
  <p class="fine">${t.up ? 'Borde verde: ascenso.' : t.south ? 'Borde verde: Copa Libertadores.' : t.europe ? 'Borde verde: Champions League. Naranja: Europa League. Azul: Conference League.' : ''}${t.down ? ' Borde rojo: descenso.' : ''}</p></section>
  <div class="col">${phase(st)}${clubWorld(st)}${national(st)}${cups(st)}</div>`;
}
const cups = (st: CareerState): string => `${V.cupsView(st).map((c) => `<section class="panel"><h3>${esc(c.name)}</h3>${c.ties.map((x) => `<p class="tie ${x.mine ? 'mine' : ''}"><small>${x.round}</small><span>${esc(x.home.name)}</span><b>${x.score}</b><span>${esc(x.away.name)}</span></p>`).join('')}</section>`).join('')}`;

export function squad(st: CareerState): string {
  const s = V.squadView(st);
  return `<section class="panel wide"><h3>${esc(s.club.name)} <span>${s.formation} · DT ${esc(s.coach)}</span></h3><p class="fine">Toca un nombre para ver cómo es.</p><table><thead><tr><th>N.º</th><th>Jugador</th><th>Pos.</th><th>Edad</th><th>OVR</th></tr></thead><tbody>
  ${s.rows.map((r) => `<tr class="${r.mine ? 'mine' : ''}"><td>${r.jersey}</td><td>${r.mine ? esc(r.name) : `<button class="who" data-cmd="mate" data-arg="${esc(r.id)}" aria-expanded="${looking.id === r.id}">${esc(r.name)}</button>`}</td><td>${r.position}</td><td>${r.age}</td><td><b class="pill">${r.ovr}</b></td></tr>${!r.mine && looking.id === r.id ? `<tr class="soul-row"><td colspan="5">${characterCard(st, r.id)}</td></tr>` : ''}`).join('')}</tbody></table></section><div class="col">${numberPanel(st)}</div>`;
}

export function contract(st: CareerState): string {
  const c = V.contractView(st);
  return `<section class="panel"><h3>Contrato <span>${c.kind}</span></h3><dl class="big"><dt>Club dueño</dt><dd>${esc(c.owner)}</dd><dt>Sueldo por fecha</dt><dd>${c.wage}</dd>${st.player.position === 'POR' ? '' : `<dt>Prima por gol</dt><dd>${c.goal}</dd>`}<dt>Prima portería a cero</dt><dd>${c.cleanSheet}</dd>${c.titleBonus ? `<dt>Prima por título</dt><dd>${c.titleBonus}</dd>` : ''}${c.promise ? `<dt>Papel prometido</dt><dd>${c.promise}</dd>` : ''}${c.buyOption ? `<dt>Opción de compra</dt><dd>${c.buyOption}</dd>` : ''}<dt>Hasta</dt><dd>Verano de ${c.until}</dd><dt>Cláusula</dt><dd>${c.clause ?? 'Sin cláusula'}</dd><dt>Valor de mercado</dt><dd>${c.value}</dd><dt>Ganado en tu carrera</dt><dd>${c.earnings}</dd></dl></section>
  <div class="col">${agentPanel(st)}<section class="panel"><h3>Negociar la cláusula <span>Una vez por temporada</span></h3><p>Baja: salir será fácil, pero cobras menos. Blindada: cobras más y casi nadie podrá pagarla.</p>
  ${c.options.map((o) => btn('clause', `${{ rebajada: 'Rebajar', estandar: 'Estándar', blindada: 'Blindar' }[o.policy]} · ${o.clause}`, { arg: o.policy, sub: o.current ? 'Actual' : `Sueldo ${o.pay > 0 ? '+' : ''}${o.pay} %`, off: !c.canNegotiate || o.current })).join('')}
  <p class="fine">Margen del club: ${c.range}.${c.canNegotiate ? '' : ' Ahora no se puede negociar.'}</p></section>
  <section class="panel"><h3>Patrocinadores</h3>${c.sponsors.map((s) => `<p class="tie"><span>${esc(s.brand)}</span><b>${s.pay} por fecha</b></p>`).join('') || '<p>Ninguno todavía. Llegan con la fama y el carisma.</p>'}</section></div>`;
}

export function history(st: CareerState): string {
  const rows = V.historyView(st);
  const h = V.honoursView(st);
  const keeper = st.player.position === 'POR';
  return `<section class="panel enter-hall"><p><b>Tu museo</b><br>Copas, camisetas, botas y récords, en una sala para recorrer.</p>${btn('hall', 'Entrar al museo', { tone: 'go' })}</section><div class="halls"><section class="panel wide"><h3>Temporadas</h3><table><thead><tr><th>Curso</th><th>Club</th><th>PJ</th>${keeper ? '<th>A cero</th><th>Paradas</th>' : '<th>G</th><th>A</th>'}<th>Nota</th><th>OVR</th></tr></thead><tbody>
  ${rows.map((r) => `<tr><td>${r.season}</td><td>${crest(r.club, 22)} ${esc(r.club.name)}${r.loan ? ' (c)' : ''}</td><td>${r.appearances}</td>${keeper ? `<td>${r.cleanSheets}</td><td>${r.deeds?.saves ?? '–'}</td>` : `<td>${r.goals}</td><td>${r.assists}</td>`}<td>${r.averageRating?.toFixed(2) ?? '–'}</td><td>${r.ovr}</td></tr>`).join('') || '<tr><td colspan="7">Tu primera temporada está en marcha.</td></tr>'}</tbody></table></section>
  <section class="panel"><h3>Palmarés</h3>${trophies(h)}</section></div><div class="halls">${museum(st)}</div>`;
}
export const trophies = (h: ReturnType<typeof V.honoursView>): string =>
  h.map((x) => `<p class="trophy ${x.individual ? 'solo' : ''}"><b>${esc(x.name)}</b><small>${x.year}${x.club ? ` · ${esc(x.club)}` : ''}</small></p>`).join('') || '<p>La vitrina espera.</p>';

const LEVELS: [Difficulty, string][] = [['auto', 'Se adapta'], ['facil', 'Fácil'], ['normal', 'Normal'], ['dificil', 'Difícil'], ['leyenda', 'Leyenda']];
export const settings = (half: number, muted: boolean, offside: boolean, difficulty: Difficulty, music: boolean, scenes: SceneLevel, speaker: { on: boolean; name: string; choices: number }): string => `<section class="panel"><h3>Partido</h3><p>Duración de cada parte</p><div class="chips">${[60, 90, 120, 180].map((s) => `<button class="chip ${s === half ? 'on' : ''}" data-cmd="half" data-arg="${s}">${s / 60} min</button>`).join('')}</div>
  <p>Dificultad</p><div class="chips">${LEVELS.map(([id, name]) => `<button class="chip ${id === difficulty ? 'on' : ''}" data-cmd="difficulty" data-arg="${id}">${name}</button>`).join('')}</div><p class="fine">«Se adapta» mide cómo te va en los partidos que juegas y ajusta al rival.</p>
  ${levelPicker(scenes)}<p>Encender o apagar</p><div class="chips">${([['mute', 'Sonido', !muted], ['music', 'Música', music], ['offside', 'Fuera de juego', offside], ['voice', 'Comentarista', speaker.on]] as const).map(([cmd, name, on]) => `<button class="chip ${on ? 'on' : ''}" data-cmd="${cmd}" aria-pressed="${on}">${name}: ${on ? 'sí' : 'no'}</button>`).join('')}</div><p class="fine">${speaker.name ? `Narra ${esc(speaker.name)}. ${speaker.choices > 1 ? '<button class="chip" data-cmd="narrator">Otra voz ›</button>' : ''}` : 'Este navegador no tiene voces en español, así que no hay comentarista. En Microsoft Edge hay más de cuarenta, muy naturales y sin instalar nada: abre allí el juego (tu partida se pasa con Exportar e Importar).'}</p></section>
  <section class="panel"><h3>Partida <small class="ver">Dorsal v${V.VERSION}</small></h3><p>Se guarda sola en su espacio, hasta cinco carreras. Exporta una copia para no perderla o pasarla a otro.</p><div class="stack">${btn('careers', 'Mis carreras')}${btn('export', 'Exportar partida')}${btn('import', 'Importar partida')}${btn('title', 'Volver a la portada')}</div></section>
  <section class="panel wide"><h3>Controles</h3>${isCoarse() ? '' : keyChoice()}${controls()}<div class="actions">${btn('tutorial', 'Repetir el tutorial')}</div></section>`;

const KEYS: [string, string][] = [['WASD', 'Moverse'], ['Mayús', 'Correr'], ['Espacio', 'Pase: más tiempo, más fuerte y más lejos · Sin balón: mantener presiona, o pedirla'], ['K', 'Tiro: mantener da fuerza; un toque la suelta al momento, más suave (tiro o pase, según dónde estés) · Balón suelto o por arriba: carga y remata al llegar; con la dirección hacia tu campo, de chilena · Si lo tiene el rival: barrida'], ['L', 'Pase al espacio (mantener): más barra, más fuerte y más largo'], ['I', 'Elevado (mantener): vaselina, centro o cambio de juego'], ['Con balón', 'Pase, tiro y elevado miran a dónde apuntas: a portería, los tres tiran; a tu gente, los tres pasan'], ['En tu córner', 'WASD elige dónde cae · I centro, Espacio raso, K con rosca'], ['En un penalti', 'W o S apunta · K tiro, I picado, Espacio raso: mantener da fuerza · De portero, W o S elige tu lado'], ['J', 'Regate'], ['Mayús + J', 'Toque largo'], ['C', 'Proteger el balón'], ['E + K', 'Tiro con efecto'], ['Q', 'Sin balón: pedir ayuda para robar, o pedirla al hueco · Si llevas al equipo, cambiar de jugador'], ['1–5', 'Del autobús a ultraofensiva'], ['Esc', 'Pausa']];
const keyChoice = (): string => `<div class="chips">${LAYOUT_NAMES.map(([id, name]) => `<button class="chip ${id === layout() ? 'on' : ''}" data-cmd="keys" data-arg="${id}" aria-pressed="${id === layout()}">${name}</button>`).join('')}</div><p class="fine">${LAYOUT_NAMES.find(([id]) => id === layout())![2]}</p>${keyboard()}`;
export const controls = (): string => `<dl class="keys">${(isCoarse() ? TOUCH_KEYS : KEYS.map(([k, t]) => [keyText(k), keyText(t)])).map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl>`;
