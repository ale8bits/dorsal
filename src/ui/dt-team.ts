import type { BenchView, TacticsView } from '../app/dt-team.ts';
import * as T from '../app/dt-team.ts';
import { groupView } from '../app/daily.ts';
import type { CareerState } from '../types/index.ts';
import { statsTable, type Hud } from './hud.ts';
import { btn, crest, esc, headshot } from './kit.ts';

/** Puesto abierto en la pizarra. Es de la pantalla, no de la partida. */
let slot: number | null = null;
export const openSlot = (): number | null => slot;
export const pickSlot = (n: string): void => { slot = n === '' || Number(n) === slot ? null : Number(n); };
const chips = (cmd: string, list: readonly { id: string; name: string; on: boolean; sub?: string }[]): string => `<div class="chips">${list.map((x) => `<button class="chip ${x.on ? 'on' : ''}" data-cmd="${cmd}" data-arg="${x.id}" aria-pressed="${x.on}">${esc(x.name)}${x.sub ? `<small>${x.sub}</small>` : ''}</button>`).join('')}</div>`;
export const energyBar = (v: number): string => `<i class="en ${v < 50 ? 'red' : v < 70 ? 'mid' : ''}" title="Energía ${v} %"><u style="width:${v}%"></u></i>`;

const board = (v: TacticsView): string => `<div class="chalk">${v.spots.map((s) => `<button class="seat ${s.on ? 'on' : ''} ${s.man.off > 4 ? 'odd' : ''}" data-cmd="dt-slot" data-arg="${s.i}" style="left:${50 + s.y * 42}%;top:${48 - s.x * 40}%" aria-label="${s.at}: ${esc(s.man.name)}"><span>${headshot(s.man.look)}<em>${s.man.ovr}</em></span><b>${esc(s.man.short)}</b>${energyBar(s.man.energy)}</button>`).join('')}</div>`;
const groupPanel = (st: CareerState): string => {
  const v = groupView(st);
  return `<section class="panel plans-group"><h3>Planes con el grupo <span>${v.done ? 'Hecho por esta fecha' : 'Uno por fecha'}</span></h3><div class="gplans">${v.list.map((p) => btn('dt-group', `${p.icon} ${p.name}`, { arg: p.id, sub: p.text, off: p.off })).join('')}</div></section>`;
};
export function tactics(st: CareerState): string {
  const v = T.tacticsView(st, slot);
  if (!v) return '';
  const o = v.options;
  const pick = o ? `<section class="panel keep" data-open><h3>Quién juega de ${o.at}</h3>${o.list.map((p) => `<button class="cand ${p.here ? 'on' : ''}" data-cmd="dt-place" data-arg="${p.id}" ${p.free && !p.here ? '' : 'disabled'}><i>${p.position}</i><b>${esc(p.name)}<small>${p.out || `${p.starts && !p.here ? 'Ya es titular: se cambian · ' : ''}${p.mood.icon} ${p.form}${p.off > 4 ? ' · fuera de su sitio' : ''}`}</small></b>${energyBar(p.energy)}<em class="pill">${p.ovr}</em></button>`).join('')}<div class="actions">${btn('dt-slot', 'Cerrar', { arg: '' })}</div></section>` : '';
  return `<div class="col"><section class="panel keep"><h3>Tu once <span>${v.formation}</span></h3>${board(v)}
    <div class="actions">${btn('dt-auto', v.auto ? 'Lo elige tu asistente' : 'Que elija el asistente', { arg: '1', off: v.auto })}</div><p class="fine">Toca un puesto para cambiar al jugador. El número es su nivel de hoy: cuenta la forma, el ánimo y el cansancio.</p>
    ${v.missing.length ? `<p class="fine dn">${v.missing.map((x) => `${esc(x.name)}: ${esc(x.why.toLowerCase())}`).join('. ')}.</p>` : ''}</section></div>
  <div class="col">${pick}${v.rival ? `<section class="panel" data-open><h3>Próximo rival</h3><p class="tie bench">${crest(v.rival.club, 26)}<span>${esc(v.rival.club.name)}<small>${esc(v.rival.style)}</small></span></p>${v.advice.map((a) => `<p class="news"><i>📋</i><span>${esc(a)}</span></p>`).join('')}
    <div class="edge">${v.edge.map((e) => `<span>${e.name}<b class="${e.up ? 'up' : e.down ? 'dn' : ''}">${e.text}</b></span>`).join('')}</div><p class="fine">Puntos de nivel que suma o resta tu pizarra en este partido.</p></section>` : ''}
    ${groupPanel(st)}
    <section class="panel"><h3>Dibujo y estilo</h3>${chips('dt-form', v.formations.map((f) => ({ ...f, name: f.id, sub: `${f.known} %` })))}${chips('dt-play', v.plays)}${chips('dt-ment', v.mentalities)}</section>
    <section class="panel"><h3>Ajustes</h3>${v.dials.map((d) => `<div class="dialrow"><span>${d.name}</span>${chips(`dt-dial`, d.steps.map((s) => ({ id: `${d.id}:${s.v}`, name: s.name, on: s.on })))}</div>`).join('')}</section>
    <section class="panel"><h3>Capitán y lanzadores</h3>${v.takers.map((t) => `<label class="taker"><span>${t.name}</span><select data-taker="${t.id}"><option value="">Automático (${esc(t.now)})</option>${t.list.map((p) => `<option value="${p.id}" ${p.id === t.chosen ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`).join('')}</section>
    <section class="panel"><h3>Entrenamiento de la semana</h3>${chips('dt-work', v.works)}<p class="fine">${esc(v.works.find((w) => w.on)!.text)}</p></section></div>`;
}
export function staff(st: CareerState): string {
  const v = T.staffView(st);
  if (!v) return '';
  const dots = (n: number) => `<span class="lv" aria-label="Nivel ${n} de 5">${'●'.repeat(n)}${'○'.repeat(5 - n)}</span>`;
  return `<section class="panel"><h3>Cuerpo técnico <span>${v.bill}/sem</span></h3><p class="fine">Contratar a uno sustituye al que tienes. La prima sale del presupuesto de fichajes: te quedan ${v.budget}.</p>${v.roles.map((r) => `<details class="aide"><summary><i>${r.icon}</i><b>${r.name}<small>${r.now ? `${esc(r.now.name)} · ${r.now.wage}/sem` : 'Vacante'}</small></b>${dots(r.now?.level ?? 0)}</summary><p class="fine">${r.text}</p>${r.hire.map((h) => `<p class="tie"><span>${esc(h.name)} ${dots(h.level)}<small>${h.wage}/sem</small></span>${btn('dt-hire', h.better ? 'Contratar' : 'Cambiar', { arg: h.id, sub: `Prima ${h.fee}`, off: !h.can, tone: h.better && h.can ? 'go' : '' })}</p>`).join('') || '<p class="fine">Nadie disponible ahora. Pregunta más adelante.</p>'}</details>`).join('')}</section>`;
}
/** Menú del DT en pleno partido. */
export const benchPanel = (h: Hud, v: BenchView, watching: boolean): string => `<div class="modal"><section class="panel pause dugout" role="dialog" aria-modal="true"><h2>${esc(h.home.short)} ${h.score[0]} – ${h.score[1]} ${esc(h.away.short)} · ${h.clock}'</h2><div class="actions top-actions">${btn('resume-match', 'Seguir', { tone: 'go' })}${btn('finish', 'Simular lo que queda')}${btn('match-exit', 'Salir')}</div>
  <div class="two"><div><h3>Cambios <span>${v.left} ${v.left === 1 ? 'queda' : 'quedan'}</span></h3><p class="fine">${v.out ? 'Ahora elige quién entra.' : 'Toca a quien quieras quitar.'} Entran cuando se pare el juego.</p>${v.out ? v.bench.map((p) => `<button class="cand" data-cmd="lb-in" data-arg="${p.id}" ${p.coming || v.left <= 0 ? 'disabled' : ''}><i>${p.position}</i><b>${esc(p.name)}</b>${energyBar(p.energy)}</button>`).join('') + btn('lb-out', 'Volver', { arg: '' }) : v.field.map((p) => `<button class="cand" data-cmd="lb-out" data-arg="${p.id}" ${v.left <= 0 && !p.going ? 'disabled' : ''}><i>${p.position}</i><b>${esc(p.name)}${p.yellow ? ' 🟨' : ''}${p.going ? '<small>Sale en la próxima pausa</small>' : ''}</b>${energyBar(p.energy)}<em class="pill">${p.rating}</em></button>`).join('')}</div>
  <div><h3>Pizarra</h3>${chips('lb-ment', v.mentalities)}${chips('lb-form', v.formations)}${chips('lb-play', v.plays)}<h3>Partido</h3>${statsTable(h)}${watching ? '' : '<p class="fine">Los controles siguen en Ajustes.</p>'}</div></div></section></div>`;
