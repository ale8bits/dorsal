import { memoryView } from '../app/memory.ts';
import type { CareerState } from '../types/index.ts';
import { esc, portrait } from './kit.ts';

export function pledgeCard(st: CareerState): string {
  const p = memoryView(st).pledge;
  return p ? `<div class="goal pledge"><div><small>Tu palabra</small><b>${esc(p.text)}</b></div><p>${esc(p.state)}</p></div>` : '';
}
export function peoplePanel(st: CareerState): string {
  const m = memoryView(st);
  if (!m.friend && !m.mentor && !m.partner && !m.protege) return '';
  return `<section class="panel people"><h3>Tu gente</h3>${m.partner ? `<div>${portrait(m.partner.look, m.partner.club.primary, m.partner.club.secondary, 0, 54)}<p><b>${esc(m.partner.name)} <span class="level" aria-label="Nivel ${m.partner.level} de 3">${'●'.repeat(m.partner.level)}${'○'.repeat(3 - m.partner.level)}</span></b><small>Tu socio · ${m.partner.text} · ${m.partner.games} ${m.partner.games === 1 ? 'partido' : 'partidos'}${m.partner.links ? `, ${m.partner.links} ${m.partner.links === 1 ? 'gol' : 'goles'} a medias` : ''}</small></p></div>` : ''}${m.friend ? `<div>${portrait(m.friend.look, m.friend.club.primary, m.friend.club.secondary, 0, 54)}<p><b>${esc(m.friend.name)}</b><small>Tu amigo · ${m.friend.here ? 'juega contigo y te busca más' : esc(m.friend.club.name)}</small></p></div>` : ''}
  ${m.protege ? `<div>${portrait(m.protege.look, m.protege.club.primary, m.protege.club.secondary, 0, 54, m.protege.age)}<p><b>${esc(m.protege.name)} <span class="kid">${m.protege.ovr}<i> ▸ ${m.protege.potential}</i></span></b><small>Tu juvenil · ${m.protege.position}, ${m.protege.age} años · ${esc(m.protege.text)}${m.protege.trust ? ` · ${m.protege.trust}` : ''}</small></p></div>` : ''}
  ${m.mentor ? `<div><span class="board-icon" aria-hidden="true">DT</span><p><b>${esc(m.mentor.name)}</b><small>Tu mentor · ${m.mentor.here ? 'te dirige' : `dirige al ${esc(m.mentor.club)}`}</small></p></div>` : ''}</section>`;
}
export function diary(st: CareerState): string {
  const m = memoryView(st);
  return `<section class="panel diary"><h3>Lo que no se olvida <span>${m.kept + m.broken ? `Promesas: ${m.kept} cumplidas, ${m.broken} rotas` : ''}</span></h3>${m.diary.slice(0, 14).map((d) => `<p><b>${d.year}</b> ${esc(d.text)}</p>`).join('') || '<p>Tus decisiones quedarán escritas aquí.</p>'}</section>`;
}
