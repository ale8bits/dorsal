import type { Vec2 } from '../types/index.ts';

/** Cuánto se aplasta el campo visto de lado, dónde queda el centro en la pantalla y lo más que se abre el plano, en metros. */
const [FLAT, HORIZON, WIDEST] = [0.55, 0.54, 180];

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

  /** Parte de la pantalla donde tu jugador se ve limpio, en fracciones: fuera quedan el marcador y, en el celular, los pulgares. */
  safe = { left: 0.1, right: 0.9, top: 0.2, bottom: 0.84 };

  /** `thumbs`: palanca a la izquierda y botones a la derecha, en píxeles de la página. */
  frame(width: number, thumbs: boolean): void {
    this.safe = thumbs ? { left: Math.min(0.3, 165 / width), right: Math.max(0.64, 1 - 215 / width), top: 0.2, bottom: 0.78 } : { left: 0.1, right: 0.9, top: 0.2, bottom: 0.84 };
  }

  follow(target: Vec2, lead: Vec2, halfL: number, halfW: number, dt: number, street: boolean, me: Vec2 | null): void {
    if (this.focus) { this.close(this.focus, dt); return; }
    const { left, right, top, bottom } = this.safe;
    const base = (street ? 43 : 66) * (1 - this.tension * 0.12);
    // Tu jugador manda. Si el balón queda lejos, el plano se abre hasta que caben los dos.
    const near = me ? 1 + Math.max(0, me.y - this.y, target.y - this.y) * 0.0065 : 1; // lo de abajo se ve más grande
    const apart = me ? Math.max((Math.abs(me.x - target.x) + 4) * near / Math.min(right - 0.05, 0.95 - left), (Math.abs(me.y - target.y) + 3) * FLAT * this.width / ((0.94 - top) * this.height)) : 0;
    const view = Math.min(WIDEST, Math.max(base, apart));
    const ease = (speed: number) => 1 - Math.exp(-dt * speed);
    const k = ease(3.2);
    const wide = this.width / view;
    // Abrir, deprisa; cerrar, con calma, para que no respire con cada pase.
    const ready = this.zoom > this.width / 20 || this.zoom < this.width / (WIDEST + 15);
    this.zoom += (wide - this.zoom) * (ready ? 1 : ease(wide < this.zoom ? 4.5 : 1.1));
    const spanX = this.width / wide / 2;
    const limitX = Math.max(0, halfL + 5 - spanX);
    const wantX = Math.max(-limitX, Math.min(limitX, target.x + lead.x * 0.35));
    const spanY = this.height / wide / 1.3;
    const limitY = Math.max(0, halfW + 3 - spanY / 2);
    // El encuadre se inclina hacia la grada del fondo para que siempre se vea estadio.
    const wantY = (street ? -4 : -9) + Math.max(-limitY - 6, Math.min(limitY, target.y * 0.8));
    const aim = this.hold(this.hold({ x: wantX, y: wantY }, target, wide, { left: 0.05, right: 0.95, top: 0.12, bottom: 0.94 }), me, wide, this.safe);
    this.x += (aim.x - this.x) * k;
    this.y += (aim.y - this.y) * k;
    // Y aunque corra más que la cámara, no se sale.
    const held = this.hold(this, me, this.zoom, { left: left - 0.04, right: right + 0.04, top: top - 0.05, bottom: bottom + 0.05 });
    this.x += (held.x - this.x) * ease(11);
    this.y += (held.y - this.y) * ease(11);
    this.shake = Math.max(0, this.shake - dt * 2);
  }
  /** Mueve el centro lo justo para que un punto caiga dentro de ese marco. */
  private hold(at: Vec2, p: Vec2 | null, zoom: number, box: { left: number; right: number; top: number; bottom: number }): Vec2 {
    if (!p) return { x: at.x, y: at.y };
    const across = this.width / (zoom * (1 + (p.y - at.y) * 0.0065));
    const deep = this.height / (zoom * FLAT * (1 + (p.y - at.y) * 0.0033));
    return {
      x: Math.max(p.x - (box.right - 0.5) * across, Math.min(p.x + (0.5 - box.left) * across, at.x)),
      y: Math.max(p.y - (box.bottom - HORIZON) * deep, Math.min(p.y + (HORIZON - box.top) * deep, at.y)),
    };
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
      y: this.height * HORIZON + (y - this.y) * this.zoom * FLAT * (1 + (y - this.y) * 0.0033) - z * s,
    };
  }
}
