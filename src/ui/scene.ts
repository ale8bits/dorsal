import type { DealBoard, DrawBoard, SceneBeat, SceneLevel, Ticker } from '../types/index.ts';
import { btn, esc } from './kit.ts';

/** Marco de las escenas: el decorado en el lienzo, y encima el rótulo, el marcador y lo que se dice. */
export const cinema = (): string => `<main class="gala cine" aria-live="polite"><canvas id="cine-stage" aria-hidden="true"></canvas><i class="bars" aria-hidden="true"></i>
  <div class="gala-skip"><button class="btn" id="cine-skip">Saltar</button></div><h2 class="cine-title" id="cine-title"></h2><div id="cine-extra"></div>
  <section class="speech"><b id="cine-who"></b><p id="cine-text"></p><div class="cine-tags" id="cine-tags"></div><div class="replies" id="cine-replies"></div><small>Toca para seguir ▸</small></section></main>`;
export const answers = (b: SceneBeat): string => (b.replies ?? []).map((r) => `<button class="btn" data-say="${esc(r.id)}"><span>${esc(r.label)}</span>${r.hint ? `<small>${esc(r.hint)}</small>` : ''}</button>`).join('');
export const tags = (b: SceneBeat): string => (b.tags ?? []).map((t) => `<em class="${t.good ? 'up' : 'dn'}">${esc(t.text)}</em>`).join('');
export const who = (b: SceneBeat): string => `${esc(b.who)}${b.note ? ` <span>${esc(b.note)}</span>` : ''}`;
/** El marcador en el minuto `m`. */
export function board(t: Ticker, m: number): string {
  const goals = t.goals.filter((g) => g.minute <= m);
  const count = (side: 0 | 1) => goals.filter((g) => g.side === side).length;
  const log = [...goals.map((g) => ({ minute: g.minute, html: `<p class="${g.mine ? 'own' : ''} s${g.side}"><time>${g.minute}'</time> ⚽ ${esc(g.who)}</p>` })), ...t.other.filter((o) => o.minute <= m).map((o) => ({ minute: o.minute, html: `<p><time>${o.minute}'</time> ${esc(o.text)}</p>` }))].sort((a, b) => a.minute - b.minute).slice(-3);
  return `<div class="ticker"><div class="ticker-score"><b>${esc(t.home)}</b><strong>${count(0)} – ${count(1)}</strong><b>${esc(t.away)}</b></div><i><u style="width:${Math.min(100, m / t.end * 100)}%"></u></i><small>${m >= t.end ? 'Final' : `${Math.floor(m)}'`}</small>${log.map((l) => l.html).join('')}</div>`;
}
export const results = (list: NonNullable<SceneBeat['results']>, n: number): string => `<div class="ticker rows">${list.slice(0, n).map((r) => `<p><i class="${r.mark}">${r.mark}</i><span>${esc(r.home)}</span><strong>${r.score}</strong><span>${esc(r.away)}</span></p>`).join('')}</div>`;

const STEPS = [['-10', '−10%'], ['-3', '−3%'], ['3', '+3%'], ['10', '+10%']] as const;
const step = (id: string, i: number): string => `<button class="chip" data-tune="${id}:${STEPS[i]![0]}">${STEPS[i]![1]}</button>`;
/** El papel de una negociación: cada casilla se toca y cambia en el momento. */
export function paper(d: DealBoard): string {
  const rows = d.rows.map((r) => (r.options
    ? `<div class="deal-row"><span>${esc(r.name)}</span><div class="chips">${r.options.map((o) => `<button class="chip ${o.on ? 'on' : ''}" data-tune="${r.id}:${o.id}" aria-pressed="${o.on}">${esc(o.label)}</button>`).join('')}</div></div>`
    : `<div class="deal-row sum"><span>${esc(r.name)}</span><div class="chips">${step(r.id, 0)}${step(r.id, 1)}<strong>${esc(r.value ?? '')}</strong>${step(r.id, 2)}${step(r.id, 3)}${r.asked ? `<button class="chip ask" data-tune="${r.id}:=">Ellos: ${esc(r.asked)}</button>` : ''}</div></div>`)).join('');
  const tone = d.patience >= 48 ? '' : d.patience >= 28 ? 'mid' : 'low';
  return `<div class="dealpaper"><header><b>${esc(d.title)}</b><span class="temper ${tone}">${esc(d.temper)}<i><u style="width:${Math.max(3, Math.min(100, d.patience))}%"></u></i></span></header>${rows}<footer>${d.warn ? `<b class="dn">${esc(d.warn)}</b>` : esc(d.cash)}</footer></div>`;
}
/** Los grupos de un sorteo, con las bolas que ya han salido. */
export function balls(d: DrawBoard, n: number): string {
  let left = n;
  return `<div class="ticker balls"><b>${esc(d.title)}</b><div>${d.groups.map((g) => { const out = g.teams.slice(0, Math.max(0, left)); left -= g.teams.length; return `<section><h4>${esc(g.name)}</h4>${out.map((t) => `<p class="${t.mine ? 'own' : ''}">${esc(t.name)}</p>`).join('')}</section>`; }).join('')}</div></div>`;
}
export const ballsIn = (d: DrawBoard): number => d.groups.reduce((n, g) => n + g.teams.length, 0);

const LEVELS = [['todas', 'Todas'], ['clave', 'Solo las importantes'], ['no', 'Ninguna']] as const;
export const levelPicker = (level: SceneLevel): string => `<p>Escenas</p><div class="chips">${LEVELS.map(([id, name]) => `<button class="chip ${id === level ? 'on' : ''}" data-cmd="scenes" data-arg="${id}" aria-pressed="${id === level}">${name}</button>`).join('')}</div>`;
export const pressDoor = (when: string): string => `<section class="panel mic keep" data-open><h3>🎙️ Te espera la prensa <span>${esc(when)}</span></h3><div class="actions">${btn('pr-room', 'Entrar en la sala', { tone: 'go' })}${btn('pr-skip', 'No comparecer')}</div></section>`;
