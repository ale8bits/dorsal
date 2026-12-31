import type { MatchState, MatchVisuals } from '../types/index.ts';
import type { Camera } from './camera.ts';

type Ctx = CanvasRenderingContext2D;
/** Letras de cinco filas: cada número son los puntos encendidos de una fila. */
const FONT: Record<string, number[]> = {
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5],
  N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4], Q: [2, 5, 5, 6, 3], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
};
/** Metros que ocupa cada cartulina y filas de grada que llegan a cubrirse. */
const [CARD, ROWS] = [0.95, 12];
/** Segundos de juego que aguanta el mosaico en alto y lo que tarda en bajar. */
const [HOLD, DROP] = [7, 2.5];
const SPOTS = [-20, 21, -43, 41];

let sheet: { key: string; canvas: HTMLCanvasElement } | null = null;
/** Se pinta una vez, a un punto por cartulina, y luego solo se copia. */
function mosaic(text: string, v: MatchVisuals, cols: number): HTMLCanvasElement {
  const { primary, secondary, text: ink } = v.kits.local;
  const key = `${text}${primary}${secondary}${cols}`;
  if (sheet?.key === key) return sheet.canvas;
  const canvas = document.createElement('canvas');
  const U = 6;
  canvas.width = cols * U; canvas.height = ROWS * U;
  const c = canvas.getContext('2d')!;
  const letters = [...text].filter((l) => FONT[l]);
  // Cada punto de letra son dos cartulinas: así se lee desde el otro lado del campo.
  const wide = letters.length * 8 - 2;
  const at = (x: number, y: number): boolean => {
    const [i, r] = [Math.floor((x - Math.floor((cols - wide) / 2)) / 2), Math.floor(y / 2)];
    if (i < 0 || r < 0 || r > 4 || i % 4 === 3) return false;
    const letter = letters[Math.floor(i / 4)];
    return letter !== undefined && Boolean(FONT[letter]![r]! & (4 >> (i % 4)));
  };
  for (let x = 0; x < cols; x++) for (let y = 0; y < ROWS; y++) {
    // El hueco de la boca del túnel.
    if (y >= ROWS - 3 && Math.abs(x + 0.5 - cols / 2) * CARD < 4) continue;
    const middle = Math.abs(x - cols / 2) < wide / 2 + 3;
    c.fillStyle = middle ? (at(x, y) ? ink : primary) : Math.floor(x / 9) % 2 ? primary : secondary;
    c.fillRect(x * U, y * U, U - 1, U - 1);
    if ((x * 7 + y * 13) % 5 === 0) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x * U, y * U, U - 1, U - 1); }
  }
  sheet = { key, canvas };
  return canvas;
}

/** Imágenes que se pintan una sola vez; en cada fotograma solo se copian. */
const stamps = new Map<string, HTMLCanvasElement>();
function stamp(key: string, w: number, h: number, paint: (c: Ctx) => void): HTMLCanvasElement {
  const old = stamps.get(key);
  if (old) return old;
  if (stamps.size > 24) stamps.clear();
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w); canvas.height = Math.ceil(h);
  paint(canvas.getContext('2d')!);
  stamps.set(key, canvas);
  return canvas;
}
/** Tiras en que ondea cada tela. */
const SLICES = 6;
function banner(ctx: Ctx, cam: Camera, text: string, x: number, y0: number, z: number, v: MatchVisuals, homemade: boolean, time: number, i: number): void {
  const k = cam.scaleAt(y0);
  const h = homemade ? 1.1 : 1.7;
  const w = text.length * h * 0.47 + 1.2;
  const q = cam.project(x - w / 2, y0, z + h);
  if (q.x > cam.width || q.x + w * k < 0 || q.y + h * k < 0) return;
  const { primary, secondary, text: ink } = v.kits.local;
  const [cloth, letters] = homemade ? ['#f4f1e4', '#22262e'] : i % 2 ? [secondary, primary] : [primary, ink];
  const U = 26;
  const image = stamp(`${text}${cloth}${letters}`, w * U, h * U, (c) => {
    c.fillStyle = cloth; c.fillRect(0, 0, w * U, h * U);
    c.fillStyle = 'rgba(0,0,0,.09)'; for (let n = 1; n < SLICES; n += 2) c.fillRect(n * w * U / SLICES, 0, w * U / SLICES, h * U);
    c.fillStyle = letters; c.font = `${homemade ? 700 : 900} ${h * U * 0.72}px Bahnschrift, "Arial Narrow", sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w * U / 2, h * U * 0.54, w * U * 0.92);
  });
  ctx.fillStyle = '#d8dde6';
  for (const e of [0, w]) ctx.fillRect(q.x + e * k - k * 0.06, q.y - k * 0.2, k * 0.12, h * k + k * 0.6);
  const part = image.width / SLICES;
  for (let n = 0; n < SLICES; n++) ctx.drawImage(image, n * part, 0, part, image.height, q.x + n * w * k / SLICES, q.y + Math.sin(time * 2.2 + n * 1.2 + i) * k * 0.05, w * k / SLICES + 0.5, h * k);
}

const puff = (color: string): HTMLCanvasElement => stamp(`humo${color}`, 32, 32, (c) => { c.fillStyle = color; c.beginPath(); c.arc(16, 16, 15, 0, 7); c.fill(); });
const spark = (): HTMLCanvasElement => stamp('fuego', 64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff3d0'); g.addColorStop(0.2, '#ff5a3c'); g.addColorStop(1, 'rgba(255,60,40,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
});
function flare(ctx: Ctx, cam: Camera, x: number, y0: number, z: number, color: string, time: number, k01: number): void {
  const q = cam.project(x, y0, z);
  const k = cam.scaleAt(y0);
  if (q.x < -k * 6 || q.x > cam.width + k * 6 || q.y < -k * 3) return;
  const [smoke, pale] = [puff(color), puff('#e9e4da')];
  for (let i = 0; i < 6; i++) {
    const t = (time * 0.34 + i / 6 + (x + 90) * 0.013) % 1;
    const r = k * (0.5 + t * 1.7);
    ctx.globalAlpha = (1 - t) * 0.34 * k01;
    ctx.drawImage(i % 3 ? smoke : pale, q.x + Math.sin(i * 2.1 + time * 0.7) * k * (0.3 + t * 1.6) + t * k * 1.8 - r, q.y - t * k * 6.5 - r, r * 2, r * 2);
  }
  const size = k * 2.4 * (0.8 + 0.2 * Math.sin(time * 31 + x));
  ctx.globalAlpha = k01;
  ctx.drawImage(spark(), q.x - size, q.y - size, size * 2, size * 2);
  ctx.globalAlpha = 1;
}

/** Encima de la grada ya pintada. `high`: lo que levanta la grada en metros. */
export function drawSupport(ctx: Ctx, cam: Camera, s: MatchState, v: MatchVisuals, cheer: number, time: number): void {
  const u = v.support;
  if (!u) return;
  const L = s.pitch.length / 2;
  const y0 = -s.pitch.width / 2 - (v.stadium === 'barrio' ? 0 : v.ground ? 1.4 : 3.2);
  const first = s.half === 1 && s.phase !== 'final';
  if (u.mosaic && v.stadium === 'grande' && first && s.clock < HOLD + DROP) {
    const cols = Math.floor((2 * L + 28) / CARD);
    const from = cam.project(-cols * CARD / 2, y0, 1.35 + ROWS * 0.82);
    const k = cam.scaleAt(y0);
    // Baja de un lado a otro, como cae de verdad.
    const gone = Math.max(0, (s.clock - HOLD) / DROP);
    const [w, h] = [cols * CARD * k, ROWS * 0.82 * k];
    if (from.y + h > 0) {
      const image = mosaic(u.mosaic, v, cols);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(image, gone * image.width, 0, image.width * (1 - gone), image.height, from.x + gone * w, from.y, w * (1 - gone), h);
      ctx.imageSmoothingEnabled = true;
    }
  }
  const youth = v.ground !== undefined || v.stadium === 'barrio';
  const covered = u.mosaic !== null && first && s.clock < HOLD + DROP;
  if (!covered) u.banners.forEach((text, i) => banner(ctx, cam, text, SPOTS[i % SPOTS.length]! * (youth ? 0.4 : 1), y0, youth ? 1 : v.stadium === 'modesto' ? 1.5 : 1.3 + (i % 2) * 1.4, v, youth, time, i));
  if (!u.flares || youth) return;
  // Al salir y en cada gol de casa.
  const k01 = Math.max(first ? 1 - Math.max(0, s.clock - 9) / 4 : 0, Math.min(1, (cheer - 0.55) * 3));
  if (k01 <= 0) return;
  for (const [i, x] of [-38, -31, -9, 9, 17, 36].entries()) flare(ctx, cam, x, y0, v.stadium === 'modesto' ? 3 : 4 + (i % 3) * 2, v.kits.local.primary, time + i, k01);
}
