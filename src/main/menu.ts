import { Pace } from './pace.ts';
import { TitleScene } from '../render/title.ts';
import { drawPlayer } from '../render/player.ts';
import type { Celebration, KitColors, MatchPlayer } from '../types/index.ts';

interface Hero { look: MatchPlayer['look']; kit: KitColors; jersey: number; energy: number; mood: 'normal' | 'fiesta' | 'corre'; keeper: boolean; left: boolean; dance?: Celebration }

/** Da vida a los menús: jugador animado, barras que se mueven y entrada escalonada de paneles. */
export class MenuMotion {
  private raf = 0;
  private title: TitleScene | null = null;
  private titleStart: number | null = null;
  private screen = '';
  private readonly bars = new Map<string, number>();
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Llamar tras pintar. `screen` cambia al pasar de pantalla, no al pulsar un botón dentro de ella. */
  refresh(root: HTMLElement, screen: string): void {
    cancelAnimationFrame(this.raf);
    root.classList.toggle('enter', screen !== this.screen);
    if (screen !== this.screen) { root.style.animation = 'none'; void root.offsetWidth; root.style.animation = ''; }
    this.screen = screen;
    this.moveBars(root);
    const canvases = [...root.querySelectorAll<HTMLCanvasElement>('canvas[data-hero]')];
    const backdrop = root.querySelector<HTMLCanvasElement>('#title-scene');
    if (!backdrop) this.title = null;
    else {
      // Volver a pintar la portada no reinicia la película.
      this.titleStart ??= performance.now() / 1000;
      this.title = new TitleScene(backdrop, this.titleStart);
    }
    if (!canvases.length && !this.title) return;
    const heroes = canvases.map((c) => ({ canvas: c, hero: JSON.parse(c.dataset.hero!) as Hero }));
    // Quieto solo respira: con 30 dibujos se ve igual. La portada, los bailes y las carreras van a 60.
    const fps = this.title || heroes.some((h) => h.hero.mood !== 'normal' || h.hero.dance) ? 60 : 30;
    const pace = new Pace();
    const frame = (t: number) => {
      if (!this.calm) this.raf = requestAnimationFrame(frame);
      if (!pace.ready(t, fps)) return;
      this.title?.draw(t / 1000, this.calm ? 9.6 : undefined);
      // Los que quedan fuera de la pantalla no se pintan.
      for (const h of heroes) { const box = h.canvas.getBoundingClientRect(); if (this.calm || (box.bottom > 0 && box.top < innerHeight)) this.paint(h.canvas, h.hero, t / 1000); }
    };
    frame(performance.now());
  }
  stop(): void { cancelAnimationFrame(this.raf); this.screen = ''; }

  private moveBars(root: HTMLElement): void {
    for (const el of root.querySelectorAll<HTMLElement>('.bar')) {
      const key = el.dataset.bar!;
      const now = Number(el.dataset.value);
      const old = this.bars.get(key);
      this.bars.set(key, now);
      if (old === undefined || old === now) continue;
      const fill = el.querySelector('u')!;
      const chip = document.createElement('em');
      chip.className = now > old ? 'gain' : 'loss';
      chip.textContent = `${now > old ? '+' : ''}${now - old}`;
      el.querySelector('b')!.prepend(chip);
      if (this.calm) continue;
      fill.style.width = `${old}%`;
      void fill.offsetWidth;
      fill.style.width = `${now}%`;
    }
  }

  private paint(canvas: HTMLCanvasElement, h: Hero, t: number): void {
    const ctx = canvas.getContext('2d')!;
    const { width: w, height } = canvas;
    ctx.clearRect(0, 0, w, height);
    const running = h.mood === 'corre';
    const p: MatchPlayer = {
      id: h.jersey ? 'user' : 'civil', name: '', side: 'local', position: h.keeper ? 'POR' : 'DC', jersey: h.jersey, skill: {} as MatchPlayer['skill'], look: h.look, slot: { x: 0, y: 0 }, pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 },
      facing: h.left ? Math.PI - 0.5 : 0.5, intent: 'usuario', ...(h.dance ? { celebration: h.dance } : {}), action: h.mood === 'fiesta' ? 'celebra' : 'libre', actionLock: 0, touchLock: 0, think: 0, goals: 0, assists: 0, enteredAt: 0, energy: h.energy, yellow: false, sentOff: false, rating: 6,
    };
    const u = height / (h.dance ? 36 : 28);
    const kit = h.keeper ? { ...h.kit, primary: '#b7f03c', secondary: '#15181c', pattern: 'liso' as const, text: '#15181c' } : h.kit;
    drawPlayer(ctx, w / 2, height * 0.93, u, p, kit, { stride: t * 9, speed: running ? 6 : 0, time: t }, false);
  }
}
