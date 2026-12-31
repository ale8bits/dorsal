import { POSITION } from '../app/labels.ts';
import { ARCHETYPE_OF, POSITION_TEXT, type startOptions } from '../app/setup.ts';
import type { Position } from '../types/index.ts';
import { btn, crest, esc, HAIR_NAMES, HAIRS, hero, SKINS } from './kit.ts';

export interface Draft { name: string; nationId: string; position: Position; roll: number; look: { skin: number; hair: number; hairColor: number; boots: number }; clubId: string; aliases: boolean; heir?: { child: 'hijo' | 'hija'; parent: string; legacy: number } | undefined }

/** El campo visto desde arriba, atacando hacia arriba: se toca el puesto. */
const board = (on: Position): string => `<div class="posboard" role="group" aria-label="Elige tu posición"><i class="mid"></i><i class="box"></i><i class="box own"></i>
  ${(Object.keys(ARCHETYPE_OF) as Position[]).map((p) => `<button data-cmd="position" data-arg="${p}" class="spot ${p === on ? 'on' : ''}" style="left:${POSITION_TEXT[p]!.x}%;top:${POSITION_TEXT[p]!.y}%" aria-pressed="${p === on}" title="${POSITION[p]}">${p}</button>`).join('')}</div>`;

export function create(d: Draft, nations: { id: string; name: string }[], { league, clubs }: ReturnType<typeof startOptions>): string {
  const club = clubs.find((c) => c.id === d.clubId) ?? clubs[0]!;
  const dots = (cmd: string, list: string[], on: number) => list.map((c, i) => `<button class="dot ${i === on ? 'on' : ''}" style="background:${c}" data-cmd="${cmd}" data-arg="${i}" aria-label="Opción ${i + 1}"></button>`).join('');
  return `<main class="create">
  <section class="stage">${hero(d.look, club, club.jersey, { size: 380, mood: 'corre', keeper: d.position === 'POR' })}<h2>${esc(d.name || 'Sin nombre')}</h2><p>15 años · ${esc(POSITION[d.position])}</p></section>
  <section class="panel form">
    <h1>${d.heir ? 'La siguiente generación' : 'Crea tu futbolista'}</h1>${d.heir ? `<p class="note">${d.heir.child === 'hija' ? 'Hija' : 'Hijo'} de ${esc(d.heir.parent)}. Su legado de ${d.heir.legacy} sube tu techo y también lo que se espera de ti.</p>` : ''}
    <div class="row"><label>Nombre<input id="f-name" maxlength="22" value="${esc(d.name)}" placeholder="Tu nombre" autocomplete="off"></label>
    <label>País<select id="f-nation">${nations.map((n) => `<option value="${n.id}" ${n.id === d.nationId ? 'selected' : ''}>${esc(n.name)}</option>`).join('')}</select></label></div>
    <h3>¿Dónde juegas?</h3>
    <div class="where">${board(d.position)}<div class="job"><b>${esc(POSITION[d.position])}</b><p>${esc(POSITION_TEXT[d.position]!.text)}</p><p class="fine">Toca otro puesto del campo para cambiar. Atacas hacia arriba.</p></div></div>
    <h3>Te quieren tres equipos <span>${esc(league)}</span></h3>
    <div class="teams">${clubs.map((c) => `<button data-cmd="club" data-arg="${c.id}" class="type ${c.id === club.id ? 'on' : ''}" aria-pressed="${c.id === club.id}">${crest(c, 40)}<b>${esc(c.name)}</b><small>${esc(c.say)}</small><em>Te dan el ${c.jersey}</em></button>`).join('')}</div>
    <p class="fine">El dorsal lo pone el club. Juega unos partidos y podrás pedir otro.</p>
    <h3>Aspecto</h3>
    <div class="look"><span>Piel</span>${dots('skin', SKINS, d.look.skin)}</div>
    <div class="look"><span>Pelo</span><button class="chip" data-cmd="hair" data-arg="1">${HAIR_NAMES[d.look.hair]} ›</button>${dots('haircolor', HAIRS, d.look.hairColor)}</div>
    ${d.heir ? '' : `<label class="check"><input type="checkbox" id="f-alias" ${d.aliases ? 'checked' : ''}> Usar clubes y jugadores ficticios</label>`}
    <div class="actions">${btn(d.heir ? 'resume' : 'title', 'Volver')}${btn('start', 'Empezar en el barrio', { tone: 'go' })}</div>
  </section></main>`;
}
