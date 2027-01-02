import { POSITION } from '../app/labels.ts';
import type { StartDraft, StartView } from '../app/origin.ts';
import { ARCHETYPE_OF, POSITION_TEXT } from '../app/setup.ts';
import type { Appearance, Position } from '../types/index.ts';
import { bar, btn, crest, esc, hero } from './kit.ts';
import { wardrobe } from './looks.ts';

export interface Draft { name: string; nationId: string; position: Position; roll: number; look: Appearance; clubId: string; aliases: boolean; start: StartDraft; heir?: { child: 'hijo' | 'hija'; parent: string; legacy: number } | undefined }

/** El campo visto desde arriba, atacando hacia arriba: se toca el puesto. */
const board = (on: Position): string => `<div class="posboard" role="group" aria-label="Elige tu posición"><i class="mid"></i><i class="box"></i><i class="box own"></i>
  ${(Object.keys(ARCHETYPE_OF) as Position[]).map((p) => `<button data-cmd="position" data-arg="${p}" class="spot ${p === on ? 'on' : ''}" style="left:${POSITION_TEXT[p]!.x}%;top:${POSITION_TEXT[p]!.y}%" aria-pressed="${p === on}" title="${POSITION[p]}">${p}</button>`).join('')}</div>`;

const option = (id: string, label: string, on: boolean): string => `<option value="${esc(id)}" ${on ? 'selected' : ''}>${esc(label)}</option>`;
/** Cómo y cuándo empiezas. La siguiente generación siempre sale del barrio. */
const beginnings = (v: StartView): string => `<h3>¿Cómo empiezas?</h3>
    <div class="origins">${v.cards.map((c) => `<button data-cmd="origin" data-arg="${c.id}" class="type ${c.on ? 'on' : ''}" aria-pressed="${c.on}"><b>${esc(c.name)}</b><small>${esc(c.text)}</small></button>`).join('')}</div>
    <h3>¿Cuándo?</h3><div class="chips when">${v.whens.map((w) => `<button data-cmd="when" data-arg="${w.id}" class="chip ${w.on ? 'on' : ''}" aria-pressed="${w.on}">${esc(w.name)}</button>`).join('')}<span class="fine">${esc(v.whens.find((w) => w.on)!.text)}</span></div>`;
const custom = (d: Draft, v: StartView): string => (!v.custom ? '' : `<div class="chips"><span>Edad</span>${v.custom.ages.map((a) => `<button class="chip ${a === d.start.age ? 'on' : ''}" data-cmd="age" data-arg="${a}">${a}</button>`).join('')}</div>
    ${v.street ? '<p class="fine">Con 15 años empiezas en el barrio: tu nivel lo dirá la cancha.</p>' : `<div class="chips"><span>Nivel</span>${v.custom.levels.map((l) => `<button class="chip ${l === d.start.ovr ? 'on' : ''}" data-cmd="level" data-arg="${l}">${l}</button>`).join('')}</div>`}`);
const clubList = (v: StartView): string => `<label>${v.players ? 'Club' : 'O cualquier otro'}<select id="f-club">${v.groups.map((g) => `<optgroup label="${esc(g.league)}">${g.clubs.map((c) => option(c.id, c.name, c.id === v.club.id)).join('')}</optgroup>`).join('')}</select></label>`;

function clubs(v: StartView): string {
  if (v.players) return `<h3>¿Quién quieres ser?</h3><div class="row">${clubList(v)}<label>Futbolista<select id="f-real">${v.players.map((p) => option(p.id, `${p.name} · ${p.position} · ${p.ovr}`, p.name === v.name)).join('')}</select></label></div><p class="fine">${esc(v.say)}</p>`;
  return `<h3>Te quieren tres equipos ${v.league ? `<span>${esc(v.league)}</span>` : ''}</h3>
    <div class="teams">${v.clubs.map((c) => `<button data-cmd="club" data-arg="${c.id}" class="type ${c.id === v.club.id ? 'on' : ''}" aria-pressed="${c.id === v.club.id}">${crest(c, 40)}<b>${esc(c.name)}</b><small>${esc(c.say)}</small>${'jersey' in c ? `<em>Te dan el ${c.jersey}</em>` : `<em>Nivel ${c.ovr}</em>`}</button>`).join('')}</div>
    ${v.street ? '<p class="fine">El dorsal lo pone el club. Juega unos partidos y podrás pedir otro.</p>' : `<div class="row">${clubList(v)}<p class="fine">${esc(v.club.name)}: ${esc(v.say)}</p></div>`}`;
}

/** Quién es de verdad: cómo es, qué ha ganado y con quién le comparan. */
const sheet = (p: NonNullable<StartView['profile']>): string => `<div class="figure"><p>${esc(p.text)}</p>
    <p class="fine"><b>${esc(p.nature)}.</b> ${p.games ? `${p.games} partidos, ${p.goals} goles${p.caps ? ` y ${p.caps} veces con su país` : ''}.` : ''} Le comparan con <b>${esc(p.rival)}</b>. Le marcó <b>${esc(p.mentor)}</b>.</p>
    <div class="chips">${p.cups.map((c) => `<span class="chip on">🏆 ${esc(c)}</span>`).join('') || '<span class="fine">La vitrina, por estrenar.</span>'}</div>
    <div class="bars four">${p.bars.map(([k, n]) => bar(k, n)).join('')}</div></div>`;

export function create(d: Draft, nations: { id: string; name: string }[], v: StartView): string {
  const own = !v.players && !v.legends;
  return `<main class="create">
  <section class="stage">${hero(v.look, v.club, v.jersey, { size: 380, mood: 'corre', keeper: v.position === 'POR' })}<h2>${esc(v.name || 'Tu jugador')}</h2><p>${v.age} años · ${esc(POSITION[v.position])}${v.ovr ? ` · Nivel ${v.ovr}` : ''}</p></section>
  <section class="panel form">
    <h1>${d.heir ? 'La siguiente generación' : 'Nueva carrera'}</h1>${d.heir ? `<p class="note">${d.heir.child === 'hija' ? 'Hija' : 'Hijo'} de ${esc(d.heir.parent)}. Su legado de ${d.heir.legacy} sube tu techo y también lo que se espera de ti.</p>` : beginnings(v)}
    ${custom(d, v)}
    ${v.legends ? `<h3>¿Quién vuelve?</h3><label>Leyenda<select id="f-legend">${v.legends.map((l) => option(l.id, `${l.name} · ${l.position}`, l.id === v.name)).join('')}</select></label>` : ''}
    ${own ? `<div class="row"><label>Nombre<input id="f-name" maxlength="22" value="${esc(d.name)}" placeholder="Tu nombre, o te ponemos uno" autocomplete="off"></label>
    <label>País<select id="f-nation">${nations.map((n) => option(n.id, n.name, n.id === d.nationId)).join('')}</select></label></div>
    <h3>¿Dónde juegas?</h3>
    <div class="where">${board(d.position)}<div class="job"><b>${esc(POSITION[d.position])}</b><p>${esc(POSITION_TEXT[d.position]!.text)}</p><p class="fine">Toca otro puesto del campo para cambiar. Atacas hacia arriba.</p></div></div>` : ''}
    ${v.profile ? sheet(v.profile) : ''}
    ${clubs(v)}
    ${own ? `<h3>Aspecto</h3>
    ${wardrobe(d.look)}` : ''}
    ${d.heir || v.players ? '' : `<label class="check"><input type="checkbox" id="f-alias" ${d.aliases ? 'checked' : ''}> Usar clubes y jugadores ficticios</label>`}
    <div class="actions">${btn(d.heir ? 'resume' : 'create', 'Volver')}${btn('start', v.street ? 'Empezar en el barrio' : `Empezar en ${v.club.name}`, { tone: 'go' })}</div>
  </section></main>`;
}
