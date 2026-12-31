import * as S from '../app/story.ts';
import type { CareerState } from '../types/index.ts';
import { hint } from './touch.ts';
import { isCoarse } from './touch.ts';
import { btn, esc, hero } from './kit.ts';

type DrillHud = ReturnType<typeof S.drillView>;

const COLORS = { 'hablar-dt': ['#26324a', '#8fa3c7'], vestuario: null, prensa: ['#3a3a40', '#ffd166'], familia: ['#b8604a', '#f3ecd9'], plaza: ['#3f7d6b', '#ffd166'] } as const;
/** Conversación: quién habla, cómo es y qué le respondes. */
export function talk(st: CareerState, c: S.Conversation): string {
  const t = S.talkView(st, c);
  const colors = COLORS[t.kind];
  const shirt = colors ? { ...t.club, primary: colors[0], secondary: colors[1], pattern: 'liso' } : t.club;
  return `<main class="talk ${t.kind}" style="--club:${esc(t.club.primary)}"><section class="scene">${t.kind === 'prensa' ? '<div class="mics" aria-hidden="true"><i></i><i></i><i></i></div>' : ''}${hero(t.look, shirt, t.kind === 'vestuario' ? 1 + t.who.length : 0, { size: 300, mood: t.answer?.fit === 1 ? 'fiesta' : 'normal' })}
  <div class="who"><b>${esc(t.who)}</b>${t.temper ? `<span>${t.temper.name}</span><small>${t.temper.hint}</small>` : t.kind === 'prensa' ? '<small>Aquí no hay respuesta perfecta: cada una contenta a unos y molesta a otros.</small>' : ''}</div></section>
  <section class="lines"><p class="over">${t.place}<span>${t.total > 1 ? `${t.step} de ${t.total}` : ''}</span></p><blockquote>${esc(t.text)}</blockquote>
  ${t.answer ? `<p class="said">${esc(t.answer.said)}</p><p class="reaction f${t.answer.fit}">${esc(t.answer.reaction)}</p><p class="effects">${t.answer.effects.map((e) => `<i class="${e.up ? 'up' : 'dn'}">${e.up ? '▲' : '▼'} ${e.name}</i>`).join(' ')}</p>${t.answer.pledged ? '<p class="note done">Has hecho una promesa. La recordarán dentro de cinco partidos.</p>' : ''}${btn('talk-next', t.last ? 'Volver a la semana' : 'Seguir', { tone: 'go big' })}`
    : `<div class="stack">${t.options.map((o) => `<button class="btn" data-cmd="answer" data-arg="${o.index}">${esc(o.label)}</button>`).join('')}</div>${t.step === 1 ? btn('talk-quit', 'Mejor en otro momento') : ''}`}</section></main>`;
}

/** Descanso: tres respiraciones a ritmo. La lógica del marcador está en `main/rest.ts`. */
export const rest = (): string => `<main class="rest"><section><h1>Desconecta</h1><p>Respira a ritmo: ${isCoarse() ? 'toca la pantalla' : 'pulsa Espacio o haz clic'} cuando el círculo llene el anillo.</p>
  <div class="breath"><i id="ring"></i><b id="lung"></b><span id="rest-text">Inspira…</span></div><p class="tries" id="tries"><i></i><i></i><i></i></p>
  <div class="actions"><button class="btn go big" id="breathe">Ahora</button>${btn('week', 'Volver')}</div></section></main>`;

const dots = (d: DrillHud): string => Array.from({ length: d.total }, (_, i) => `<i class="${d.results[i] === undefined ? '' : d.results[i] ? 'ok' : 'ko'}"></i>`).join('');
export const drillShell = (d: DrillHud, touch: string): string => `<div class="match drill"><canvas id="pitch" aria-label="${esc(d.title)}"></canvas>
  <div class="task"><b>${esc(d.title)}</b><p id="d-goal">${esc(hint(d.goal))}</p><div class="dots" id="d-dots">${dots(d)}</div></div><button class="pausebtn wide" data-cmd="drill-end">Terminar</button>
  <p id="h-hint">${esc(hint(d.keys))}</p><div id="banner"></div><div id="overlay"></div>${touch}</div>`;
export function updateDrill(d: DrillHud): void {
  const goal = document.getElementById('d-goal')!;
  const text = hint(d.goal);
  if (goal.textContent !== text) goal.textContent = text;
  document.getElementById('d-dots')!.innerHTML = dots(d);
}
export const drillEnd = (d: DrillHud): string => `<div class="modal"><section class="panel drama"><h2>${d.verdict}</h2><div class="dots big">${dots(d)}</div><p>${d.hits} de ${d.total}</p>${btn('drill-end', d.type.startsWith('tutorial') ? 'A jugar' : 'Volver a la semana', { tone: 'go big' })}</section></div>`;
