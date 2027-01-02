import { groupView } from '../app/daily.ts';
import { tacticsView, type BenchView } from '../app/dt-team.ts';
import type { CareerState, Look } from '../types/index.ts';
import { statsTable, type Hud } from './hud.ts';
import { btn, crest, esc, headshot } from './kit.ts';

/** Puesto abierto en la pizarra y apartado que se ve al lado. Son de la pantalla, no de la partida. */
let slot: number | null = null;
let page = 'rival';
let live = 'cambios';
export const openSlot = (): number | null => slot;
export const pickSlot = (n: string): void => { slot = n === '' || Number(n) === slot ? null : Number(n); };
export const turnPage = (id: string): void => { page = id; slot = null; };
export const turnLive = (id: string): void => { live = id; };
export const energyBar = (v: number): string => `<i class="en ${v < 50 ? 'red' : v < 70 ? 'mid' : ''}" title="Energía ${v} %"><u style="width:${v}%"></u></i>`;

const chips = (cmd: string, list: readonly { id: string; name: string; on: boolean; sub?: string }[], even = ''): string => `<div class="chips ${even}">${list.map((x) => `<button class="chip ${x.on ? 'on' : ''}" data-cmd="${cmd}" data-arg="${x.id}" aria-pressed="${x.on}">${esc(x.name)}${x.sub ? `<small>${x.sub}</small>` : ''}</button>`).join('')}</div>`;
const pages = (cmd: string, now: string, list: readonly (readonly [string, string])[]): string => `<div class="pages" role="group" aria-label="Apartados">${list.map(([id, name]) => `<button data-cmd="${cmd}" data-arg="${id}" aria-pressed="${id === now}">${name}</button>`).join('')}</div>`;
interface Seat { cmd: string; arg: string; x: number; y: number; look: Look; tag: string; name: string; label: string; energy: number; tone?: string }
/** El campo tumbado: tu portería a la izquierda. */
const pitch = (list: readonly Seat[]): string => `<div class="chalk wide">${list.map((s) => `<button class="seat ${s.tone ?? ''}" data-cmd="${s.cmd}" data-arg="${s.arg}" style="left:${50 + s.x * 43}%;top:${50 + s.y * 40}%" aria-label="${esc(s.label)}"><span>${headshot(s.look)}<em>${s.tag}</em></span><b>${esc(s.name)}</b>${energyBar(s.energy)}</button>`).join('')}</div>`;
/** Dos columnas que llenan la pantalla: a la izquierda lo que tocas, a la derecha lo que cambia. */
export const duo = (left: string, right: string, name = ''): string => `<section class="duo ${name}"><div class="duo-a">${left}</div><div class="duo-b" data-hold="b">${right}</div></section>`;

export function tactics(st: CareerState): string {
  const v = tacticsView(st, slot);
  if (!v) return '';
  const o = v.options;
  const left = `${pitch(v.spots.map((s) => ({ cmd: 'dt-slot', arg: String(s.i), x: s.x, y: s.y, look: s.man.look, tag: String(s.man.ovr), name: s.man.short, label: `${s.at}: ${s.man.name}`, energy: s.man.energy, tone: `${s.on ? 'on' : ''} ${s.man.off > 4 ? 'odd' : ''}` })))}
    <footer class="duo-foot"><b>${v.formation}</b><span>${o ? `Elige quién juega de ${o.at}` : v.missing.length ? `Bajas: ${v.missing.map((x) => esc(x.name)).join(', ')}` : 'Toca a un jugador para cambiarlo'}</span>${btn('dt-auto', v.auto ? 'Elige tu asistente' : 'Que elija el asistente', { arg: '1', off: v.auto })}</footer>`;
  if (o) return duo(left, `<header class="duo-head"><h3>Quién juega de ${o.at}</h3>${btn('dt-slot', 'Cerrar', { arg: '' })}</header>${o.list.map((p) => `<button class="cand ${p.here ? 'on' : ''}" data-cmd="dt-place" data-arg="${p.id}" ${p.free && !p.here ? '' : 'disabled'}><i>${p.position}</i><b>${esc(p.name)}<small>${p.out || `${p.here ? 'Aquí · ' : p.starts ? 'Titular · ' : ''}${p.mood.icon} ${p.form}${p.off > 4 ? ' · fuera de su sitio' : ''}`}</small></b>${energyBar(p.energy)}<em class="pill">${p.ovr}</em></button>`).join('')}`);
  const g = groupView(st);
  const now = page === 'rival' && !v.rival ? 'dibujo' : page;
  const body: Record<string, () => string> = {
    rival: () => `<p class="foe">${crest(v.rival!.club, 34)}<span><b>${esc(v.rival!.club.name)}</b><small>${esc(v.rival!.style)}</small></span></p>${v.advice.map((a) => `<p class="news"><i>📋</i><span>${esc(a)}</span></p>`).join('')}
      <h4>Mentalidad</h4>${chips('dt-ment', v.mentalities)}<h4>Lo que te da tu pizarra</h4><ul class="edges">${v.edge.map((e) => `<li><span>${e.name}</span><b class="${e.up ? 'up' : e.down ? 'dn' : ''}">${e.text}</b></li>`).join('')}</ul>`,
    dibujo: () => `<h4>Dibujo</h4>${chips('dt-form', v.formations.map((f) => ({ ...f, name: f.id, sub: `${f.known} %` })), 'even')}<h4>Estilo</h4>${chips('dt-play', v.plays)}${v.rival ? '' : `<h4>Mentalidad</h4>${chips('dt-ment', v.mentalities)}`}`,
    ajustes: () => `${v.dials.map((d) => `<div class="dialrow"><span>${d.name}</span>${chips('dt-dial', d.steps.map((s) => ({ id: `${d.id}:${s.v}`, name: s.name, on: s.on })))}</div>`).join('')}
      ${v.takers.map((t) => `<label class="taker"><span>${t.name}</span><select data-taker="${t.id}"><option value="">Automático (${esc(t.now)})</option>${t.list.map((p) => `<option value="${p.id}" ${p.id === t.chosen ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`).join('')}`,
    semana: () => `<h4>Entrenamiento</h4>${chips('dt-work', v.works, 'even')}<p class="fine">${esc(v.works.find((w) => w.on)!.text)}</p><h4>Plan con el grupo <span>${g.done ? 'Hecho por esta fecha' : 'Uno por fecha'}</span></h4><div class="gplans">${g.list.map((p) => btn('dt-group', `${p.icon} ${p.name}`, { arg: p.id, sub: p.text, off: p.off })).join('')}</div>`,
  };
  const list = [...(v.rival ? [['rival', 'Rival'] as const] : []), ['dibujo', 'Dibujo'] as const, ['ajustes', 'Ajustes'] as const, ['semana', 'Semana'] as const];
  return duo(left, `${pages('dt-page', now, list)}${(body[now] ?? body.dibujo)!()}`);
}

/** El equipo en pleno partido o en el descanso: el campo a la izquierda, y cambios, pizarra o datos a la derecha. */
export function benchPanel(h: Hud, v: BenchView, resting: boolean): string {
  const left = `${pitch(v.field.map((p) => ({ cmd: 'lb-out', arg: p.id, x: p.x, y: p.y, look: p.look, tag: p.rating, name: `${p.short}${p.yellow ? ' 🟨' : ''}`, label: `${p.position}: ${p.name}`, energy: p.energy, tone: `${p.on ? 'on' : ''} ${p.going ? 'going' : ''}` })))}`;
  const out = v.field.find((p) => p.on), into = v.bench.find((p) => p.on);
  const ask = v.left <= 0 ? 'No te quedan cambios.' : out ? `Sale ${out.short}. ¿Quién entra?` : into ? `Entra ${into.short}. Toca en el campo a quien sale.` : 'Toca a quien sale en el campo y a quien entra aquí.';
  const body = live === 'pizarra' ? `<h4>Mentalidad</h4>${chips('lb-ment', v.mentalities)}<h4>Dibujo</h4>${chips('lb-form', v.formations, 'even')}<h4>Estilo</h4>${chips('lb-play', v.plays)}`
    : live === 'datos' ? statsTable(h)
      : `<p class="ask-sub ${out || into ? 'hot' : ''}"><span>${esc(ask)}</span><b>${v.left} ${v.left === 1 ? 'cambio' : 'cambios'}</b></p>${v.pending.map((x) => `<p class="swap"><span class="dn">▼ ${esc(x.out)}</span><span class="up">▲ ${esc(x.in)}</span><small>${resting ? 'Al volver' : 'Cuando se pare'}</small></p>`).join('')}
      ${v.bench.filter((p) => !p.coming).map((p) => `<button class="cand ${p.on ? 'on' : ''}" data-cmd="lb-in" data-arg="${p.id}" ${v.left <= 0 ? 'disabled' : ''}><i>${p.position}</i><b>${esc(p.name)}${p.fits ? '<small class="up">Su puesto</small>' : ''}</b>${energyBar(p.energy)}<em class="pill">${p.ovr}</em></button>`).join('')}`;
  return `<div class="modal stop"><section class="dugout" role="dialog" aria-modal="true" aria-label="Tu equipo"><header class="dug-head"><h2>${esc(h.home.short)} ${h.score[0]} – ${h.score[1]} ${esc(h.away.short)}</h2><em>${resting ? 'Descanso' : `${h.clock}'`}</em>${resting ? '' : btn('match-exit', 'Salir') + btn('finish', 'Simular el resto')}${btn('resume-match', resting ? 'Volver al descanso' : 'Seguir', { tone: 'go' })}</header>
    ${duo(left, `${pages('lb-page', live, [['cambios', 'Cambios'], ['pizarra', 'Pizarra'], ['datos', 'Datos']])}<p class="why" id="dug-why"></p>${body}`)}</section></div>`;
}
