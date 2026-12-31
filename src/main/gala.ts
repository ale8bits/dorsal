import { Pace } from './pace.ts';
import type { Reply } from '../ui/gala.ts';
import type { DramaEffects } from '../types/index.ts';
import { replies } from '../ui/gala.ts';

const SPEED = 46;
/** Lo que comparten todos los guiones; el resto del plano lo entiende su escenario. */
interface Line { shot: string; who: string; text: string; award?: string; replies?: readonly Reply[]; cheer?: 'aplauso' | 'ovacion'; peak?: true }
interface Hooks { cheer(big: boolean): void; effects(e: DramaEffects): void; done(): void }

/** Reproduce el guion: escribe cada frase, espera el toque y recoge las respuestas. */
export class LiveGala<B extends Line> {
  private raf = 0;
  private at = 0;
  private since = performance.now();
  private readonly begin = performance.now();
  private readonly beats: B[];
  private readonly hooks: Hooks;
  private readonly paint: (beat: B & { talking: boolean }, t: number, time: number) => void;
  private readonly root: HTMLElement;
  private readonly onKey = (e: KeyboardEvent) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !(e.target as Element).closest('button')) { e.preventDefault(); this.tap(); } };

  constructor(beats: B[], paint: (beat: B & { talking: boolean }, t: number, time: number) => void, hooks: Hooks) {
    this.beats = beats; this.paint = paint; this.hooks = hooks;
    this.root = document.querySelector<HTMLElement>('.gala')!;
    this.root.onclick = (e) => {
      const el = e.target as Element;
      const reply = el.closest<HTMLElement>('[data-reply]');
      if (reply) this.answer(Number(reply.dataset.reply));
      else if (el.closest('#gala-peak')) this.show(this.beats.findIndex((b) => b.peak));
      else if (!el.closest('button')) this.tap();
    };
    window.addEventListener('keydown', this.onKey);
    this.show(0);
    const pace = new Pace();
    const frame = (now: number) => { this.raf = requestAnimationFrame(frame); if (pace.ready(now)) this.draw(); };
    frame(performance.now());
  }
  stop(): void { cancelAnimationFrame(this.raf); window.removeEventListener('keydown', this.onKey); }

  private get beat(): B { return this.beats[this.at]!; }
  private get shown(): number { return Math.floor((performance.now() - this.since) / 1000 * SPEED); }
  /** El primer toque completa la frase; el siguiente pasa. */
  private tap(): void {
    if (this.shown < this.beat.text.length) { this.since = performance.now() - this.beat.text.length / SPEED * 1000 - 1; return; }
    if (this.beat.replies) return;
    if (this.at + 1 >= this.beats.length) { this.hooks.done(); return; }
    this.show(this.at + 1);
  }
  private answer(i: number): void {
    const r = this.beat.replies![i]!;
    this.hooks.effects(r.effects);
    // La respuesta se dice en el mismo plano.
    const { replies: _r, cheer: _c, ...rest } = this.beat;
    this.beats.splice(this.at + 1, 0, { ...rest, who: 'Tú', text: r.line } as B);
    this.show(this.at + 1, true);
  }
  private planeAt = performance.now();
  private show(i: number, same = false): void {
    const before = this.beat;
    this.at = i;
    this.since = performance.now();
    if (!same && (before.shot !== this.beat.shot || before.award !== this.beat.award || i === 0)) this.planeAt = this.since;
    document.getElementById('gala-who')!.textContent = this.beat.who;
    document.getElementById('gala-replies')!.innerHTML = replies(this.beat);
    document.getElementById('gala-peak')!.hidden = i >= this.beats.findIndex((b) => b.peak);
    if (this.beat.cheer) this.hooks.cheer(this.beat.cheer === 'ovacion');
  }
  private draw(): void {
    const b = this.beat;
    const now = performance.now();
    const talking = this.shown < b.text.length;
    document.getElementById('gala-text')!.textContent = b.text.slice(0, this.shown);
    this.root.classList.toggle('ready', !talking);
    this.paint({ ...b, talking }, (now - this.planeAt) / 1000, (now - this.begin) / 1000);
  }
}
