import { btn } from './kit.ts';

/** Siempre hay una salida a la vista: de una pestaña, a la semana; de la semana o de cualquier otra pantalla, a la portada. */
export const headerExit = (tab: string): string => `<div class="exit">${tab === 'semana' ? btn('title', 'Salir') : btn('tab', '‹ Volver', { arg: 'semana' })}</div>`;
export function floatingExit(root: HTMLElement): void {
  if (root.querySelector('.exit,.gala,.dealroom,.park,.title')) return;
  const box = document.createElement('div');
  box.className = 'exit floating';
  box.innerHTML = btn('title', 'Salir');
  root.append(box);
}
/** Escape y el botón «atrás» del celular hacen lo mismo que ese botón. */
export const pressExit = (root: HTMLElement): void => root.querySelector<HTMLElement>('.exit .btn, [data-cmd=park-leave], [data-cmd=talk-quit], .create [data-cmd=title], .quick [data-cmd=title]')?.click();
