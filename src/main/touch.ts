import { nativeApp, type ButtonName, type Controls } from '../platform/browser.ts';

export const isTouch = (): boolean => matchMedia('(pointer: coarse)').matches;
/** Pasado el borde de la palanca, corres: el pulgar derecho queda libre para el balón. */
const SPRINT_AT = 1.12;
const RADIUS = 58;
/** Píxeles que hay que deslizar para regatear. */
const SWIPE = 15;

/** Conecta la palanca flotante y los botones táctiles del partido o del ejercicio en pantalla. */
export function bindTouch(controls: Controls, second: Controls | null = null): void {
  if (!isTouch()) return;
  document.querySelector('.match')!.classList.add('has-touch');
  const [one, two] = document.querySelectorAll<HTMLElement>('.half');
  bindPads(controls, one ?? document.querySelector<HTMLElement>('.touch')!);
  if (two && second) bindPads(second, two);
}
/** Hay un mando conectado: lo lleva la segunda persona y la pantalla queda entera para la primera. */
export const hasGamepad = (): boolean => (navigator.getGamepads?.() ?? []).some((p) => p?.connected);

function bindPads(controls: Controls, root: HTMLElement): void {
  const zone = root.querySelector<HTMLElement>('.stick-zone')!;
  const stick = root.querySelector<HTMLElement>('.stick')!;
  const knob = stick.firstElementChild as HTMLElement;
  let origin = { x: 0, y: 0 };
  let running = false;
  const run = (on: boolean) => { if (on !== running) { running = on; controls.press('sprint', on); stick.classList.toggle('racing', on); } };
  const move = (e: PointerEvent) => {
    const x = (e.clientX - origin.x) / RADIUS;
    const y = (e.clientY - origin.y) / RADIUS;
    const far = Math.hypot(x, y);
    const k = Math.max(1, far);
    // Zona muerta: apoyar el dedo no mueve.
    controls.touchMove = far < 0.16 ? { x: 0, y: 0 } : { x: x / k, y: y / k };
    knob.style.transform = `translate(${x / k * 36}px, ${y / k * 36}px)`;
    run(far > SPRINT_AT);
  };
  zone.onpointerdown = (e) => {
    zone.setPointerCapture(e.pointerId);
    const box = zone.getBoundingClientRect();
    origin = { x: e.clientX, y: e.clientY };
    Object.assign(stick.style, { left: `${e.clientX - box.left - stick.offsetWidth / 2}px`, top: `${e.clientY - box.top - stick.offsetHeight / 2}px`, bottom: 'auto' });
    stick.classList.add('on');
    move(e);
  };
  zone.onpointermove = (e) => { if (zone.hasPointerCapture(e.pointerId)) move(e); };
  zone.onpointerup = zone.onpointercancel = () => { controls.touchMove = { x: 0, y: 0 }; run(false); knob.style.transform = ''; stick.removeAttribute('style'); stick.classList.remove('on'); };
  root.querySelectorAll<HTMLElement>('[data-pad]').forEach((b) => {
    const name = b.dataset.pad as ButtonName;
    const press = (on: boolean) => {
      b.classList.toggle('down', on);
      controls.press(name, on);
      // El mismo botón centra con el balón y cambia de jugador sin él.
      if (name === 'cross') controls.press('switch', on);
    };
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); navigator.vibrate?.(8); press(true); };
    b.onpointerup = b.onpointercancel = () => press(false);
    b.oncontextmenu = (e) => e.preventDefault();
  });
  bindGestures(controls, root.querySelector<HTMLElement>('.swipe-zone')!);
}

/** El pulgar derecho fuera de los botones: deslizar regatea, mantener cubre el balón. */
function bindGestures(controls: Controls, zone: HTMLElement): void {
  let start: { x: number; y: number } | null = null;
  let timer = 0;
  let last = 0;
  const end = () => { clearTimeout(timer); controls.press('shield', false); start = null; };
  zone.onpointerdown = (e) => {
    zone.setPointerCapture(e.pointerId);
    start = { x: e.clientX, y: e.clientY };
    timer = window.setTimeout(() => controls.press('shield', true), 230);
  };
  zone.onpointermove = (e) => {
    if (!start) return;
    const far = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    // En cuanto el dedo se mueve ya no va a cubrir: es un regate.
    if (far > 7) clearTimeout(timer);
    if (far < SWIPE || e.timeStamp - last < 260) return;
    // Sin levantar el dedo se puede encadenar otro desde aquí.
    start = { x: e.clientX, y: e.clientY };
    last = e.timeStamp;
    controls.press('shield', false);
    navigator.vibrate?.(12);
    controls.press('skill', true); controls.press('skill', false);
  };
  zone.onpointerup = zone.onpointercancel = end;
}

/** En el celular el partido ocupa toda la pantalla y en horizontal, si el navegador deja. */
export async function goWide(): Promise<void> {
  if (nativeApp) { nativeApp.wide(true); return; }
  if (!isTouch()) return;
  try {
    await document.documentElement.requestFullscreen?.();
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape');
  } catch { /* iPhone no deja: se juega igual */ }
}
export function leaveWide(): void {
  nativeApp?.wide(false);
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
}
