import type { AfterView } from '../app/after.ts';
import type { hudView } from '../app/live.ts';
import { AfterStage } from '../render/after.ts';
import { drawHeat } from '../render/heat.ts';
import { afterPanel, mineBody, teamsBody } from '../ui/after.ts';
import { Pace } from './pace.ts';

/** El panel del final, con su escena y sus dos páginas de datos. */
export class LiveAfter {
  private raf = 0;
  private from = performance.now();
  private kind: 'trofeo' | 'camiseta' = 'trofeo';
  private readonly root: HTMLElement;
  private readonly hud: ReturnType<typeof hudView>;
  private readonly view: AfterView;
  private readonly pitch: { length: number; width: number };
  constructor(root: HTMLElement, hud: ReturnType<typeof hudView>, view: AfterView, pitch: { length: number; width: number }, title: string) {
    this.root = root; this.hud = hud; this.view = view; this.pitch = pitch;
    root.innerHTML = afterPanel(hud, view, title);
    this.tab('equipos');
    const stage = new AfterStage(root.querySelector<HTMLCanvasElement>('#after-stage')!);
    const pace = new Pace();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = (now: number) => {
      this.raf = requestAnimationFrame(frame);
      const t = (performance.now() - this.from) / 1000;
      // Pasada la escena, la grada sigue viva pero con la mitad de dibujos.
      if (pace.ready(now, t < 6 ? 60 : 30)) stage.draw({ kind: this.kind, still, star: this.kind === 'camiseta' ? view.mine! : view.star }, t);
    };
    frame(performance.now());
  }
  stop(): void { cancelAnimationFrame(this.raf); }
  tab(name: string): void {
    const mine = name === 'mio' && this.view.track !== null;
    this.root.querySelector('#end-body')!.innerHTML = mine ? mineBody(this.view) : teamsBody(this.hud);
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-cmd="end-tab"]')) b.setAttribute('aria-pressed', String((b.dataset.arg === 'mio') === mine));
    if (mine) drawHeat(this.root.querySelector<HTMLCanvasElement>('#heat')!, this.view.track!, this.pitch);
  }
  shirt(): void {
    this.kind = 'camiseta';
    this.from = performance.now();
    this.root.querySelector('[data-cmd="shirt"]')?.remove();
    const text = this.root.querySelector('#after-text')!;
    text.classList.add('one');
    text.innerHTML = '<b>Tu camiseta ya tiene dueño</b><span>La va a guardar toda la vida.</span>';
  }
}
