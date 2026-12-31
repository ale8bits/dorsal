import { lifeView } from '../app/life.ts';
import type { CareerState } from '../types/index.ts';
import { btn, esc, hero } from './kit.ts';
import * as V from '../app/views.ts';

/** Fachada en bloques: crece con el nivel de la casa. */
function house(level: number): string {
  const w = 90 + level * 44, h = [70, 150, 190, 90, 110, 140][level]!, x = 40, y = 230 - h;
  const wall = ['#b98b62', '#a5574a', '#d9b45b', '#e8e2d0', '#f3ecd9', '#fffaf0'][level]!;
  const cols = Math.floor(w / 42), rows = Math.floor(h / 48);
  const windows = Array.from({ length: cols * rows }, (_, i) => `<rect x="${x + 14 + (i % cols) * 42}" y="${y + 14 + Math.floor(i / cols) * 46}" width="22" height="24" fill="${i % 3 ? '#ffe08a' : '#2b3340'}" stroke="#0b1512" stroke-width="4"/>`).join('');
  const roof = level > 2 || level === 0 ? `<path d="M${x - 12} ${y}h${w + 24}l-26-34H${x + 14}z" fill="#7a2f2a" stroke="#0b1512" stroke-width="5"/>` : `<rect x="${x - 6}" y="${y - 10}" width="${w + 12}" height="12" fill="#3a3338"/>`;
  return `${roof}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${wall}" stroke="#0b1512" stroke-width="5"/>${windows}${level > 3 ? `<rect x="${x + w + 30}" y="226" width="150" height="16" fill="#59c3e8" stroke="#f4f4ee" stroke-width="5"/>` : ''}`;
}
const car = (color: string, level: number): string => `<g transform="translate(560 ${level > 3 ? 206 : 196})"><path d="M0 34V18h26L44 0h${level === 3 ? 74 : 54}l22 18h32v20H0z" fill="${esc(color)}" stroke="#0b1512" stroke-width="5"/><path d="M36 16L49 5h22v11zM77 5h18l12 11H77z" fill="#bfe3ee"/><circle cx="32" cy="40" r="12" fill="#15181c" stroke="#8fa3a8" stroke-width="4"/><circle cx="118" cy="40" r="12" fill="#15181c" stroke="#8fa3a8" stroke-width="4"/></g>`;

export function lifeTab(st: CareerState): string {
  const l = lifeView(st);
  const p = V.playerView(st);
  return `<div class="col life"><section class="home" ><svg viewBox="0 0 760 280" preserveAspectRatio="xMidYMax meet" shape-rendering="crispEdges" aria-hidden="true"><rect y="228" width="760" height="60" fill="${l.home > 2 ? '#3d8a4a' : '#7d7466'}"/>${house(l.home)}${l.car ? car(l.car.color, l.car.level) : ''}</svg>
    ${hero({ ...p.look }, l.outfit ? { ...p.club, primary: l.outfit, secondary: '#1b2433', pattern: 'liso' } : p.club, l.outfit ? 0 : p.jersey, { size: 170, boots: l.boots })}</section>
  <section class="panel money"><dl><dt>Caja</dt><dd>${p.bank}</dd><dt>Entra por fecha</dt><dd class="up">+${l.income}</dd><dt>Sale por fecha</dt><dd class="dn">−${l.upkeep}</dd></dl>${l.warning ? `<p class="veto">${esc(l.warning)}</p>` : ''}</section></div>
  <div class="col">${l.groups.map((g) => `<section class="panel"><h3>${g.name}<span>${g.text}</span></h3><div class="grid shop">${g.items.map((i) => btn('shop', i.name, { arg: i.id, sub: i.text, price: i.state, off: i.off, tone: i.on ? 'on' : '' })).join('')}</div></section>`).join('')}</div>`;
}
