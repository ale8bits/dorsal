import type { KitColors, Look, MatchPlayer } from '../types/index.ts';
import { drawPlayer } from './player.ts';

export interface Cast { look: Look; suit: string; me: boolean }
export const INK = '#14161b';
export const GOLD = '#f2b632';
export const ease = (k: number): number => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
/** Azar fijo: el mismo público en cada fotograma. */
export const seat = (i: number): number => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };

/** Lienzo y piezas comunes de las cinemáticas con diálogo. */
export class Backdrop {
  protected readonly ctx: CanvasRenderingContext2D;
  private readonly canvas: HTMLCanvasElement;
  protected w = 0;
  protected h = 0;
  constructor(canvas: HTMLCanvasElement) { this.canvas = canvas; this.ctx = canvas.getContext('2d')!; }

  protected fit(): void {
    const { canvas, ctx } = this;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    this.w = w; this.h = h;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  /** Cada plano abre desde negro. */
  protected open(t: number): void {
    const dark = 1 - ease(t / 0.45);
    if (dark > 0) this.block(0, 0, this.w, this.h, `rgba(5,6,12,${dark})`);
  }
  /** Tamaño del «píxel» del muñeco para que mida `k` del alto. */
  protected unit(k: number): number { return Math.min(this.h * k / 27, this.w * k / 24); }
  protected block(x: number, y: number, w: number, h: number, color: string): void { this.ctx.fillStyle = color; this.ctx.fillRect(x, y, w, h); }
  protected text(label: string, x: number, y: number, size: number, color: string, most = Infinity): void {
    const { ctx } = this;
    ctx.font = `800 ${size}px Bahnschrift, Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(label, x, y, most);
  }
  protected person(c: Cast, x: number, y: number, u: number, time: number, o: Partial<MatchPlayer> = {}, speed = 0, left = false, tie = true): void {
    const p: MatchPlayer = {
      id: 'civil', name: '', side: 'local', position: 'DC', jersey: 0, skill: {} as MatchPlayer['skill'], look: { ...c.look, bootColor: '#0d0f14' }, slot: { x: 0, y: 0 }, pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 },
      facing: left ? Math.PI - 0.4 : 0.4, intent: 'usuario', action: 'libre', actionLock: 0, touchLock: 0, think: 0, goals: 0, assists: 0, enteredAt: 0, energy: 100, yellow: false, sentOff: false, rating: 6, ...o,
    };
    drawPlayer(this.ctx, x, y, u, p, { primary: c.suit, secondary: '#10141c', pattern: 'liso', text: '#ffffff' }, { stride: time * 8, speed, time: time + c.look.skin }, false);
    // Camisa y corbata, si se le ve el pecho.
    if (tie && !speed) { const s = left ? -1 : 1; const { ctx } = this; ctx.save(); ctx.translate(x, y); if (o.gesture === 'encara') ctx.rotate(0.15 * s); ctx.translate(-x, -y); this.block(x - u * 0.9 + s * u * 0.2, y - u * 14.4, u * 1.8, u * 2.6, '#f6f3ea'); this.block(x - u * 0.35 + s * u * 0.2, y - u * 14.2, u * 0.7, u * 2.8, c.me ? '#c8f04b' : '#b3293e'); ctx.restore(); }
  }
  /** Un futbolista de corto, con su camiseta. */
  protected player(who: { look: Look; jersey: number; keeper: boolean; me: boolean }, kit: KitColors, x: number, y: number, u: number, time: number, o: Partial<MatchPlayer> = {}, speed = 0, left = false): void {
    const p: MatchPlayer = {
      id: who.me ? 'user' : 'mate', name: '', side: 'local', position: who.keeper ? 'POR' : 'DC', jersey: who.jersey, skill: {} as MatchPlayer['skill'], look: who.look, slot: { x: 0, y: 0 }, pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 },
      facing: left ? Math.PI - 0.4 : 0.4, intent: 'usuario', action: 'libre', actionLock: 0, touchLock: 0, think: 0, goals: 0, assists: 0, enteredAt: 0, energy: 100, yellow: false, sentOff: false, rating: 6, ...o,
    };
    drawPlayer(this.ctx, x, y, u, p, kit, { stride: time * 8, speed, time }, false);
  }
  protected banner(label: string, y: number, size: number, color = '#ffe7ad', most = this.w * 0.62): void {
    const { ctx, w } = this;
    ctx.font = `800 ${size}px Bahnschrift, Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = size * 0.2; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.strokeText(label, w / 2, y, most);
    this.text(label, w / 2, y, size, color, most);
  }
  protected confetti(colors: [string, string], t: number): void {
    for (let i = 0; i < 70; i++) { const fall = (seat(i) + t * (0.18 + seat(i + 99) * 0.2)) % 1.1; this.block(seat(i + 7) * this.w + Math.sin(t * 2 + i) * 14, fall * this.h, 5 + (i % 3) * 2, 4 + (i % 2) * 4, [colors[0], colors[1], GOLD, '#fff7dc'][i & 3]!); }
  }
}
