import { Pace } from './pace.ts';
import { choices, contract } from '../ui/deal.ts';
import type { DealView } from '../app/bargain.ts';
import type { OfficeFrame, OfficeShot } from '../render/office.ts';
import type { AskId } from '../types/index.ts';

const SPEED = 44;
/** Segundos para responder a una contraoferta. */
const LIMIT = 20;
export type DealBeat = DealView['intro'][number];
interface Hooks {
  view(): DealView | null;
  /** Lo que se dice en la sala desde la línea `from`. */
  talk(from: number): DealBeat[];
  demand(ask: AskId): string; counter(yes: boolean, late: boolean): string; sign(): string; leave(): void;
  heart(k: number): void; door(): void; ring(): void; slam(): void;
  done(): void;
}

/** La negociación en vivo: entras, hablan, eliges y la sala aprieta. */
export class LiveDeal {
  private raf = 0;
  private queue: DealBeat[];
  private beat: DealBeat;
  private since = performance.now();
  private planeAt = this.since;
  private readonly begin = this.since;
  private view: DealView;
  private read: number;
  private group = '';
  private open = innerHeight > 520;
  private state: 'habla' | 'elige' | 'fin' = 'habla';
  private left = 0;
  private last = this.since;
  private pulse = 0;
  private readonly hooks: Hooks;
  private readonly paint: (f: OfficeFrame, t: number, time: number) => void;
  private readonly root = document.querySelector<HTMLElement>('.dealroom')!;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly onKey = (e: KeyboardEvent) => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !(e.target as Element).closest('button')) { e.preventDefault(); this.tap(); } };

  constructor(arriving: boolean, paint: (f: OfficeFrame, t: number, time: number) => void, hooks: Hooks) {
    this.hooks = hooks; this.paint = paint;
    this.view = hooks.view()!;
    this.read = this.view.count;
    const all = hooks.talk(arriving ? 0 : Math.max(0, this.read - 1));
    this.queue = arriving ? [...this.view.intro, ...all] : all;
    this.beat = this.queue.shift()!;
    this.root.onclick = (e) => this.click(e.target as Element);
    window.addEventListener('keydown', this.onKey);
    this.show(this.beat, true);
    const pace = new Pace();
    const frame = (now: number) => { this.raf = requestAnimationFrame(frame); if (pace.ready(now)) this.draw(); };
    frame(performance.now());
  }
  stop(): void { cancelAnimationFrame(this.raf); window.removeEventListener('keydown', this.onKey); }

  private get shown(): number { return Math.floor((performance.now() - this.since) / 1000 * SPEED); }
  private el(id: string): HTMLElement { return document.getElementById(id)!; }
  private click(el: Element): void {
    const hit = el.closest<HTMLElement>('[data-deal]');
    if (!hit) { if (!el.closest('button')) this.tap(); return; }
    const [what, arg = ''] = hit.dataset.deal!.split('|');
    if (what === 'papel') { this.open = !this.open; this.sheet(); return; }
    if (what === 'saltar') { const cut = this.queue.findIndex((b) => !b.intro); this.queue = cut < 0 ? [] : this.queue.slice(cut); this.next(); return; }
    if (this.state !== 'elige') return;
    if (what === 'grupo') { this.group = arg; this.options(); return; }
    if (what === 'pedir') this.act(this.hooks.demand(arg as AskId));
    else if (what === 'contra') this.act(this.hooks.counter(arg === 'si', false));
    else if (what === 'firmar') { const error = this.hooks.sign(); if (error) this.act(error); else this.finish(this.view.ending.firma); }
    else if (what === 'irse') { this.hooks.leave(); this.finish(this.view.ending.irse); }
  }
  /** Tras cada jugada: lo que contestan, y qué sala queda. */
  private act(error: string): void {
    this.group = '';
    if (error) { this.queue = [{ shot: 'agente', who: 'agente', name: 'Tu agente', text: error, mood: 'duda' }]; this.next(); return; }
    const before = this.view;
    const now = this.hooks.view();
    if (!now) { this.finish(before.ending[before.own ? 'salida' : 'rota']); return; }
    this.queue = this.hooks.talk(this.read);
    this.view = now;
    this.read = now.count;
    this.sheet();
    this.next();
  }
  private finish(beats: DealBeat[]): void { this.queue = [...beats]; this.state = 'fin'; this.next(); }
  /** El primer toque completa la frase; el siguiente pasa. */
  private tap(): void {
    if (this.state === 'elige') return;
    if (this.shown < this.beat.text.length) { this.since = performance.now() - this.beat.text.length / SPEED * 1000 - 1; return; }
    this.next();
  }
  private next(): void {
    const b = this.queue.shift();
    if (b) { this.show(b); return; }
    if (this.state === 'fin') { this.stop(); this.hooks.done(); return; }
    this.state = 'elige';
    this.left = this.view.counter ? LIMIT : 0;
    this.options();
  }
  private show(b: DealBeat, first = false): void {
    if (first || b.shot !== this.beat.shot) this.planeAt = performance.now();
    this.beat = b;
    this.since = performance.now();
    if (this.state !== 'fin') this.state = 'habla';
    this.el('deal-who').textContent = b.name;
    this.el('deal-choices').innerHTML = '';
    this.root.dataset.who = b.who;
    this.root.classList.toggle('intro', b.intro === true);
    this.el('deal-skip').hidden = !b.intro;
    if (b.shot === 'entrada') this.hooks.door();
    if (b.phone) this.hooks.ring();
    if (b.shot === 'portazo') this.hooks.slam();
    if (first) this.sheet();
  }
  private options(): void { this.el('deal-choices').innerHTML = choices(this.view, this.group); }
  private sheet(): void { this.el('deal-paper').innerHTML = contract(this.view, this.open); }

  private draw(): void {
    const now = performance.now();
    const gap = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const { beat: b, view: v } = this;
    const talking = this.shown < b.text.length;
    this.el('deal-text').textContent = b.text.slice(0, this.shown);
    this.root.classList.toggle('ready', !talking && this.state !== 'elige');
    this.root.classList.toggle('choosing', this.state === 'elige');
    this.root.classList.toggle('countered', this.state === 'elige' && v.counter !== null);
    // El reloj de la contraoferta: callarse también es decir que no.
    if (this.state === 'elige' && this.left > 0) {
      this.left -= gap;
      const bar = document.getElementById('deal-time');
      if (bar) { bar.style.width = `${Math.max(0, this.left / LIMIT * 100)}%`; bar.classList.toggle('hot', this.left < 6); }
      if (this.left <= 0) { this.act(this.hooks.counter(false, true)); return; }
    }
    const tension = Math.min(1, v.tension + (this.state === 'elige' && v.counter ? (1 - this.left / LIMIT) * 0.4 : 0));
    this.pulse -= gap;
    if (!b.intro && this.state !== 'fin' && tension > 0.25 && this.pulse <= 0) { this.hooks.heart(tension); this.pulse = 1.25 - tension * 0.65; }
    const shot: OfficeShot = this.state === 'elige' && !v.alone ? 'mesa' : b.shot;
    this.paint({ ...v.set, shot, who: b.who, mood: b.mood, talking, tension: this.state === 'fin' || b.intro ? 0 : tension, still: this.still, phone: b.phone === true }, (now - this.planeAt) / 1000, (now - this.begin) / 1000);
  }
}
