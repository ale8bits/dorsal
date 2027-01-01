import { amount, purseOf, spent, type Purse } from '../app/purse.ts';
import type { Sound } from '../platform/sound.ts';
import type { CareerState } from '../types/index.ts';
import { spendCard } from '../ui/spend.ts';

/** Gastar se ve: cada vez que una orden te cuesta dinero, un punto o energía, pasa por el mostrador. */
export class Till {
  private before: Purse | null = null;
  private cmd = '';
  private timer = 0;
  private raf = 0;
  private card: HTMLElement | null = null;
  private readonly sound: Sound;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor(sound: Sound) { this.sound = sound; }

  /** Justo antes de hacer caso a un botón. Dentro de una escena vale lo que había al empezarla. */
  note(st: CareerState | null, cmd: string, open: boolean): void { this.close(); if (!open || !this.before) this.before = st ? purseOf(st) : null; this.cmd = cmd; }
  /** Con la pantalla ya pintada. `busy`: sigue una escena y el mostrador espera a que acabe. */
  check(st: CareerState | null, busy: boolean): void {
    if (busy || !this.before || !st) return;
    const s = spent(this.before, st, this.cmd);
    this.before = null;
    if (!s) return;
    document.body.insertAdjacentHTML('beforeend', spendCard(s));
    const card = this.card = document.body.lastElementChild as HTMLElement;
    card.onclick = () => this.close();
    const sum = card.querySelector('#till-sum')!;
    const [wait, length] = this.calm ? [0, 1] : [450, 950];
    const at = performance.now();
    let heard = -1;
    const frame = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - at - wait) / length));
      sum.textContent = amount(s.kind, s.from + (s.to - s.from) * (1 - (1 - k) ** 2));
      const tick = Math.floor(k * 9);
      if (tick !== heard && k > 0 && k < 1) { heard = tick; if (s.kind === 'dinero') this.sound.coin(tick); else this.sound.charge(tick); }
      if (k < 1) this.raf = requestAnimationFrame(frame);
      else { card.classList.add('paid'); this.sound.paid(s.kind !== 'dinero'); }
    };
    this.raf = requestAnimationFrame(frame);
    this.timer = window.setTimeout(() => this.close(), 2700);
  }
  close(): void { clearTimeout(this.timer); cancelAnimationFrame(this.raf); this.card?.remove(); this.card = null; }
}
