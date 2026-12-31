import type { Vec2 } from '../types/index.ts';

/** Vista lateral elevada con perspectiva suave: lo cercano (y alta) se ve más grande. */
export class Camera {
  x = 0;
  y = 0;
  zoom = 24;
  width = 1280;
  height = 720;
  shake = 0;
  /** Plano cerrado sobre un punto: goles y repeticiones. `view` = metros de ancho. */
  focus: { x: number; y: number; view: number } | null = null;
  /** 0–1: acerca un poco el plano en los momentos calientes. */
  tension = 0;

  follow(target: Vec2, lead: Vec2, halfL: number, halfW: number, dt: number, street: boolean, me: Vec2 | null): void {
    if (this.focus) { this.close(this.focus, dt); return; }
    // Sigue el balón, pero tu jugador siempre queda en plano: primero se desplaza y, si no basta, se aleja.
    const base = street ? 43 : 66;
    const apart = me ? Math.max(Math.abs(me.x - target.x) + 10, (Math.abs(me.y - target.y) + 12) * 1.35) : 0;
    const view = Math.min(base * 1.25, Math.max(base * (1 - this.tension * 0.12), apart));
    const k = 1 - Math.exp(-dt * 3.2);
    this.zoom += (this.width / view - this.zoom) * (this.zoom > this.width / 20 || this.zoom < this.width / 90 ? 1 : k * 0.6);
    const spanX = this.width / this.zoom / 2;
    const reachX = spanX - 4;
    const focusX = target.x + lead.x * 0.35;
    const wantX = me ? Math.max(me.x - reachX, Math.min(me.x + reachX, focusX)) : focusX;
    const limitX = Math.max(0, halfL + 5 - spanX);
    this.x += (Math.max(-limitX, Math.min(limitX, wantX)) - this.x) * k;
    const spanY = this.height / this.zoom / 1.3;
    const limitY = Math.max(0, halfW + 3 - spanY / 2);
    const reachY = Math.max(0, spanY / 2 - 6);
    const wantY = me ? Math.max(me.y - reachY, Math.min(me.y + reachY, target.y * 0.8)) : target.y * 0.8;
    // El encuadre se inclina hacia la grada del fondo para que siempre se vea estadio.
    this.y += ((street ? -4 : -9) + Math.max(-limitY - 6, Math.min(limitY, wantY)) - this.y) * k;
    this.shake = Math.max(0, this.shake - dt * 2);
  }

  private close(f: { x: number; y: number; view: number }, dt: number): void {
    const k = 1 - Math.exp(-dt * 4);
    this.zoom += (this.width / f.view - this.zoom) * k;
    this.x += (f.x - this.x) * k;
    this.y += (f.y - 1.5 - this.y) * k;
    this.shake = Math.max(0, this.shake - dt * 2);
  }

  scaleAt(y: number): number { return this.zoom * (1 + (y - this.y) * 0.0065); }

  project(x: number, y: number, z = 0): Vec2 {
    const s = this.scaleAt(y);
    const jolt = this.shake * 5;
    return {
      x: this.width / 2 + (x - this.x) * s + Math.sin(this.shake * 60) * jolt,
      y: this.height * 0.54 + (y - this.y) * this.zoom * 0.55 * (1 + (y - this.y) * 0.0033) - z * s,
    };
  }
}
