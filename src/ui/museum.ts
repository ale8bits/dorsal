import { museumView, shadowView } from '../app/museum.ts';
import * as V from '../app/views.ts';
import type { CareerState } from '../types/index.ts';
import { crest, esc, hero } from './kit.ts';
import { diary } from './memory.ts';

const shirt = (c: V.ClubView, n: number): string => {
  const k = V.kitOf(c);
  const safe = (v: string) => (/^#[0-9a-f]{3,8}$/i.test(v) ? v : '#888888');
  const [a, b] = [safe(k.primary), safe(k.secondary)];
  const art = k.pattern === 'rayas' ? [15, 25, 35].map((x) => `<rect x="${x}" y="6" width="5" height="46" fill="${b}"/>`).join('') : k.pattern === 'franja' ? `<rect x="23" y="6" width="9" height="46" fill="${b}"/>` : k.pattern === 'mitades' ? `<rect x="27" y="6" width="15" height="46" fill="${b}"/>` : '';
  return `<svg viewBox="0 0 54 58" width="92" height="99" shape-rendering="crispEdges" aria-hidden="true"><path fill="#14161b" d="M10 2h34l10 12-8 10-3-3v35H11V21l-3 3L0 14z"/><path fill="${a}" d="M12 4h30l9 10-5 7-5-4v37H13V17l-5 4-5-7z"/>${art}<path fill="#14161b" d="M20 4h14l-4 6h-6z"/><text x="27" y="38" text-anchor="middle" font-size="19" font-weight="800" font-family="Bahnschrift,Arial" fill="#fff" stroke="#14161b" stroke-width="3" paint-order="stroke">${n}</text></svg>`;
};
const meter = (share: number): string => `<i class="meter"><u style="width:${share}%"></u></i>`;

export function achievements(st: CareerState): string {
  const m = museumView(st);
  return `<section class="panel wide"><h3>Logros <span>${m.done} de ${m.total}</span></h3><div class="medals">${m.achievements.map((a) => `<div class="${a.year ? 'on' : ''}"><b>${a.name}</b><small>${a.text}</small>${a.year ? `<em>${a.year}</em>` : meter(a.share)}</div>`).join('')}</div></section>`;
}
export function family(st: CareerState): string {
  const m = museumView(st);
  return m.family.length ? `<section class="panel"><h3>La familia</h3>${m.family.map((a) => `<div class="kin">${hero({ ...a.look }, a.club, a.jersey, { size: 84, keeper: a.position === 'POR' })}<p><b>${esc(a.name)}</b><small>${a.from}–${a.to} · ${esc(a.club.name)}</small><small>${a.goals} goles · ${a.titles} títulos · ${esc(a.legacyTitle)}</small></p></div>`).join('')}</section>` : '';
}
export function shadowPanel(st: CareerState): string {
  const s = shadowView(st);
  return s ? `<section class="panel rival"><h3>La sombra del apellido <span>${esc(s.title)}</span></h3><table><thead><tr><th></th><th>Tú</th><th>${esc(s.name.split(' ')[0])}</th></tr></thead><tbody>${s.rows.map(([k, a, b]) => `<tr><th>${k}</th><td class="${a > b ? 'win' : ''}">${a}</td><td class="${b > a ? 'win' : ''}">${b}</td></tr>`).join('')}</tbody></table></section>` : '';
}

export function museum(st: CareerState): string {
  const m = museumView(st);
  const p = V.playerView(st);
  const statues = m.shirts.filter((s) => s.step === 4);
  return `${statues.length ? `<section class="panel wide statues">${statues.map((s) => `<figure>${hero(p.look, s.club, s.number, { size: 170, mood: 'fiesta', dance: 'calma', keeper: p.positionShort === 'POR' })}<figcaption>${esc(p.name)}<small>${esc(s.club.name)}</small></figcaption></figure>`).join('')}</section>` : ''}
  <section class="panel wide"><h3>Tus camisetas</h3><div class="rack">${m.shirts.map((s) => `<article>${shirt(s.club, s.number)}<div><b>${esc(s.club.name)}</b><small>${s.appearances} partidos · ${p.positionShort === 'POR' ? '' : `${s.goals} goles · `}${s.titles} ${s.titles === 1 ? 'título' : 'títulos'}</small>${s.step ? `<em>${s.fame}</em>` : ''}${s.next ? `<small>Siguiente: ${s.next.name}</small>${meter(s.next.share)}` : ''}</div></article>`).join('')}</div></section>
  ${m.records.length && p.positionShort !== 'POR' ? `<section class="panel"><h3>Récords de goles <span>Adaptados al calendario del juego</span></h3>${m.records.map((r) => `<div class="recline">${crest(r.club, 26)}<p><b>${r.broken ? 'Récord tuyo' : esc(r.name)}</b><small>${r.mine} de ${r.goals}</small>${meter(Math.min(100, r.mine / r.goals * 100))}</p></div>`).join('')}</section>` : ''}
  ${family(st)}${diary(st)}${achievements(st)}`;
}
