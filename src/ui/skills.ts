import { skillsView } from '../app/skills.ts';
import type { CareerState } from '../types/index.ts';
import { playerView } from '../app/views.ts';
import { hint } from './touch.ts';
import { btn, hero } from './kit.ts';

export function skillsTab(st: CareerState): string {
  const v = skillsView(st);
  const p = playerView(st);
  return `<section class="panel wide"><h3>Jugadas <span>Un punto por temporada y otro cada tres objetivos seguidos</span></h3>
  <p class="slots-note"><b>${v.points}</b> ${v.points === 1 ? 'punto' : 'puntos'} por gastar · Llevas <b>${v.used}</b> de <b>${v.slots}</b> al campo</p>
  <div class="grid skills">${v.list.map((s) => btn('skill', s.name, {
    arg: s.id, tone: s.on ? 'on' : '', off: !s.known && (!s.able || v.points < 1), sub: `${s.text}. ${hint(s.how)}`, price: s.on ? 'La llevas · Quitar' : s.known ? 'Aprendida · Llevar' : s.able ? 'Aprender' : s.need,
  })).join('')}</div></section>
  <section class="panel wide"><h3>Tu celebración <span>La que harás al marcar</span></h3><div class="dances">${v.celebrations.map((c) => `<button class="dance ${c.on ? 'on' : ''}" data-cmd="celebrate" data-arg="${c.id}" aria-pressed="${c.on}">${hero(p.look, p.club, p.jersey, { size: 112, mood: 'fiesta', dance: c.id, keeper: p.positionShort === 'POR' })}<b>${c.name}</b></button>`).join('')}</div></section>`;
}
