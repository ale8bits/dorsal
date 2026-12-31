import type { Slots } from '../app/slots.ts';
import { btn, crest, esc } from './kit.ts';

/** Tus cinco carreras: seguir una, empezar otra en un hueco o borrar. */
export function careers(slots: Slots): string {
  const list = slots.list();
  const used = list.filter((s) => s.busy).length;
  return `<main class="flow careers"><h1>Mis carreras</h1><p class="lead">${used} de ${list.length} espacios ocupados. Cada carrera se guarda sola en el suyo.</p>
  <div class="slots">${list.map(({ n, active, busy, card }) => (busy
    ? `<section class="slot ${active ? 'on' : ''}">${card ? `${crest(card.club, 44)}<div><b>${esc(card.name)}</b><small>${card.manager ? `Mánager · Prestigio ${card.manager.fame}` : `${card.position} · ${card.retired ? `retirado a los ${card.age}` : `${card.age} años`}`}</small><small>${card.manager?.jobless ? 'Sin equipo' : esc(card.club.name)} · ${card.year}/${String(card.year + 1).slice(2)}</small></div>${card.manager ? '' : `<em>${card.ovr}</em>`}` : `<div><b>Carrera ${n + 1}</b><small>No se puede leer.</small></div>`}
      <div class="slot-do">${btn('slot', card?.retired ? 'Ver' : active ? 'Continuar' : 'Jugar', { arg: String(n), tone: 'go' })}${btn('slot-drop', 'Borrar', { arg: String(n) })}</div></section>`
    : `<button class="slot empty" data-cmd="create"><b>Espacio ${n + 1}</b><small>Vacío · Empezar una carrera</small></button>`)).join('')}</div>
  <div class="actions">${btn('title', 'Volver')}${btn('import', 'Importar partida')}</div></main>`;
}
