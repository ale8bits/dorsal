import type { hudView } from '../app/live.ts';
import { btn, crest, esc } from './kit.ts';
import { hint, isCoarse } from './touch.ts';
import { controls } from './screens.ts';

export type Hud = ReturnType<typeof hudView>;

const set = (id: string, text: string): void => { const el = document.getElementById(id); if (el && el.textContent !== text) el.textContent = text; };
const pad = (letter: string, name: string, text: string, n = ''): string => `<button data-pad="${name}" id="pad-${name}${n}" aria-label="${letter}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ring" cx="50" cy="50" r="46"/><circle class="fill" cx="50" cy="50" r="46" pathLength="100" transform="rotate(-90 50 50)"/><path id="arc-${letter}${n}" d="M14 50a36 36 0 0 1 72 0" fill="none"/><text class="cap"><textPath href="#arc-${letter}${n}" startOffset="50%" id="cap-${name}${n}">${text}</textPath></text><text x="50" y="68" class="abc">${letter}</text></svg></button>`;
/** Tres botones, A, B y C: lo que hace cada uno cambia según quién tenga el balón. */
const pads = (n = ''): string => `<div class="stick-zone" id="stick-zone${n}"><div class="stick" id="stick${n}"><i></i></div></div><div class="swipe-zone" id="swipe-zone${n}"></div><div class="pads">${pad('C', 'cross', 'ELEVADO', n)}${pad('B', 'pass', 'PASE', n)}${pad('A', 'shoot', 'TIRO', n)}</div>`;
/** `duo`: dos personas en el mismo celular, media pantalla para cada una. Lo del segundo lleva un 2 en el id. */
export const touchPads = (duo = false): string => `<div class="touch${duo ? ' duo' : ''}">${duo ? `<div class="half p1">${pads()}</div><div class="half p2">${pads('2')}</div>` : pads()}<p class="turn">Gira el celular para ver más campo</p></div>`;
const PADS = { mio: ['PASE', 'TIRO', 'ELEVADO'], rival: ['PRESIÓN', 'BARRIDA', 'CAMBIAR'], guante: ['A SUS PIES', 'LANZARSE', 'LANZARSE'], nadie: ['PEDIR', 'TIRO', 'CAMBIAR'], aire: ['PASE', 'CABEZA', 'ELEVADO'], corner: ['RASO', 'ROSCA', 'CENTRO'] } as const;
const BUTTON = { pase: 'pad-pass', elevado: 'pad-cross', tiro: 'pad-shoot' } as const;
const filling: Record<string, HTMLElement | null> = {};
/** Llena el borde del botón que estás cargando. */
export function showPower(power: { kind: keyof typeof BUTTON; k: number } | null, n = ''): void {
  const el = power && document.getElementById(BUTTON[power.kind] + n);
  const before = filling[n];
  if (before && before !== el) before.style.setProperty('--k', '0');
  filling[n] = el ?? null;
  if (el) { el.style.setProperty('--k', String(Math.round(power!.k * 100))); el.classList.toggle('full', power!.k > 0.97); }
}
/** `team`: llevas a todo el equipo y puedes cambiar de jugador. */
/** `aimed`: con balón, el nombre cambia según a dónde apuntas. */
export function padLabels(ball: keyof typeof PADS, team = false, n = '', aimed: readonly [string, string, string] | null = null): void {
  const [pass, shoot, cross] = aimed ?? PADS[ball];
  set(`cap-pass${n}`, pass); set(`cap-shoot${n}`, shoot); set(`cap-cross${n}`, !team && cross === 'CAMBIAR' ? (ball === 'rival' ? 'AYUDA' : 'AL HUECO') : cross);
}

export const matchShell = (h: Hud, duo = false): string => `<div class="match"><canvas id="pitch" aria-label="Partido"></canvas>
  <div class="board"><span class="side one" style="--tint:${h.home.primary}">${crest(h.home, 22)}<b>${esc(h.home.short)}</b></span><strong id="h-score">0 – 0</strong><span class="side two" style="--tint:${h.away.primary}"><b>${esc(h.away.short)}</b>${crest(h.away, 22)}</span><time id="h-min">1'</time><em id="h-added"></em></div>
  <button class="pausebtn" data-cmd="pause" aria-label="Pausa">❚❚</button>
  <div class="me"><p><b id="h-who">Tú</b><span id="h-rating">6.0</span></p><div class="energy"><i id="h-energy"></i></div></div>
  <canvas id="minimap" width="210" height="140" aria-hidden="true"></canvas>
  <p id="h-goal"></p><p id="h-hint"></p><div id="toast" aria-live="polite"></div><div id="banner"></div><div id="film"></div><button id="skip-film" data-cmd="skip-film">Saltar ▸▸</button><div id="overlay" class="menus"></div>
  ${touchPads(duo)}</div>`;

export function updateGoal(g: { text: string; done: boolean } | null): void {
  set('h-goal', g ? `${g.done ? '✔' : '🎯'} ${g.text}` : '');
  document.getElementById('h-goal')?.classList.toggle('done', g?.done === true);
}
export function updateHud(h: Hud, aimed: readonly [string, string, string] | null = null): void {
  const score = document.getElementById('h-score');
  const text = `${h.score[0]} – ${h.score[1]}`;
  if (score && score.textContent !== text) { score.textContent = text; score.classList.remove('bump'); void score.offsetWidth; score.classList.add('bump'); }
  set('h-min', `${h.clock}'`);
  set('h-added', h.added ? `+${h.added}` : '');
  set('h-rating', h.rating);
  set('h-who', h.controlling || 'Fuera del campo');
  set('h-hint', !h.controlling || h.duel ? '' : h.corner ? hint('WASD elige dónde cae · I centro · Espacio raso · K con rosca') : h.aiming ? hint(h.penalty ? 'W o S para elegir palo · Mantén y suelta: K tiro, I picado, Espacio raso' : 'W o S para elegir palo · Mantén K y suelta') : h.diving ? hint('W o S para elegir tu lado · Te lanzas cuando tire') : h.keeper && !h.owns ? (isCoarse() && h.minute > 12 ? '' : hint('WASD para taparle el hueco · Cuando tire, cualquier botón: lanzarse')) : h.aerial ? hint('K remata de cabeza hacia donde apuntas') : isCoarse() ? (h.owns && h.minute <= 12 ? 'B: más tiempo, más lejos · Desliza: regate' : '') : hint(h.owns ? 'Espacio pase · K tiro · L filtrado · I elevado · J regate' : `Espacio presionar o pedir · K ${h.rivalHas ? 'barrida' : 'remate al llegar al balón'}${h.team ? ' · Q cambiar de jugador' : h.rivalHas ? ' · Q pedir ayuda' : ' · Q al hueco'}`));
  padLabels(h.corner ? 'corner' : h.owns || h.aiming ? 'mio' : h.aerial ? 'aire' : h.keeper && (h.rivalHas || h.shot) ? 'guante' : h.rivalHas ? 'rival' : 'nadie', h.team, '', aimed);
  const e = document.getElementById('h-energy');
  if (e) { e.style.width = `${h.energy}%`; e.style.background = h.energy < 25 ? '#ff5d4d' : h.energy < 50 ? '#ffc65c' : '#3be8c0'; }
}

/** Parte de la barra que es del equipo de casa. */
const half = (a: string | number, b: string | number): number => { const [x, y] = [parseFloat(String(a)), parseFloat(String(b))]; return x + y ? Math.round(x / (x + y) * 100) : 50; };
export const scoreline = (h: Hud, note: string): string => `<header class="scoreline"><span>${crest(h.home, 40)}${esc(h.home.name)}</span><div><strong>${h.score[0]} – ${h.score[1]}</strong><small>${note}</small></div><span>${esc(h.away.name)}${crest(h.away, 40)}</span></header>`;
export function statsTable(h: Hud): string {
  const rows: [string, string | number, string | number][] = [
    ['Posesión', `${h.possession} %`, `${100 - h.possession} %`], ['Tiros', h.local.shots, h.visitante.shots], ['A puerta', h.local.onTarget, h.visitante.onTarget],
    ['xG', h.local.xg, h.visitante.xg], ['Acierto de pase', `${h.local.passes} %`, `${h.visitante.passes} %`], ['Córners', h.local.corners, h.visitante.corners], ['Faltas', h.local.fouls, h.visitante.fouls],
  ];
  return `<table class="stats"><tbody>${rows.map(([n, a, b]) => `<tr><td>${a}</td><th>${n}<i class="duel" style="--a:${half(a, b)}%"></i></th><td>${b}</td></tr>`).join('')}</tbody></table>`;
}
/** `linked`: en el otro celular también hay alguien; no se puede simular por los dos. */
export const pausePanel = (h: Hud, linked = false): string => `<div class="modal stop"><section class="stopbox" role="dialog" aria-modal="true" aria-label="Pausa">${scoreline(h, `${h.clock}'`)}
  <nav class="stopmenu"><h2>Pausa</h2>${btn('resume-match', 'Seguir jugando', { tone: 'go' })}${isCoarse() ? btn('attack', 'Todos arriba', { arg: 'ofensiva' }) + btn('attack', 'Todos atrás', { arg: 'defensiva' }) : ''}${linked ? btn('room-leave', 'Salir del partido') : btn('finish', 'Simular lo que queda') + btn('match-exit', 'Salir del partido')}</nav>
  <div class="stopbody">${statsTable(h)}<details class="keysbox"><summary>Ver los controles</summary>${controls()}</details></div></section></div>`;
export const endPanel = (h: Hud, title: string, pens = true): string => `<div class="modal"><section class="panel pause"><h2>${title}</h2><p class="final">${esc(h.home.name)} <b>${h.score[0]} – ${h.score[1]}</b> ${esc(h.away.name)}</p>${statsTable(h)}
  <div class="actions">${pens ? btn('pens', 'A los penaltis', { tone: 'go big' }) : btn('settle', 'Al vestuario', { tone: 'go big' })}</div></section></div>`;
/** Rótulo grande sobre el campo. */
export function showBanner(big: string, small: string, sticky = false, bad = false): void {
  const el = document.getElementById('banner')!;
  el.innerHTML = '';
  const b = document.createElement('b');
  b.textContent = big;
  if (bad) b.className = 'miss';
  const s = document.createElement('span');
  s.textContent = small;
  el.append(b, s);
  el.className = sticky ? 'replay' : '';
  // Al acabar se quita la clase: si no, la animación vuelve a empezar cada vez que el rótulo se oculta y se enseña (pausa, cambios).
  el.onanimationend = () => { if (el.className === 'on') el.className = ''; };
  if (!sticky) { void el.offsetWidth; el.className = 'on'; }
}
