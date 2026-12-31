import type { Scene } from '../app/stage.ts';
import { SceneStage } from '../render/stage.ts';
import type { SceneBeat } from '../types/index.ts';
import { answers, balls, ballsIn, board, paper, results, tags, who } from '../ui/scene.ts';
import { Pace } from './pace.ts';

const SPEED = 46;
/** Lo que dura un partido contado por la radio, en segundos. */
const MATCH = 5.5;
interface Hooks { sound(id: NonNullable<SceneBeat['sound']>, mine: boolean): void; done(): void; run(cmd: string): void }
const at = (id: string): HTMLElement => document.getElementById(id)!;

/** Reproduce una escena: escribe cada frase, espera el toque y sigue por donde contestes. */
export class LiveScene {
  private raf = 0;
  private at = 0;
  private since = performance.now();
  private readonly begin = performance.now();
  private setAt = this.begin;
  private planeAt = this.begin;
  private readonly beats: SceneBeat[];
  private readonly scene: Scene;
  private readonly hooks: Hooks;
  private readonly stage: SceneStage;
  private readonly root: HTMLElement;
  private extra = '';
  private counted = 0;
  private readonly onKey = (e: KeyboardEvent) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !(e.target as Element).closest('button')) { e.preventDefault(); this.tap(); } };

  constructor(scene: Scene, hooks: Hooks) {
    this.scene = scene; this.hooks = hooks; this.beats = [...scene.beats];
    this.root = document.querySelector<HTMLElement>('.cine')!;
    this.stage = new SceneStage(at('cine-stage') as HTMLCanvasElement);
    this.root.onclick = (e) => {
      const el = e.target as Element;
      const tune = el.closest<HTMLElement>('[data-tune]');
      if (tune) { this.tune(tune.dataset.tune!); return; }
      const say = el.closest<HTMLElement>('[data-say]');
      if (say) this.answer(say.dataset.say!);
      else if (el.closest('#cine-skip')) this.skip();
      else if (!el.closest('button')) this.tap();
    };
    window.addEventListener('keydown', this.onKey);
    this.show(0);
    // En el celular basta con 30 dibujos por segundo: la mitad de trabajo para la batería.
    const fps = matchMedia('(pointer: coarse)').matches ? 30 : 60;
    const pace = new Pace();
    const frame = (now: number) => { this.raf = requestAnimationFrame(frame); if (pace.ready(now, fps)) this.draw(); };
    frame(performance.now());
  }
  stop(): void { cancelAnimationFrame(this.raf); window.removeEventListener('keydown', this.onKey); }

  private get beat(): SceneBeat { return this.beats[this.at]!; }
  private get seconds(): number { return (performance.now() - this.since) / 1000; }
  /** Lo que tarda el plano en estar contado del todo. */
  private get length(): number { const b = this.beat; return Math.max(b.text.length / SPEED, b.ticker ? MATCH : 0, b.results ? b.results.length * 0.45 : 0, b.draw ? ballsIn(b.draw) * 0.28 + 0.4 : 0); }
  private get talking(): boolean { return this.seconds < this.length; }
  private tap(): void {
    if (this.talking) { this.since = performance.now() - this.length * 1000 - 1; return; }
    if (this.beat.replies?.length) return;
    if (this.at + 1 >= this.beats.length) this.hooks.done(); else this.show(this.at + 1);
  }
  /** Saltar lleva a la siguiente pregunta si hay que contestarla; si no, al final. */
  private skip(): void {
    const next = this.scene.must || this.beats.at(-1)?.replies ? this.beats.findIndex((b, i) => i > this.at && b.replies?.length) : -1;
    if (next >= 0) this.show(next);
    else if (!(this.scene.must && this.beat.replies?.length)) this.hooks.done();
  }
  private answer(id: string): void {
    const r = this.scene.reply?.(id);
    if (!r) { this.hooks.done(); return; }
    if (!Array.isArray(r)) { this.hooks.run(r.run); return; }
    this.beats.splice(this.at + 1, 0, ...r);
    if (this.at + 1 >= this.beats.length) this.hooks.done(); else this.show(this.at + 1);
  }
  /** El papel cambia en la mesa: se redibuja sin empezar la frase otra vez. */
  private tune(id: string): void {
    const next = this.scene.tune?.(id);
    if (!next?.deal) return;
    this.beats[this.at] = { ...this.beat, deal: next.deal };
    this.paper();
  }
  private paper(): void {
    const d = this.beat.deal;
    const box = at('cine-extra');
    const y = box.firstElementChild?.scrollTop ?? 0;
    this.put(d ? paper(d) : '');
    if (box.firstElementChild) box.firstElementChild.scrollTop = y;
  }
  private show(i: number): void {
    const was = this.beat;
    this.at = i;
    const b = this.beat;
    this.since = this.planeAt = performance.now();
    if (was.set !== b.set || i === 0 || b.cast.some((r) => r.enter)) this.setAt = this.since;
    this.counted = 0;
    this.extra = '';
    at('cine-extra').innerHTML = '';
    at('cine-title').textContent = b.title ?? '';
    at('cine-who').innerHTML = who(b);
    at('cine-tags').innerHTML = tags(b);
    at('cine-replies').innerHTML = answers(b);
    this.root.classList.toggle('told', !b.who);
    this.root.classList.toggle('scored', Boolean(b.ticker ?? b.results ?? b.draw));
    this.root.classList.toggle('dealing', b.deal !== undefined);
    if (b.deal) this.paper();
    at('cine-skip').hidden = Boolean(this.scene.must && b.replies?.length);
    if (b.sound) this.hooks.sound(b.sound, true);
  }
  private draw(): void {
    const b = this.beat;
    const { talking } = this;
    const t = this.seconds;
    const now = performance.now();
    const text = b.text.slice(0, Math.floor(t * SPEED));
    const box = at('cine-text');
    if (box.textContent !== text) box.textContent = text;
    this.root.classList.toggle('ready', !talking);
    if (b.ticker) this.radio(b.ticker, t);
    if (b.draw) this.put(balls(b.draw, talking ? Math.floor(t / 0.28) : 99));
    if (b.results) this.put(results(b.results, talking ? Math.floor(t / 0.45) + 1 : b.results.length));
    this.stage.draw({ ...b, talking: t * SPEED < b.text.length }, (now - this.planeAt) / 1000, (now - this.begin) / 1000, (now - this.setAt) / 1000);
  }
  private put(html: string): void { if (html !== this.extra) { this.extra = html; at('cine-extra').innerHTML = html; } }
  private radio(k: NonNullable<SceneBeat['ticker']>, t: number): void {
    const minute = Math.min(k.end, Math.floor(k.end * t / (MATCH - 0.4)));
    const goals = k.goals.filter((g) => g.minute <= minute);
    if (goals.length > this.counted) { const last = goals.at(-1)!; if (this.talking || this.counted === 0) this.hooks.sound(last.mine ? 'ovacion' : 'pitos', last.mine); this.counted = goals.length; }
    this.put(board(k, minute));
  }
}
