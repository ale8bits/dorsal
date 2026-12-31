/** Tres respiraciones: cuanto más cerca del anillo sueltas el aire, más descansas. */
export class Breathing {
  private raf = 0;
  private readonly scores: number[] = [];
  private start = performance.now();
  private wait = 0;
  private readonly done: (quality: number) => void;
  private readonly onKey = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); this.press(); } };

  constructor(done: (quality: number) => void) {
    this.done = done;
    // Vale tocar en cualquier parte, y cuenta al apoyar el dedo, no al levantarlo.
    document.querySelector<HTMLElement>('.rest')!.onpointerdown = (e) => { if (!(e.target as Element).closest('[data-cmd]')) this.press(); };
    window.addEventListener('keydown', this.onKey);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  stop(): void { cancelAnimationFrame(this.raf); window.removeEventListener('keydown', this.onKey); }

  /** Tamaño del círculo de 0 a 1,25; el anillo está en 1. Cada vez va algo más deprisa. */
  private size(now: number): number {
    const t = (now - this.start) / (3400 - this.scores.length * 600);
    return 0.35 + 0.9 * (1 - Math.cos(Math.min(2, t) * Math.PI)) / 2;
  }
  private frame(now: number): void {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    if (this.wait) {
      if (now < this.wait) return;
      this.wait = 0;
      if (this.scores.length === 3) { this.stop(); this.done(0.75 + this.scores.reduce((a, b) => a + b, 0) / 3 * 0.6); return; }
      this.start = now;
      document.getElementById('rest-text')!.textContent = 'Inspira…';
    }
    const k = this.size(now);
    document.getElementById('lung')!.style.transform = `scale(${k})`;
    if (now - this.start > (3400 - this.scores.length * 600) * 2) this.score(0);
  }
  private press(): void { if (!this.wait) this.score(Math.max(0, 1 - Math.abs(this.size(performance.now()) - 1) / 0.35)); }
  private score(value: number): void {
    const el = document.getElementById('tries')!.children[this.scores.length]!;
    this.scores.push(value);
    el.className = value > 0.6 ? 'ok' : value > 0.2 ? 'mid' : 'ko';
    document.getElementById('rest-text')!.textContent = value > 0.8 ? 'Perfecto' : value > 0.6 ? 'Muy bien' : value > 0.2 ? 'Casi' : 'Otra vez';
    this.wait = performance.now() + 750;
  }
}
