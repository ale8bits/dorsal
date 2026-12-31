import type { Hall, KitColors, Piece } from '../types/index.ts';
import { Backdrop, GOLD, INK, seat } from './backdrop.ts';
import { drawTrophy, PALE, SILVER, STEEL } from './trophy.ts';

const [WALL, WALL_LOW, FLOOR, FLOOR_LINE, WOOD] = ['#26303f', '#1b2330', '#5b3d29', '#4a3020', '#7a5236'];
/** El museo: un pasillo que se recorre de lado. Cada pieza se pinta una vez y después solo se copia. */
export class HallStage extends Backdrop {
  private readonly made = new Map<Piece, HTMLCanvasElement>();
  private scale = 0;

  /** `at`: metros recorridos; `near`: la pieza que tienes delante. */
  draw(f: Hall, at: number, speed: number, left: boolean, near: Piece | null, time: number): void {
    this.fit();
    const { ctx, w, h } = this;
    // Metros a píxeles: en pantallas bajas caben tres piezas y en las altas, cinco.
    const k = Math.min(h / 7.6, w / 9);
    if (k !== this.scale) { this.scale = k; this.made.clear(); }
    const view = w / k;
    const cam = Math.max(0, Math.min(f.length - view, at - view / 2));
    const X = (m: number) => (m - cam) * k;
    const ground = h * 0.74;
    this.block(0, 0, w, ground, WALL);
    this.block(0, ground * 0.82, w, ground * 0.18, WALL_LOW);
    this.block(0, ground * 0.82, w, 3, f.tone);
    this.block(0, ground, w, h - ground, FLOOR);
    for (let i = Math.floor(cam / 1.6); i * 1.6 < cam + view; i++) this.block(X(i * 1.6), ground, 2, h - ground, FLOOR_LINE);
    this.block(0, ground, w, 4, INK);
    // Alfombra con los colores de tu club.
    this.block(X(1.2), ground + (h - ground) * 0.3, (f.length - 2.4) * k, (h - ground) * 0.5, '#6d1f2a');
    this.block(X(1.2), ground + (h - ground) * 0.33, (f.length - 2.4) * k, 3, GOLD);
    this.block(X(1.2), ground + (h - ground) * 0.75, (f.length - 2.4) * k, 3, GOLD);
    for (const p of f.pieces) {
      const x = X(p.x);
      if (x < -k * 3 || x > w + k * 3) continue;
      const lit = p === near;
      ctx.globalAlpha = lit ? 0.3 : 0.13;
      ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.moveTo(x - k * 0.25, k * 0.95); ctx.lineTo(x + k * 0.25, k * 0.95); ctx.lineTo(x + k * 1.6, ground); ctx.lineTo(x - k * 1.6, ground); ctx.fill();
      ctx.globalAlpha = 1;
      this.block(x - k * 0.3, k * 0.86, k * 0.6, k * 0.13, INK);
      const image = this.piece(p, k);
      ctx.drawImage(image, x - image.width / 4, ground + k * 0.1 - image.height / 2, image.width / 2, image.height / 2);
      if (lit) this.shine(p, x, ground, k, time);
    }
    this.block(X(0) - k * 3, 0, k * 3.3, h, '#0d1118'); this.block(X(f.length) - k * 0.3, 0, k * 4, h, '#0d1118');
    const u = k * 1.95 / 27 * 1.25;
    this.player({ ...f.me, me: true }, f.me.kit, X(at), ground + (h - ground) * 0.56, u, time, {}, speed, left);
  }

  /** Destello corto sobre la pieza que miras. */
  private shine(p: Piece, x: number, ground: number, k: number, time: number): void {
    if (p.kind === 'vacio') return;
    const t = (time * 0.6) % 1;
    if (t > 0.4) return;
    const [gx, gy, s] = [x + (t * 3 - 0.6) * k, ground - (2.9 - t) * k, k * 0.32 * (1 - t)];
    this.block(gx - s * 0.12, gy - s, s * 0.24, s * 2, '#ffffffcc'); this.block(gx - s, gy - s * 0.12, s * 2, s * 0.24, '#ffffffcc');
  }
  /** Pinta la pieza al doble de tamaño, para que no se vea borrosa. */
  private piece(p: Piece, k: number): HTMLCanvasElement {
    const old = this.made.get(p);
    if (old) return old;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(k * 3.6 * 2); canvas.height = Math.ceil(k * 5.1 * 2);
    const c = canvas.getContext('2d')!;
    c.scale(2, 2);
    paint(c, p, k * 1.8, k * 5, k);
    this.made.set(p, canvas);
    return canvas;
  }
}

function paint(c: CanvasRenderingContext2D, p: Piece, x: number, y: number, k: number): void {
  const box = (bx: number, by: number, w: number, h: number, color: string) => { c.fillStyle = INK; c.fillRect(bx - 2, by - 2, w + 4, h + 4); c.fillStyle = color; c.fillRect(bx, by, w, h); };
  const word = (t: string, tx: number, ty: number, size: number, color: string, most: number) => { c.font = `800 ${size}px Bahnschrift, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(t, tx, ty, most); };
  const plinth = (w: number, h: number) => { box(x - w / 2, y - h, w, h, WOOD); c.fillStyle = '#93663f'; c.fillRect(x - w / 2, y - h, w, h * 0.14); box(x - w * 0.36, y - h * 0.62, w * 0.72, h * 0.3, '#d9b75a'); };
  const glass = (top: number, w: number, h: number) => { c.strokeStyle = '#cfe4ff66'; c.lineWidth = 2; c.strokeRect(x - w / 2, top, w, h); c.fillStyle = '#cfe4ff14'; c.fillRect(x - w / 2, top, w, h); c.fillStyle = '#ffffff22'; c.fillRect(x - w * 0.42, top + h * 0.06, w * 0.08, h * 0.8); };
  const count = (n: number) => { if (n > 1) { box(x + k * 0.62, y - k * 1.62, k * 0.62, k * 0.42, GOLD); word(`×${n}`, x + k * 0.93, y - k * 1.4, k * 0.32, INK, k * 0.6); } };
  if (p.kind === 'copa' || p.kind === 'premio' || p.kind === 'vacio') {
    plinth(k * 1.7, k * 1.15);
    const base = y - k * 1.2;
    if (p.kind === 'copa') { drawTrophy(c, p.trophy, x, base, k * 0.115, 0.9, [p.tone, PALE]); count(p.count); }
    else if (p.kind === 'premio') { prize(c, p.award, x, base, k); count(p.count); }
    glass(y - k * 3.7, k * 2, k * 2.5);
  } else if (p.kind === 'camiseta') {
    box(x - k * 1.25, y - k * 3.9, k * 2.5, k * 2.7, '#e9e2cf'); c.fillStyle = '#f7f2e4'; c.fillRect(x - k * 1.12, y - k * 3.77, k * 2.24, k * 2.44);
    shirt(c, p.kit, p.number, x, y - k * 3.55, k * 2 / 54);
  } else if (p.kind === 'botas') {
    plinth(k * 1.6, k * 1);
    for (const d of [-0.42, 0.28]) { box(x + d * k - k * 0.22, y - k * 1.62, k * 0.34, k * 0.5, p.color); box(x + d * k - k * 0.22, y - k * 1.34, k * 0.66, k * 0.24, p.color); c.fillStyle = PALE; c.fillRect(x + d * k, y - k * 1.28, k * 0.3, k * 0.05); for (let i = 0; i < 3; i++) { c.fillStyle = INK; c.fillRect(x + d * k - k * 0.16 + i * k * 0.22, y - k * 1.1, k * 0.08, k * 0.09); } }
    glass(y - k * 2.2, k * 1.7, k * 1.2);
  } else if (p.kind === 'record') {
    box(x - k * 1.3, y - k * 3.6, k * 2.6, k * 1.9, '#d9b75a'); c.fillStyle = '#efd27f'; c.fillRect(x - k * 1.2, y - k * 3.5, k * 2.4, k * 0.12);
    word(p.big, x, y - k * 2.62, k * 1.15, '#3b2a0c', k * 2.3);
  } else if (p.kind === 'estatua') {
    plinth(k * 2.1, k * 0.9);
    figure(c, p, x, y - k * 0.95, k * 0.125);
  } else {
    box(x - k * 1.05, y - k * 3.9, k * 2.1, k * 2.6, '#c8973a'); c.fillStyle = '#2e4a45'; c.fillRect(x - k * 0.9, y - k * 3.75, k * 1.8, k * 2.3);
    bust(c, p, x, y - k * 1.45, k * 0.1);
  }
}
const SKIN = ['#f6d3b3', '#e8b48a', '#c98a5b', '#a5683d', '#7c4a2a', '#54311f'];
const HAIR = ['#1d1512', '#3b2417', '#6d4526', '#a8752f', '#dcb75e', '#b8402a'];
function bust(c: CanvasRenderingContext2D, p: { kit: KitColors; look: { skin: number; hair: number; hairColor: number } }, x: number, y: number, u: number): void {
  const r = (dx: number, dy: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(x + dx * u, y + dy * u, w * u, h * u); };
  r(-7, -6, 14, 6, INK); r(-6, -5, 12, 5, p.kit.primary); r(-5, -17, 10, 12, INK); r(-4, -16, 8, 10, SKIN[p.look.skin % 6]!); r(-5, -18, 10, 4, p.look.hair ? HAIR[p.look.hairColor % 6]! : SKIN[p.look.skin % 6]!); r(-2.6, -12, 1.4, 2, INK); r(1.2, -12, 1.4, 2, INK);
}
/** Bronce: la pose de los brazos en alto. */
function figure(c: CanvasRenderingContext2D, p: { number: number }, x: number, y: number, u: number): void {
  const [dark, mid, lit] = ['#6b4a1e', '#a9772f', '#d6a24a'];
  const r = (dx: number, dy: number, w: number, h: number, color: string) => { c.fillStyle = INK; c.fillRect(x + dx * u - 1, y + dy * u - 1, w * u + 2, h * u + 2); c.fillStyle = color; c.fillRect(x + dx * u, y + dy * u, w * u, h * u); };
  r(-3.4, -8, 2.6, 8, dark); r(0.8, -8, 2.6, 8, dark); r(-4, -16, 8, 8.4, mid); r(-3.4, -23, 6.8, 6.6, lit); r(-3.4, -23.6, 6.8, 2, dark); r(-6.6, -23, 2.2, 9, mid); r(4.4, -23, 2.2, 9, mid);
  c.font = `800 ${u * 4.4}px Bahnschrift, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = dark; c.fillText(String(p.number), x, y - u * 11.8);
}
function prize(c: CanvasRenderingContext2D, kind: 'oro' | 'bota' | 'premio', x: number, y: number, k: number): void {
  const box = (bx: number, by: number, w: number, h: number, color: string) => { c.fillStyle = INK; c.fillRect(bx - 2, by - 2, w + 4, h + 4); c.fillStyle = color; c.fillRect(bx, by, w, h); };
  if (kind === 'oro') {
    box(x - k * 0.45, y - k * 0.4, k * 0.9, k * 0.4, '#3a2a1c');
    for (const [r, color] of [[0.74, INK], [0.69, '#b97d12'], [0.62, GOLD]] as const) { c.fillStyle = color; c.beginPath(); c.arc(x, y - k * 1.05, k * r, 0, 7); c.fill(); }
    c.fillStyle = '#ffe9a8'; for (let i = 0; i < 9; i++) { const a = i * 2.4; c.fillRect(x + Math.cos(a) * k * (0.1 + seat(i) * 0.38), y - k * 1.05 + Math.sin(a) * k * (0.1 + seat(i) * 0.38), k * 0.13, k * 0.13); }
  } else if (kind === 'bota') {
    box(x - k * 0.5, y - k * 0.3, k, k * 0.3, '#3a2a1c'); box(x - k * 0.45, y - k * 1.25, k * 0.45, k * 0.9, GOLD); box(x - k * 0.45, y - k * 0.72, k * 1.05, k * 0.37, GOLD); c.fillStyle = '#ffe9a8'; c.fillRect(x - k * 0.36, y - k * 1.16, k * 0.1, k * 0.7);
  } else {
    box(x - k * 0.4, y - k * 0.3, k * 0.8, k * 0.3, '#3a2a1c'); box(x - k * 0.1, y - k * 0.75, k * 0.2, k * 0.45, STEEL); box(x - k * 0.5, y - k * 1.6, k, k * 0.85, SILVER); c.fillStyle = PALE; c.fillRect(x - k * 0.4, y - k * 1.5, k * 0.14, k * 0.62);
  }
}
function shirt(c: CanvasRenderingContext2D, kit: KitColors, n: number, x: number, y: number, s: number): void {
  c.save();
  c.translate(x - 27 * s, y); c.scale(s, s);
  const shape = (d: string, color: string) => { c.fillStyle = color; c.fill(new Path2D(d)); };
  shape('M10 2h34l10 12-8 10-3-3v35H11V21l-3 3L0 14z', INK); shape('M12 4h30l9 10-5 7-5-4v37H13V17l-5 4-5-7z', kit.primary);
  c.fillStyle = kit.secondary;
  if (kit.pattern === 'rayas') for (const rx of [15, 25, 35]) c.fillRect(rx, 6, 5, 47); else if (kit.pattern === 'franja') c.fillRect(23, 6, 9, 47); else if (kit.pattern === 'mitades') c.fillRect(27, 6, 14, 47);
  shape('M20 4h14l-4 6h-6z', INK);
  c.font = '800 19px Bahnschrift, Arial, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = INK; c.strokeText(String(n), 27, 38); c.fillStyle = PALE; c.fillText(String(n), 27, 38);
  c.restore();
}
