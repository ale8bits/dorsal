import type { QuickSetup, quickOptions } from '../app/quick.ts';
import type { SwitchMode } from '../types/index.ts';
import { isCoarse } from './touch.ts';
import { btn, crest, esc } from './kit.ts';

type Options = ReturnType<typeof quickOptions>;
const side = (o: Options, q: QuickSetup, key: 'home' | 'away', label: string): string => {
  const club = o.flatMap((l) => l.clubs).find((c) => c.id === q[key])!;
  return `<section class="panel pick"><small>${label}</small>${crest(club, 92)}<h2>${esc(club.name)}</h2><b class="pill">${club.ovr}</b>
  <select id="q-${key}" aria-label="${label}">${o.map((l) => `<optgroup label="${esc(l.name)}">${l.clubs.map((c) => `<option value="${esc(c.id)}" ${c.id === q[key] ? 'selected' : ''}>${esc(c.name)} · ${c.ovr}</option>`).join('')}</optgroup>`).join('')}</select>${btn('quick-random', 'Al azar', { arg: key })}</section>`;
};
const chip = (cmd: string, arg: string, text: string, on: boolean): string => `<button class="chip ${on ? 'on' : ''}" data-cmd="${cmd}" data-arg="${arg}">${text}</button>`;
const SWITCH: [SwitchMode, string, string][] = [
  ['auto', 'Siempre', 'Te da al mejor situado para cortar o frenar la jugada.'],
  ['sueltos', 'Balones sueltos y altos', 'Solo cambia solo con rechaces y balones por arriba.'],
  ['manual', 'Solo con el botón', 'Nadie cambia por ti, salvo al recuperar el balón.'],
];
const KEYS = [['Moverse', 'WASD', 'Flechas'], ['Correr', 'Espacio', 'M o Mayús derecha'], ['Pase / presionar', 'F', 'K'], ['Tiro / barrida', 'G', 'L'], ['Filtrado', 'R', 'I'], ['Elevado', 'T', 'J'], ['Regate', 'V', 'O'], ['Cubrir el balón', 'B', 'Coma'], ['Tiro con efecto', 'C', 'N'], ['Cambiar de jugador', 'Q', 'U']] as const;
export const quick = (o: Options, q: QuickSetup, mode: SwitchMode, wifi = false): string => `<main class="flow quick"><section class="intro"><h1>Partido rápido</h1><p>Llevas a todo el equipo. Sin el balón, cambias de jugador con ${isCoarse() ? 'C' : q.players === 2 ? 'Q o U' : 'Q (o LB en el mando)'}. La flecha blanca marca a quién pasarías. No afecta a tu carrera.</p></section>
  <div class="versus">${side(o, q, 'home', q.players === 2 ? 'Jugador 1' : 'Tú')}<em>VS</em>${side(o, q, 'away', q.players === 2 ? 'Jugador 2' : 'Máquina')}</div>
  <div class="chips">${chip('quick-players', '1', '1 jugador', q.players === 1)}${chip('quick-players', '2', isCoarse() ? '2 en este celular' : '2 en el mismo teclado', q.players === 2)}${wifi ? '<button class="chip wifi" data-cmd="room">Dos celulares por wifi</button>' : ''}${chip('quick-street', '', 'Estadio', !q.street)}${chip('quick-street', '1', 'Barrio, 5 contra 5', q.street)}</div>
  ${q.players === 2 && isCoarse() ? '<p class="fine"><b>Jugador 1</b>, la mitad izquierda; <b>Jugador 2</b>, la derecha. Cada uno tiene su palanca y sus botones A, B y C. Si conectas un mando, lo lleva el jugador 2 y la pantalla queda entera para el 1.</p>' : ''}
  <p class="fine">Cambio automático de jugador al defender</p>
  <div class="chips">${SWITCH.map(([id, name]) => chip('quick-switch', id, name, id === mode)).join('')}</div><p class="fine">${SWITCH.find(([id]) => id === mode)![2]}</p>
  ${q.players === 2 && !isCoarse() ? `<section class="panel"><table class="keys2"><thead><tr><th></th><th>Jugador 1</th><th>Jugador 2</th></tr></thead><tbody>${KEYS.map(([a, b, c]) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table><p class="fine">Si conectas un mando, lo lleva el jugador 2.</p></section>` : ''}
  <div class="actions">${btn('title', 'Volver')}${btn('quick-play', 'Jugar', { tone: 'go big', off: q.home === q.away })}</div></main>`;
