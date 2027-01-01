import { BALANCE_CONFIG } from '../config/balance.ts';
import type { Controls } from '../platform/browser.ts';
import type { Sound } from '../platform/sound.ts';
import { Scene } from '../render/scene.ts';
import { Pace } from './pace.ts';
import { bindTouch, goWide, isTouch } from './touch.ts';

export const TICK = BALANCE_CONFIG.match.tickDt;

/** Entre un lanzamiento y el siguiente: cierra a negro al acabar el resultado y abre con todos colocados. */
export function cutFade(stage: string, timer: number, resultSeconds: number): number {
  const { fadeOut, fadeIn } = BALANCE_CONFIG.match.setPiece;
  if (stage === 'resultado') return Math.min(1, Math.max(0, 1 - (resultSeconds - timer) / fadeOut));
  return stage === 'listo' ? Math.max(0, 1 - timer / fadeIn) : 0;
}

/** Lo común a ejercicios y tandas: lienzo, controles y pasos fijos de 1/60 s. */
export abstract class Stage {
  protected scene!: Scene;
  protected ended = false;
  private raf = 0;
  private readonly pace = new Pace();
  private last = 0;
  private pending = 0;
  protected readonly controls: Controls;
  protected readonly sound: Sound;
  /** Segunda persona, si la hay. */
  protected guest: Controls | null = null;
  private readonly onResize = () => this.resize();

  constructor(controls: Controls, sound: Sound) { this.controls = controls; this.sound = sound; }

  /** Pinta el marco y prepara la escena; false si no hay nada que enseñar. */
  protected abstract open(root: HTMLElement): boolean;
  protected abstract step(): void;
  /** Falta saber qué hizo el otro celular. */
  protected get held(): boolean { return false; }
  /** Velocidad del juego: 1 es la normal. */
  protected get rate(): number { return 1; }
  protected abstract paint(dt: number): void;

  mount(root: HTMLElement): void {
    if (!this.open(root)) return;
    this.scene = new Scene(document.getElementById('pitch') as HTMLCanvasElement);
    this.scene.zoneColor = '#c8f04b';
    this.resize();
    window.addEventListener('resize', this.onResize);
    this.controls.clear();
    this.controls.enabled = true;
    this.controls.onPause = () => {};
    bindTouch(this.controls, this.guest);
    void goWide();
    this.sound.start();
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  unmount(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    this.controls.enabled = false;
    this.controls.clear();
    this.sound.silence();
  }
  private resize(): void {
    const el = document.querySelector('.match');
    if (el) this.scene.resize(el.clientWidth, el.clientHeight, window.devicePixelRatio || 1, isTouch());
  }
  private frame(now: number): void {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    if (!this.pace.ready(now, this.ended ? 30 : 60)) return;
    const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000));
    this.last = now;
    if (!this.ended) for (this.pending = Math.min(this.pending + dt * this.rate, 0.1); this.pending >= TICK && !this.ended && !this.held; this.pending -= TICK) this.step();
    this.paint(dt);
  }
  protected flash(text: string, bad: boolean): void {
    const el = document.getElementById('banner')!;
    el.innerHTML = `<b class="${bad ? 'miss' : ''}">${text}</b>`;
    el.className = ''; void el.offsetWidth; el.className = 'on short';
  }
  protected close(html: string): void {
    this.ended = true;
    this.sound.whistle(2);
    document.getElementById('overlay')!.innerHTML = html;
    document.querySelector<HTMLButtonElement>('#overlay .btn')?.focus();
  }
}
