import { hallView } from '../app/hall.ts';
import { HallStage } from '../render/hall.ts';
import type { CareerState, Hall, Piece } from '../types/index.ts';
import { hallShell, showPlate } from '../ui/hall.ts';
import { Pace } from './pace.ts';
import { goWide, isTouch } from './touch.ts';

const SPEED = 5.2;
/** Alcance en metros para leer el cartel de una pieza. */
const NEAR = 1.7;

/** Paseo por tu museo. Parado y sin nada que brille no se vuelve a pintar: así no gasta. */
export class LiveHall {
  private raf = 0;
  private last = 0;
  private at = 2.5;
  private goal: number | null = null;
  private left = false;
  private near: Piece | null = null;
  private dirty = true;
  private drag: number | null = null;
  private readonly keys = new Set<string>();
  private readonly pace = new Pace();
  private readonly hall: Hall;
  private readonly leave: () => void;
  private stage!: HallStage;
  private root!: HTMLElement;
  private canvas!: HTMLCanvasElement;
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.type === 'keydown' && e.code === 'Escape') { this.leave(); return; }
    const side = e.code === 'ArrowLeft' || e.code === 'KeyA' ? 'i' : e.code === 'ArrowRight' || e.code === 'KeyD' ? 'd' : null;
    if (!side) return;
    e.preventDefault();
    this.goal = null;
    if (e.type === 'keydown') this.keys.add(side); else this.keys.delete(side);
  };
  private readonly onResize = () => { this.dirty = true; };

  constructor(st: CareerState, leave: () => void) { this.hall = hallView(st); this.leave = leave; }

  mount(root: HTMLElement): void {
    root.innerHTML = hallShell(isTouch());
    this.root = root.querySelector('.hall')!;
    this.canvas = root.querySelector('canvas')!;
    this.stage = new HallStage(this.canvas);
    void goWide();
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKey);
    window.addEventListener('resize', this.onResize);
    const walk = (e: PointerEvent) => { const x = e.clientX / this.canvas.clientWidth - 0.5; this.goal = null; this.drag = Math.abs(x) < 0.06 ? 0 : Math.sign(x); };
    this.canvas.onpointerdown = (e) => { this.canvas.setPointerCapture(e.pointerId); walk(e); };
    this.canvas.onpointermove = (e) => { if (this.canvas.hasPointerCapture(e.pointerId)) walk(e); };
    this.canvas.onpointerup = this.canvas.onpointercancel = () => { this.drag = null; };
    this.root.onclick = (e) => {
      const act = (e.target as Element).closest<HTMLElement>('[data-hall]')?.dataset.hall;
      if (act === 'salir') this.leave(); else if (act) this.next(act === 'despues' ? 1 : -1);
    };
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  unmount(): void {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKey);
    window.removeEventListener('resize', this.onResize);
  }
  /** A la pieza siguiente o a la anterior. */
  private next(by: 1 | -1): void {
    const from = this.goal ?? this.at;
    const list = by > 0 ? this.hall.pieces : [...this.hall.pieces].reverse();
    this.goal = list.find((p) => (p.x - from) * by > 0.4)?.x ?? this.goal;
  }
  private frame(now: number): void {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    if (!this.pace.ready(now, 60)) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    let way = this.drag ?? Number(this.keys.has('d')) - Number(this.keys.has('i'));
    if (!way && this.goal !== null) { if (Math.abs(this.goal - this.at) < 0.1) { this.at = this.goal; this.goal = null; } else way = Math.sign(this.goal - this.at); }
    const before = this.at;
    this.at = Math.max(1, Math.min(this.hall.length - 1.2, this.at + way * SPEED * dt));
    if (way) this.left = way < 0;
    const near = this.hall.pieces.filter((p) => Math.abs(p.x - this.at) < NEAR).sort((a, b) => Math.abs(a.x - this.at) - Math.abs(b.x - this.at))[0] ?? null;
    if (near !== this.near) { this.near = near; showPlate(this.hall.rooms.findLast((r) => r.from <= this.at)?.name ?? '', near?.title ?? '', near?.text ?? ''); this.root.classList.toggle('near', near !== null); this.dirty = true; }
    const moving = this.at !== before;
    // Quieto delante de una pieza basta con 20 dibujos por segundo; lejos de todas, con ninguno.
    if (!moving && !this.dirty && (!near || now - this.painted < 50)) return;
    this.painted = now;
    this.dirty = moving;
    this.stage.draw(this.hall, this.at, moving ? SPEED : 0, this.left, near, now / 1000);
  }
  private painted = 0;
}
