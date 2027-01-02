import type { LockerBeat, LockerScript } from '../app/halftime.ts';
import { LockerStage } from '../render/locker.ts';
import { lockerRoom, replies } from '../ui/locker.ts';
import { Pace } from './pace.ts';

const SPEED = 44;
interface Hooks { door(): void; cheer(): void; done(): void }

/** La charla del descanso: se oye al vestuario, hablas tú y se ve cómo cae. */
export class LiveTalk {
  private raf = 0;
  private queue: LockerBeat[];
  private beat: LockerBeat;
  private since = performance.now();
  private planeAt = this.since;
  private readonly begin = this.since;
  private state: 'habla' | 'elige' | 'fin' = 'habla';
  private readonly view: LockerScript;
  private readonly hooks: Hooks;
  private readonly root: HTMLElement;
  private readonly stage: LockerStage;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.repeat || (e.target as Element).closest('button')) return;
    const n = Number(e.key) - 1;
    if (this.state === 'elige' && this.view.options[n]) this.choose(n);
    else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this.tap(); }
  };

  constructor(overlay: HTMLElement, view: LockerScript, hooks: Hooks) {
    this.view = view; this.hooks = hooks;
    this.queue = [...view.intro];
    this.beat = this.queue.shift()!;
    overlay.innerHTML = lockerRoom(view.exit);
    this.root = overlay.querySelector('.locker')!;
    this.stage = new LockerStage(overlay.querySelector('canvas')!);
    this.root.onclick = (e) => {
      const hit = (e.target as Element).closest<HTMLElement>('[data-talk]');
      if (!hit) this.tap();
      else if (hit.dataset.talk === 'saltar') this.close();
      else this.choose(Number(hit.dataset.talk));
    };
    window.addEventListener('keydown', this.onKey);
    hooks.door();
    this.show(this.beat);
    const pace = new Pace();
    const frame = (now: number) => { this.raf = requestAnimationFrame(frame); if (pace.ready(now)) this.draw(); };
    frame(performance.now());
  }
  stop(): void { cancelAnimationFrame(this.raf); window.removeEventListener('keydown', this.onKey); this.root.remove(); }
  private close(): void { this.stop(); this.hooks.done(); }

  private get shown(): number { return Math.floor((performance.now() - this.since) / 1000 * SPEED); }
  private el(id: string): HTMLElement { return this.root.querySelector<HTMLElement>(`#${id}`)!; }
  /** El primer toque completa la frase; el siguiente pasa. */
  private tap(): void {
    if (this.state === 'elige') return;
    if (this.shown < this.beat.text.length) { this.since = performance.now() - this.beat.text.length / SPEED * 1000 - 1; return; }
    const b = this.queue.shift();
    if (b) this.show(b);
    else if (this.state === 'fin') this.close();
    else { this.state = 'elige'; this.el('deal-choices').innerHTML = replies(this.view.options); }
  }
  private choose(n: number): void {
    const o = this.view.options[n];
    if (this.state !== 'elige' || !o) return;
    this.view.say(n);
    this.el('deal-skip').textContent = 'Saltar';
    this.state = 'fin';
    this.queue = this.view.after(n);
    this.show(this.queue.shift()!);
  }
  private show(b: LockerBeat): void {
    this.planeAt = this.since = performance.now();
    this.beat = b;
    this.el('deal-who').textContent = b.name;
    this.el('deal-choices').innerHTML = '';
    this.el('deal-tags').textContent = b.tags ?? '';
    this.el('deal-tags').className = b.good ? 'up' : 'dn';
    this.root.dataset.who = b.who;
    if (b.shot === 'grito') this.hooks.cheer();
  }
  private draw(): void {
    const { beat: b } = this;
    const now = performance.now();
    const talking = this.shown < b.text.length;
    this.el('deal-text').textContent = b.text.slice(0, this.shown);
    this.root.classList.toggle('ready', !talking && this.state !== 'elige');
    this.root.classList.toggle('choosing', this.state === 'elige');
    this.stage.draw({ ...this.view.set, shot: b.shot, mood: b.mood, who: b.who, talking, still: this.still }, (now - this.planeAt) / 1000, (now - this.begin) / 1000);
  }
}
