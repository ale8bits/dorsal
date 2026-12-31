import type { quickOptions } from '../app/quick.ts';
import { btn, crest, esc } from './kit.ts';

export interface RoomView {
  stage: 'fuera' | 'crear' | 'buscar' | 'sala'; host: boolean; name: string; club: string; street: boolean;
  other: { name: string; club: string } | null; address: string; error: string; found: { address: string; name: string }[];
}
type Options = ReturnType<typeof quickOptions>;
const dots = '<span class="wait"><i></i><i></i><i></i></span>';

/** Jugar con otro celular en la misma wifi. */
export function room(o: Options, v: RoomView): string {
  const club = (id: string) => o.flatMap((l) => l.clubs).find((c) => c.id === id)!;
  const card = (id: string, who: string, mine: boolean) => {
    const c = club(id);
    return `<section class="panel pick"><small>${esc(who)}</small>${crest(c, 92)}<h2>${esc(c.name)}</h2><b class="pill">${c.ovr}</b>${mine ? `<select id="r-club" aria-label="Tu club">${o.map((l) => `<optgroup label="${esc(l.name)}">${l.clubs.map((x) => `<option value="${esc(x.id)}" ${x.id === id ? 'selected' : ''}>${esc(x.name)} · ${x.ovr}</option>`).join('')}</optgroup>`).join('')}</select>` : `<p class="fine">${esc(who)} elige en su celular</p>`}</section>`;
  };
  const error = v.error ? `<p class="fine error">${esc(v.error)}</p>` : '';
  let body = '';
  if (v.stage === 'fuera') body = `<p>Cada persona juega en su celular. Los dos tienen que estar en la misma wifi, o uno conectado a la zona wifi del otro. No gasta datos.</p>
    <label class="field">Tu nombre<input id="r-name" maxlength="20" value="${esc(v.name)}" placeholder="Como quieras que te vea"></label>
    <div class="versus two-ways"><button class="btn big go" data-cmd="room-create">Crear partida<small>El otro celular te encontrará</small></button><button class="btn big" data-cmd="room-search">Buscar partida<small>Si la creó el otro celular</small></button></div>`;
  else if (v.stage === 'crear') body = `<section class="panel lobby"><h2>Esperando al otro celular ${dots}</h2><p>En el otro: <b>Partido rápido → Dos celulares → Buscar partida</b>.</p>${v.address ? `<p class="fine">Si no aparece, que escriba esta dirección: <b class="addr">${esc(v.address)}</b></p>` : '<p class="fine error">Este celular no está conectado a ninguna wifi.</p>'}</section>`;
  else if (v.stage === 'buscar') body = `<section class="panel lobby"><h2>${v.found.length ? 'Partidas encontradas' : `Buscando ${dots}`}</h2>${v.found.map((f) => `<button class="btn go found" data-cmd="room-join" data-arg="${esc(f.address)}">Jugar contra ${esc(f.name)}</button>`).join('')}
    <div class="byhand"><input id="r-address" inputmode="decimal" placeholder="¿No sale? Escribe la dirección que ves en el otro" aria-label="Dirección del otro celular">${btn('room-hand', 'Entrar')}</div></section>`;
  else {
    const same = v.other !== null && v.other.club === v.club;
    body = `<div class="versus">${card(v.club, 'Tú', true)}<em>VS</em>${v.other ? card(v.other.club, v.other.name, false) : ''}</div>
    <div class="chips">${([[false, 'Estadio'], [true, 'Barrio, 5 contra 5']] as const).map(([on, t]) => `<button class="chip ${v.street === on ? 'on' : ''}" data-cmd="room-field" data-arg="${on ? '1' : ''}" ${v.host ? '' : 'disabled'}>${t}</button>`).join('')}</div>
    ${same ? '<p class="fine error">Elegid clubes distintos.</p>' : v.host ? '' : `<p class="fine">${esc(v.other?.name ?? '')} creó la partida: cuando le dé a Jugar, empieza en los dos.</p>`}`;
  }
  const play = v.stage === 'sala' && v.host ? btn('room-play', 'Jugar', { tone: 'go big', off: !v.other || v.other.club === v.club }) : '';
  return `<main class="flow quick room"><section class="intro"><h1>Dos celulares</h1></section>${body}${error}<div class="actions">${btn(v.stage === 'fuera' ? 'quick' : 'room-leave', v.stage === 'sala' ? 'Salir' : 'Volver')}${play}</div></main>`;
}
