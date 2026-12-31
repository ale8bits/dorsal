import type { Actor, Gesture, KitColors, MatchPlayer } from '../types/index.ts';
import { Backdrop, seat } from './backdrop.ts';

export type P3 = readonly [x: number, y: number, z: number];
export interface Camera { x: number; y: number; z: number; /** Giro a la derecha, en radianes. */ yaw: number; /** Altura del horizonte en pantalla, 0–1. */ rise: number; /** Distancia focal en altos de pantalla. */ zoom: number }
/** Un «píxel» del muñeco, en metros. */
const PIXEL = 0.076;
const NEAR = 0.35;
const CLOTHES = { traje: '#232b3d', chandal: '#2f3a52', calle: '#6b5a44', bata: '#e9eef2', corto: '#ffffff' } as const;

const shades = new Map<string, string>();
/** Aclara (k > 0) u oscurece (k < 0) un color. */
export function tint(color: string, k: number): string {
  const key = color + k;
  let made = shades.get(key);
  if (made) return made;
  if (shades.size > 500) shades.clear();
  const hex = /^#[0-9a-f]{6}$/i.test(color) ? color : '#888888';
  const part = (i: number) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); };
  made = `rgb(${part(1)},${part(3)},${part(5)})`;
  shades.set(key, made);
  return made;
}

/** Espacio con perspectiva: paredes y cajas en 3D, y los muñecos como láminas que siempre miran a cámara. En metros. */
const BARE = new Set(['yo', 'madre', 'peque']);
export class Space extends Backdrop {
  readonly cam: Camera = { x: 0, y: 1.5, z: 0, yaw: 0, rise: 0.33, zoom: 0.95 };
  private queue: { depth: number; draw: () => void }[] = [];
  get c(): CanvasRenderingContext2D { return this.ctx; }
  get width(): number { return this.w; }
  get height(): number { return this.h; }

  private view([x, y, z]: P3): [number, number, number] {
    const { cam } = this;
    const [dx, dz] = [x - cam.x, z - cam.z];
    const [cos, sin] = [Math.cos(cam.yaw), Math.sin(cam.yaw)];
    return [dx * cos - dz * sin, y - cam.y, dz * cos + dx * sin];
  }
  private flat([x, y, d]: readonly [number, number, number]): [number, number] {
    const f = this.h * this.cam.zoom / d;
    return [this.w / 2 + x * f, this.h * this.cam.rise - y * f];
  }
  /** Punto en pantalla y píxeles por metro; `null` si queda detrás de la cámara. */
  at(p: P3): { x: number; y: number; k: number } | null {
    const v = this.view(p);
    if (v[2] < NEAR) return null;
    const [x, y] = this.flat(v);
    return { x, y, k: this.h * this.cam.zoom / v[2] };
  }
  /** Cara plana. Lo que pasa por detrás de la cámara se recorta. */
  face(points: readonly P3[], color: string): void {
    const seen = points.map((p) => this.view(p));
    const kept: [number, number, number][] = [];
    seen.forEach((a, i) => {
      const b = seen[(i + 1) % seen.length]!;
      if (a[2] >= NEAR) kept.push(a);
      if ((a[2] >= NEAR) !== (b[2] >= NEAR)) { const k = (NEAR - a[2]) / (b[2] - a[2]); kept.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR]); }
    });
    if (kept.length < 3) return;
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    kept.forEach((v, i) => { const [x, y] = this.flat(v); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.fill();
  }
  floor(x0: number, x1: number, z0: number, z1: number, color: string, y = 0): void { this.face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], color); }
  /** Pared de frente (a una distancia fija). */
  wall(x0: number, x1: number, y0: number, y1: number, z: number, color: string): void { this.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], color); }
  /** Pared de lado. */
  side(x: number, y0: number, y1: number, z0: number, z1: number, color: string): void { this.face([[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], color); }

  /** Lo que tiene volumen se pinta de lejos a cerca, al final. */
  later(z: number, draw: () => void, x = 0): void { this.queue.push({ depth: this.view([x, 0, z])[2], draw }); }
  flush(): void {
    this.queue.sort((a, b) => b.depth - a.depth);
    for (const q of this.queue) q.draw();
    this.queue = [];
  }
  /** Caja apoyada en `y`, con sus caras a la vista. `z` es la cara de delante. */
  box(x: number, z: number, w: number, d: number, tall: number, color: string, y = 0): void {
    this.later(z + d / 2, () => this.solid(x, z, w, d, tall, color, y), x);
  }
  solid(x: number, z: number, w: number, d: number, tall: number, color: string, y = 0): void {
    const [x0, x1, y1, z1] = [x - w / 2, x + w / 2, y + tall, z + d];
    if (this.cam.x < x0) this.side(x0, y, y1, z, z1, tint(color, -0.32));
    if (this.cam.x > x1) this.side(x1, y, y1, z, z1, tint(color, -0.32));
    if (this.cam.y > y1) this.floor(x0, x1, z, z1, tint(color, 0.16), y1);
    this.wall(x0, x1, y, y1, z, color);
  }
  /** Dibuja sobre una pared, en metros y con el centro en `p`. `turn`: la pared es de lado. */
  onWall(p: P3, draw: (c: CanvasRenderingContext2D) => void, turn = false): void {
    const [a, b] = [this.at(p), this.at(turn ? [p[0], p[1], p[2] + (p[0] > 0 ? -0.1 : 0.1)] : [p[0] + 0.1, p[1], p[2]])];
    if (!a || !b) return;
    const { ctx } = this;
    ctx.save();
    ctx.transform((b.x - a.x) * 10, (b.y - a.y) * 10, 0, a.k, a.x, a.y);
    draw(ctx);
    ctx.restore();
  }
  sign(label: string, p: P3, size: number, color: string, most = Infinity, turn = false): void {
    // La letra se mide en centímetros: por debajo de un píxel, el navegador no la dibuja bien.
    this.onWall(p, (c) => { c.scale(0.01, 0.01); this.text(label, 0, 0, size * 100, color, most * 100); }, turn);
  }
  /** El escudo del club, plano sobre la pared. Mide `size` de alto. */
  shield(p: P3, size: number, kit: KitColors, name: string, turn = false): void {
    this.onWall(p, (c) => {
      const s = size / 58;
      const shape = (g: number) => { c.beginPath(); c.moveTo(-22 * s * g, -25 * s * g); c.lineTo(22 * s * g, -25 * s * g); c.lineTo(22 * s * g, 2 * s); c.bezierCurveTo(22 * s * g, 15 * s * g, 11 * s * g, 23 * s * g, 0, 27 * s * g); c.bezierCurveTo(-11 * s * g, 23 * s * g, -22 * s * g, 15 * s * g, -22 * s * g, 2 * s); c.closePath(); };
      shape(1.09); c.fillStyle = '#14161b'; c.fill();
      c.save(); shape(1); c.clip();
      const r = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(x * s, y * s, w * s, h * s); };
      r(-25, -29, 50, 58, kit.primary);
      if (kit.pattern === 'rayas') for (const x of [-17, -3, 11]) r(x, -29, 7, 58, kit.secondary);
      else if (kit.pattern === 'franja') r(-7, -29, 14, 58, kit.secondary);
      else if (kit.pattern === 'mitades') r(0, -29, 25, 58, kit.secondary);
      else r(-25, -29, 50, 13, kit.secondary);
      r(-25, -8, 50, 17, '#11201cdd');
      c.restore();
      c.scale(0.01, 0.01);
      this.text(name, 0, 0.5 * s * 100, 1300 * s, '#ffffff', 3900 * s);
    }, turn);
  }
  /** Camiseta colgada. */
  shirt(p: P3, size: number, kit: KitColors, number: string, turn = false): void {
    this.onWall(p, (c) => {
      const r = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(x * size, y * size, w * size, h * size); };
      r(-0.5, -0.5, 1, 0.3, tint(kit.primary, -0.15)); r(-0.32, -0.5, 0.64, 1, kit.primary);
      if (kit.pattern === 'rayas') for (const x of [-0.2, 0.06]) r(x, -0.5, 0.13, 1, kit.secondary);
      else if (kit.pattern === 'franja') r(-0.1, -0.5, 0.2, 1, kit.secondary);
      else if (kit.pattern === 'mitades') r(0, -0.5, 0.32, 1, kit.secondary);
      r(-0.14, -0.5, 0.28, 0.08, kit.secondary);
      c.scale(0.01, 0.01);
      this.text(number, 0, 6 * size, 46 * size, kit.text);
    }, turn);
  }
  glow(p: P3, radius: number, color: string): void {
    const a = this.at(p);
    if (!a) return;
    const r = radius * a.k;
    const g = this.ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, r);
    g.addColorStop(0, color); g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    this.ctx.fillStyle = g; this.ctx.fillRect(a.x - r, a.y - r, r * 2, r * 2);
  }
  sky(top: string, low: string, to = this.cam.rise): void {
    const { ctx, w, h } = this;
    const g = ctx.createLinearGradient(0, 0, 0, h * to); g.addColorStop(0, top); g.addColorStop(1, low);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }

  /** Un muñeco de pie en el suelo. */
  human(a: Actor, x: number, z: number, kit: KitColors, time: number, o: { pose?: Gesture; left?: boolean; back?: boolean; walk?: number; y?: number; extra?: Partial<MatchPlayer>; big?: number } = {}): void {
    this.later(z, () => {
      const p = this.at([x, o.y ?? 0, z]);
      if (!p) return;
      const u = p.k * PIXEL * (o.big ?? 1);
      if (u < 0.35) return;
      // Sin barba: tú, que sales como te creaste, y ellas.
      const me = BARE.has(a.id);
      const more: Partial<MatchPlayer> = { ...(me ? { shaved: true as const } : {}), ...(o.pose ? { gesture: o.pose } : {}), ...(o.back ? { facing: -Math.PI / 2 } : {}), ...o.extra };
      if (a.wear === 'corto') this.player({ look: a.look, jersey: a.jersey ?? 9, keeper: a.keeper === true, me: false }, a.keeper ? { primary: '#b7f03c', secondary: '#15181c', pattern: 'liso', text: '#15181c' } : kit, p.x, p.y, u, time, more, o.walk ?? 0, o.left);
      else this.person({ look: a.look, suit: a.color ?? (a.wear === 'chandal' ? kit.primary : CLOTHES[a.wear]), me: false }, p.x, p.y, u, time, more, o.walk ?? 0, o.left, a.wear === 'traje' && !o.back);
    }, x);
  }
  /** Gente cualquiera, siempre la misma para cada número. */
  extra(i: number, x: number, z: number, kit: KitColors, time: number, o: Parameters<Space['human']>[5] & { color?: string } = {}): void {
    const colors = [kit.primary, '#39414f', '#7a4b35', kit.secondary, '#2f5d62', '#8a6d3b'];
    this.human({ id: `x${i}`, look: { skin: Math.floor(seat(i) * 6), hair: Math.floor(seat(i + 40) * 7), hairColor: Math.floor(seat(i + 80) * 5) }, wear: 'calle', color: o.color ?? colors[i % colors.length]! }, x, z, kit, time + seat(i) * 9, o);
  }
}
