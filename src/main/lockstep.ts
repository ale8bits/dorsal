import type { MatchInput } from '../types/index.ts';

/** Fechas de retraso entre pulsar y que ocurra: el tiempo que tiene la red para llevar la orden. */
export const DELAY = 5;
/** Cada cuántos pasos se compara que los dos ven el mismo partido. */
export const CHECK = 120;
const KEEP = 600;
export type Packet =
  | { k: 'i'; e: number; t: number; i: MatchInput }
  | { k: 'h'; e: number; t: number; h: number }
  | { k: 'need'; e: number; t: number }
  | { k: 's'; e: number; t: number; s: string };
export interface Sim { step(home: MatchInput, away: MatchInput): void; save(): string; load(text: string): void }

const still = (): MatchInput => ({ move: { x: 0, y: 0 }, sprint: false, shield: false, command: null });
/** Lo que viaja es lo que se usa también aquí: mismos decimales en los dos teléfonos. */
const trim = (i: MatchInput): MatchInput => JSON.parse(JSON.stringify(i, (_, v: unknown) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))) as MatchInput;
export function digest(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Los dos teléfonos calculan el mismo partido y solo se mandan lo que pulsan. Nadie avanza sin saber qué hizo el otro. */
export class Lockstep {
  private tick = 0;
  private readonly mine = new Map<number, MatchInput>();
  private readonly theirs = new Map<number, MatchInput>();
  private readonly marks = new Map<number, string>();
  private readonly hashes = new Map<number, number>();
  /** Veces que hubo que corregir el partido. */
  repairs = 0;
  readonly epoch: number;
  readonly host: boolean;
  private readonly sim: Sim;
  private readonly send: (p: Packet) => void;
  constructor(epoch: number, host: boolean, sim: Sim, send: (p: Packet) => void) { this.epoch = epoch; this.host = host; this.sim = sim; this.send = send; }

  get ready(): boolean { return this.tick < DELAY || this.theirs.has(this.tick); }
  advance(input: MatchInput): void {
    const own = trim(input);
    const at = this.tick + DELAY;
    this.mine.set(at, own);
    this.send({ k: 'i', e: this.epoch, t: at, i: own });
    this.run(this.tick++);
    this.mine.delete(this.tick - KEEP); this.theirs.delete(this.tick - KEEP);
    if (this.tick % CHECK) return;
    const text = this.sim.save();
    this.marks.set(this.tick, text);
    this.marks.delete(this.tick - KEEP);
    if (this.host) this.send({ k: 'h', e: this.epoch, t: this.tick, h: digest(text) });
    else this.compare(this.tick);
  }
  private run(t: number): void {
    const a = this.mine.get(t) ?? still();
    const b = this.theirs.get(t) ?? still();
    if (this.host) this.sim.step(a, b); else this.sim.step(b, a);
  }
  private compare(t: number): void {
    const mark = this.marks.get(t);
    const hash = this.hashes.get(t);
    if (mark === undefined || hash === undefined) return;
    this.hashes.delete(t);
    if (digest(mark) !== hash) this.send({ k: 'need', e: this.epoch, t });
  }
  receive(p: Packet): void {
    if (p.k === 'i') this.theirs.set(p.t, p.i);
    else if (p.k === 'h' && !this.host) { this.hashes.set(p.t, p.h); this.compare(p.t); }
    else if (p.k === 'need' && this.host) { const s = this.marks.get(p.t); if (s !== undefined) this.send({ k: 's', e: this.epoch, t: p.t, s }); }
    else if (p.k === 's' && !this.host && p.t <= this.tick && p.t > this.tick - KEEP) {
      // Se vuelve a ese momento con la versión buena y se repite lo pulsado desde entonces.
      this.sim.load(p.s);
      for (let t = p.t; t < this.tick; t++) this.run(t);
      for (const t of this.marks.keys()) if (t > p.t) this.marks.delete(t);
      this.repairs++;
    }
  }
}
