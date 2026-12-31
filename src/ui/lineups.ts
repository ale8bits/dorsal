import type { LineupView } from '../app/films.ts';
import { btn, crest, esc, headshot } from './kit.ts';

/** «Vinícius Júnior» no cabe bajo un círculo: se queda con lo que lo distingue. */
const short = (name: string): string => { const parts = name.split(' '); const last = parts.at(-1)!; return /^(jr\.?|júnior|junior)$/i.test(last) && parts.length > 1 ? parts.at(-2)! : last; };
const team = (t: LineupView['teams'][number]): string => `<section class="eleven" style="--kit:${esc(t.kit.primary)};--trim:${esc(t.kit.secondary)};--num:${esc(t.kit.text)}"><header>${crest(t.club, 34)}<b>${esc(t.club.name)}${t.change ? '<small>Con la segunda camiseta</small>' : ''}</b><span>${esc(t.formation)}</span><strong>${t.ovr}</strong></header>
  <div class="grass">${t.players.map((p) => `<div class="spot${p.me ? ' me-spot' : ''}" style="left:${(50 + p.y * 43).toFixed(1)}%;top:${(p.position === 'POR' ? 91 : 43 - p.x * 40).toFixed(1)}%"><i>${headshot(p.look)}</i><q>${p.jersey}</q><em>${Math.round(p.ovr)}</em><small>${esc(short(p.name))}</small></div>`).join('')}</div></section>`;
export const lineupPanel = (v: LineupView, title: string, extra = ''): string => `<div class="modal lineups"><div class="elevens"><h2>${esc(title)}</h2>${team(v.teams[0])}${team(v.teams[1])}${v.referee ? `
  <p class="ref">Árbitro: <b>${esc(v.referee.name)}</b> · ${esc(v.referee.kind)}: ${esc(v.referee.text)}</p>` : ''}
  ${extra}<div class="actions">${btn('walkout', 'Salir al campo', { tone: 'go' })}${btn('kickoff', 'Ir directo al saque')}${btn('match-exit', 'Salir')}</div></div></div>`;
