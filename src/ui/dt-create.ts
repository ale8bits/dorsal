import type { CreateView, DtDraft } from '../app/dt.ts';
import { btn, crest, esc, HAIR_NAMES, HAIRS, hero, SKINS } from './kit.ts';

/** Media estrella con recorte: se lee de un vistazo y ocupa poco. */
export const stars = (n: number): string => `<span class="stars" role="img" aria-label="${String(n).replace('.', ',')} de 5 estrellas" style="--n:${n}">★★★★★</span>`;

/** Lo primero: ¿juegas o diriges? */
export const mode = (): string => `<main class="flow choose"><h1>¿Qué carrera quieres vivir?</h1>
  <div class="mode-cards">
    <button class="mode" data-cmd="mode" data-arg="jugador"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 3-7 3-8 0z"/></svg><b>Modo Jugador</b><p>Eres un futbolista. Controlas solo a tu jugador, del barrio a la retirada.</p></button>
    <button class="mode" data-cmd="mode" data-arg="manager"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v17H5zM9 2h6v4H9zM8 11l3 3M11 11l-3 3M14 12a2 2 0 1 0 .1 0M8 18h8"/></svg><b>Modo Mánager</b><p>Eres el DT. Directiva, cuentas, plantilla y banquillos: gana o te echan.</p></button>
  </div><div class="actions">${btn('title', 'Volver')}</div></main>`;

type Real = CreateView['clubs'][number]['real'];
/** Cómo está el club de verdad. */
export const realLine = (r: Real): string => (r ? `<p class="real"><b class="${r.tone}">${r.mood}</b>${r.table ? ` · ${esc(r.table)}` : ''}${r.cash ? ` · ${r.cash}` : ''}${r.note ? `<small>${esc(r.note)}</small>` : ''}</p>` : '');
const option = (id: string, label: string, on: boolean): string => `<option value="${esc(id)}" ${on ? 'selected' : ''}>${esc(label)}</option>`;
const pickers = (cmd: string, list: { id: string; name: string; text: string; on: boolean }[]): string =>
  list.map((x) => `<button class="type ${x.on ? 'on' : ''}" data-cmd="${cmd}" data-arg="${x.id}" aria-pressed="${x.on}"><b>${esc(x.name)}</b><small>${esc(x.text)}</small></button>`).join('');

export function createDt(d: DtDraft, nations: { id: string; name: string }[], v: CreateView): string {
  const dots = (cmd: string, list: string[], on: number) => list.map((c, i) => `<button class="dot ${i === on ? 'on' : ''}" style="background:${c}" data-cmd="${cmd}" data-arg="${i}" aria-label="Opción ${i + 1}"></button>`).join('');
  const c = v.chosen;
  return `<main class="create dt-create">
  <section class="stage">${hero(d.look, c?.club ?? v.fallback, 0, { size: 340 })}<h2>${esc(d.name || 'Sin nombre')}</h2><p>${c ? `DT del ${esc(c.club.name)}` : 'DT sin equipo'}</p></section>
  <section class="panel form"><h1>Tu entrenador</h1>
    <div class="row"><label>Nombre<input id="dt-name" maxlength="22" value="${esc(d.name)}" placeholder="Tu nombre" autocomplete="off"></label>
    <label>País<select id="dt-nation">${nations.map((n) => option(n.id, n.name, n.id === d.nationId)).join('')}</select></label></div>
    <div class="look"><span>Piel</span>${dots('skin', SKINS, d.look.skin)}</div>
    <div class="look"><span>Pelo</span><button class="chip" data-cmd="hair" data-arg="1">${HAIR_NAMES[d.look.hair]} ›</button>${dots('haircolor', HAIRS, d.look.hairColor)}</div>
    <h3>¿A qué juegan tus equipos?</h3><div class="origins five">${pickers('dt-style', v.styles)}</div>
    <h3>¿Quién eres en el fútbol?</h3><div class="origins">${pickers('dt-fame', v.fames)}</div>
    <h3>¿Dónde empiezas?</h3>
    <div class="chips"><button class="chip ${v.jobless ? '' : 'on'}" data-cmd="dt-jobless" data-arg="" aria-pressed="${!v.jobless}">Elegir club</button><button class="chip ${v.jobless ? 'on' : ''}" data-cmd="dt-jobless" data-arg="1" aria-pressed="${v.jobless}">Sin equipo, a esperar ofertas</button></div>
    ${v.jobless ? '<p class="note">Empiezas en casa con el teléfono al lado. Te llamarán clubes modestos: elige uno, o deja pasar fechas y busca banquillos vacíos.</p>' : `
    <label>Liga<select id="dt-league">${v.leagues.map((l) => option(l.id, l.name, l.on)).join('')}</select></label>
    <div class="clubs">${v.clubs.map((x) => `<button class="type club ${x.on ? 'on' : ''}" data-cmd="dt-club" data-arg="${x.club.id}" aria-pressed="${x.on}">${crest(x.club, 38)}<span><b>${esc(x.club.name)}</b>${stars(x.stars)}</span><em class="h${x.hard}">${x.level}</em>
      <small>Fichajes <b>${x.transfers}</b></small><small>Sueldos <b>${x.bill}/sem</b></small><small class="wide">Piden: ${x.ask}</small>${x.real ? `<small class="wide ${x.real.tone}">${x.real.mood}</small>` : ''}</button>`).join('')}</div>
    ${c ? `${c.real ? `<h3>Así está hoy ${esc(c.club.name)}</h3>${realLine(c.real)}` : ''}<p class="fine">${esc(c.club.name)} viene de jugar con: ${esc(c.school)}. Podrás comprometer ${c.room} por semana en sueldos nuevos.</p>` : ''}`}
    <label class="check"><input type="checkbox" id="dt-alias" ${d.aliases ? 'checked' : ''}> Usar clubes y jugadores ficticios</label>
    <div class="actions">${btn('create', 'Volver')}${btn('dt-start', c ? `Firmar por ${c.club.name}` : 'Empezar sin equipo', { tone: 'go' })}</div>
  </section></main>`;
}
