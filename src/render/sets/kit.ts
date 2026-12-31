import type { KitColors, SceneBeat, ShotId } from '../../types/index.ts';
import { seat } from '../backdrop.ts';
import type { Camera, P3, Space } from '../space.ts';

export interface Mark { x: number; z: number; left?: boolean; back?: boolean; /** Sentado: altura del asiento. */ y?: number; sits?: boolean }
export interface SetDef {
  /** Dónde se pone cada uno, por orden. */
  marks: readonly Mark[];
  /** Plano general y medio. El de cerca lo calcula el escenario según quién habla. */
  cam: Record<Exclude<ShotId, 'cerca'>, Partial<Camera>>;
  /** Cuánto se acerca la cámara mientras dura el plano, en metros. */
  push?: number;
  draw(s: Space, f: SceneBeat, t: number, time: number): void;
}

const crowds = new Map<string, HTMLCanvasElement>();
/** Un trozo de grada ya pintado: dibujar cada cabeza en cada fotograma calentaría el celular. */
function crowdArt(kit: KitColors, beat: number): HTMLCanvasElement {
  const key = `${kit.primary}${kit.secondary}${beat}`;
  let made = crowds.get(key);
  if (made) return made;
  if (crowds.size > 12) crowds.clear();
  made = document.createElement('canvas');
  made.width = 520; made.height = 200;
  const c = made.getContext('2d')!;
  c.fillStyle = '#10131f'; c.fillRect(0, 0, 520, 200);
  const colors = [kit.primary, kit.primary, kit.secondary, '#d9dde8', '#39414f'];
  const skins = ['#f6d3b3', '#e8b48a', '#c98a5b', '#7c4a2a'];
  for (let row = 0; row < 10; row++) for (let i = 0; i < 40; i++) {
    const n = row * 40 + i;
    const x = i * 13 + (row % 2) * 6 + seat(n) * 3;
    const y = row * 20 + 6 - (seat(n + 9) > 0.45 && beat === n % 2 ? 4 : 0);
    c.fillStyle = colors[Math.floor(seat(n + 3) * 5)]!; c.fillRect(x, y + 7, 10, 12);
    c.fillStyle = skins[n % 4]!; c.fillRect(x + 2, y, 6, 7);
    c.fillStyle = '#1d1512'; c.fillRect(x + 2, y - 1, 6, 2);
    if (seat(n + 21) > 0.9) { c.fillStyle = kit.secondary; c.fillRect(x - 3, y - 3, 16, 3); }
  }
  crowds.set(key, made);
  return made;
}
/** Grada llena, de frente. Cada módulo mide 10 metros de ancho. */
export function stand(s: Space, x0: number, x1: number, y0: number, tall: number, z: number, kit: KitColors, time: number, wild = false): void {
  const art = crowdArt(kit, Math.floor(time * (wild ? 5 : 1.4)) % 2);
  for (let x = x0; x < x1; x += 10) s.onWall([x + 5, y0 + tall / 2, z], (c) => c.drawImage(art, -5.02, -tall / 2, 10.04, tall));
}
/** Focos del estadio. */
export function tower(s: Space, x: number, z: number, tall: number, on: boolean): void {
  s.wall(x - 0.25, x + 0.25, 0, tall, z, '#4a5372');
  s.wall(x - 1.6, x + 1.6, tall, tall + 1.7, z, '#1a1f33');
  for (let i = 0; i < 8; i++) s.wall(x - 1.4 + (i % 4) * 0.75, x - 0.85 + (i % 4) * 0.75, tall + 0.2 + (i >> 2) * 0.75, tall + 0.75 + (i >> 2) * 0.75, z, on ? '#fff7d6' : '#8d95ad');
  if (on) s.glow([x, tall + 0.8, z], 7, 'rgba(255,245,205,.3)');
}
/** Destellos de las cámaras. Los mismos en cada fotograma del mismo instante. */
export function flashes(s: Space, spots: readonly P3[], time: number, often = 0.82): void {
  spots.forEach((p, i) => {
    if (seat(i + Math.floor(time * 4) * 13) < often) return;
    s.glow(p, 0.7, 'rgba(255,255,255,.95)'); s.glow(p, 3.2, 'rgba(255,255,255,.2)');
  });
}
export function stars(s: Space, n = 40): void { for (let i = 0; i < n; i++) { s.c.fillStyle = '#cfd9ff'; s.c.fillRect(seat(i) * s.width, seat(i + 50) * s.height * s.cam.rise * 0.9, 2, 2); } }
/** Edificios al fondo con ventanas encendidas. */
export function skyline(s: Space, z: number, color: string, lit: string, n = 14): void {
  for (let i = 0; i < n; i++) {
    const [w, tall] = [4 + seat(i) * 3, 6 + seat(i + 7) * 13];
    const x = (i - n / 2) * 6;
    s.wall(x, x + w, 0, tall, z, color);
    for (let k = 0; k < 7; k++) if (seat(i * 9 + k) > 0.45) s.wall(x + 0.6 + (k % 3) * 1.3, x + 1.2 + (k % 3) * 1.3, 1.5 + Math.floor(k / 3) * 2.6, 2.6 + Math.floor(k / 3) * 2.6, z - 0.01, lit);
  }
}
export function car(s: Space, x: number, z: number, color: string): void {
  s.later(z, () => {
    const body = (x0: number, x1: number, y0: number, y1: number, c: string, dz = 0) => s.wall(x + x0, x + x1, y0, y1, z + dz, c);
    s.floor(x - 2.3, x + 2.3, z - 0.1, z + 1.7, 'rgba(0,0,0,.35)', 0.01);
    body(-2.2, 2.2, 0.35, 0.95, color); body(-1.3, 1.2, 0.95, 1.48, '#10141f'); body(-1.2, -0.1, 1, 1.4, '#8fb4d8'); body(0.02, 1.1, 1, 1.4, '#8fb4d8');
    s.face([[x - 1.3, 1.48, z], [x + 1.2, 1.48, z], [x + 1.1, 1.5, z + 1.5], [x - 1.2, 1.5, z + 1.5]], '#2a3040');
    body(-2.2, 2.2, 0.62, 0.68, '#ffffff33'); body(1.95, 2.2, 0.6, 0.8, '#ffe9a6'); body(-2.2, -2, 0.6, 0.8, '#d9443a');
    for (const k of [-1.35, 1.35]) { const p = s.at([x + k, 0.34, z - 0.02]); if (p) { s.c.fillStyle = '#0c0e14'; s.c.beginPath(); s.c.arc(p.x, p.y, 0.36 * p.k, 0, 7); s.c.fill(); s.c.fillStyle = '#9aa3b5'; s.c.beginPath(); s.c.arc(p.x, p.y, 0.18 * p.k, 0, 7); s.c.fill(); } }
  }, x);
}
export function lamp(s: Space, x: number, y: number, z: number, wide = 0.9): void {
  s.face([[x - wide, y, z], [x + wide, y, z], [x + wide, y, z + 0.4], [x - wide, y, z + 0.4]], '#fffbe6');
  s.glow([x, y - 0.1, z + 0.2], 1.7, 'rgba(255,248,215,.32)');
}
/** Sala con suelo, techo y tres paredes. */
export function room(s: Space, half: number, tall: number, deep: number, colors: { wall: string; side: string; floor: string; roof: string }): void {
  s.floor(-half, half, -3, deep, colors.roof, tall);
  s.floor(-half, half, -3, deep, colors.floor);
  s.side(-half, 0, tall, -3, deep, colors.side); s.side(half, 0, tall, -3, deep, colors.side);
  s.wall(-half, half, 0, tall, deep, colors.wall);
}
