import type { ClubView } from '../app/views.ts';
import * as S from '../app/story.ts';
import * as V from '../app/views.ts';
import type { CareerState } from '../types/index.ts';
import { btn, crest, esc, hero } from './kit.ts';

const CUP = '<svg class="cup" viewBox="0 0 24 28" width="132" height="154" shape-rendering="crispEdges" aria-hidden="true"><path fill="#ffd166" d="M6 2h12v9h-1v3h-2v2h-2v5h3v3H8v-3h3v-5H9v-2H7v-3H6z"/><path fill="#d99a2b" d="M2 4h4v2H4v3h2v2H3V9H2zM22 4h-4v2h2v3h-2v2h3V9h1zM15 3h2v8h-1v2h-2z"/><path fill="#fff3c4" d="M8 4h2v6H8z"/><path fill="#5b3a1d" d="M6 24h12v3H6z"/></svg>';
const GOLD = '<svg class="cup" viewBox="0 0 24 28" width="120" height="140" aria-hidden="true"><circle cx="12" cy="11" r="9.5" fill="#ffd166"/><path d="M12 6l4 3-1.500 4.600h-5L8 9zM12 1.600V6M16 9l5-1M14.500 13.600l3 4.400M9.500 13.600l-3 4.400M8 9L3 8" fill="#c98a1e" stroke="#c98a1e" stroke-width="1.200"/><path fill="#5b3a1d" d="M7 21h10l2 6H5z"/></svg>';
const confetti = (c: ClubView): string => `<div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 29) % 100}%;background:${[esc(c.primary), esc(c.secondary), '#ffd166', '#f3ecd9'][i % 4]};animation-delay:-${(i * 0.37) % 4}s;animation-duration:${3 + (i % 5) * 0.5}s"></i>`).join('')}</div>`;

/** Escena a pantalla completa para los momentos que marcan una carrera. */
export function moment(st: CareerState): string {
  const m = S.momentView(st)!;
  const p = V.playerView(st);
  const keeper = p.positionShort === 'POR';
  const me = hero(p.look, m.type === 'gala' ? { ...m.club, primary: '#1b2433', secondary: '#0f1520', pattern: 'liso' } : m.club, p.jersey, { size: 250, mood: m.happy ? 'fiesta' : 'normal', keeper: keeper && m.type !== 'gala' });
  const art = m.podium ? `<div class="podium">${[1, 2, 0].map((i) => { const x = m.podium![i]; return x ? `<div class="p${i}">${i === 2 ? GOLD : ''}<b>${esc(x.name)}</b><small>${esc(x.club.name)}</small><i>${3 - i}</i></div>` : ''; }).join('')}</div>`
    : m.nemesisLook ? `<div class="faceoff">${hero(p.look, m.club, p.jersey, { size: 240, keeper })}<em>VS</em>${hero(m.nemesisLook, m.other!, 10, { size: 240, left: true })}</div>`
      : m.type === 'final' ? `<div class="faceoff">${crest(m.club, 130)}${CUP}${crest(m.other!, 130)}</div>` : `<div class="faceoff">${m.type === 'campeon' ? CUP : ''}${me}</div>`;
  return `<main class="moment ${m.type}" style="--club:${esc(m.club.primary)};--trim:${esc(m.club.secondary)}">${m.happy ? confetti(m.club) : ''}<div class="beams" aria-hidden="true"></div>
  ${art}<div class="words"><p>${esc(m.kicker)}</p><h1>${esc(m.title)}</h1><p class="lead">${esc(m.text)}</p>
  <div class="actions">${m.tutorial ? btn('tutorial', 'Aprender en un minuto', { tone: 'go big' }) : ''}${btn('moment', m.button, { tone: m.tutorial ? 'big' : 'go big' })}</div></div></main>`;
}

export function goalCard(st: CareerState): string {
  const g = S.goalView(st);
  return g ? `<div class="goal"><div><small>El DT te pide</small><b>${esc(g.text)}</b></div><p>${g.reward}</p><span title="Tres seguidos dan un entrenamiento extra">${[0, 1, 2].map((i) => `<i class="${i < g.streak ? 'on' : ''}"></i>`).join('')} racha</span></div>` : '';
}
export function goalResult(st: CareerState): string {
  const g = S.resultGoal(st);
  return g ? `<p class="note ${g.done ? 'done' : ''}">${g.done ? '🎯 Objetivo cumplido' : 'Objetivo no cumplido'}: ${esc(g.text)}</p>` : '';
}
export function newspaper(st: CareerState): string {
  const item = st.lastReport?.press;
  const others = S.worldView(st, 2);
  if (!item && !others.length) return '';
  const p = item && S.pressView(st, item);
  return `<article class="paper"><header>Diario del Balón</header>${p ? `<h2>${esc(p.title)}</h2><p>${esc(p.text)}</p>` : ''}${others.length ? `<div class="briefs">${others.map((o) => `<section>${crest(o.club, 30)}<div><h4>${esc(o.title)}</h4><p>${esc(o.text)}</p></div></section>`).join('')}</div>` : ''}</article>`;
}
export function rivalPanel(st: CareerState): string {
  const n = S.nemesisView(st);
  if (!n) return '';
  const { won, drawn, lost } = n.versus;
  return `<section class="panel rival"><h3>Tu rival <span>${n.age} años</span></h3><div class="who">${hero(n.look, n.club, n.jersey, { size: 84 })}<div><b>${esc(n.name)}</b><small>${n.retired ? 'Retirado' : esc(n.club.name)}</small><small>Cara a cara: ${won}G ${drawn}E ${lost}P</small></div></div>
  <table><thead><tr><th></th><th>Tú</th><th>Él</th></tr></thead><tbody>${n.rows.map(([k, a, b]) => `<tr><th>${k}</th><td class="${a > b ? 'win' : ''}">${a}</td><td class="${b > a ? 'win' : ''}">${b}</td></tr>`).join('')}</tbody></table></section>`.replace('<th>Él</th>', '<th>Rival</th>');
}
export const feed = (st: CareerState): string => S.latestPress(st, 2).map((p) => `<p class="press">📰 <b>${esc(p.title)}</b></p>`).join('') + S.worldView(st, 4).map((p) => `<p>🌍 ${esc(p.title)}</p>`).join('');
