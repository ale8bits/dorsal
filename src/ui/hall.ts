/** El museo ocupa la pantalla entera; el cartel de cada pieza va encima. */
export const hallShell = (touch: boolean): string => `<div class="hall"><canvas id="hall-stage" aria-label="Tu museo: camina para ver las piezas"></canvas>
  <div class="hall-exit"><button class="btn" data-hall="salir">Salir</button></div>
  <section class="plate" aria-live="polite"><i id="hall-room"></i><b id="hall-title"></b><span id="hall-text"></span><small id="hall-hint">${touch ? 'Toca a un lado o arrastra para caminar' : 'Camina con las flechas o haciendo clic'}</small></section>
  <button class="hall-step left" data-hall="antes" aria-label="Pieza anterior">◂</button><button class="hall-step right" data-hall="despues" aria-label="Pieza siguiente">▸</button></div>`;
export function showPlate(room: string, title: string, text: string): void {
  document.getElementById('hall-room')!.textContent = room;
  document.getElementById('hall-title')!.textContent = title;
  document.getElementById('hall-text')!.textContent = text;
}
