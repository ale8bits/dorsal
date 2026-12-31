import type { MatchState, MatchVisuals } from '../types/index.ts';
import type { Camera } from './camera.ts';
import { drawGround } from './grounds.ts';
import { GROUND_EDGE, noise, poly, rect } from './pitch.ts';

type Ctx = CanvasRenderingContext2D;
/** Ánimo de la grada: `cheer` 0 sentados, 1 todos saltando. */
export interface Mood { cheer: number; time: number }

/** Píxeles por metro de la grada, que se pinta una vez y luego solo se copia. */
const P = 16;
const ROW = 0.82;
const GROUPS = 4;
const FAN_SKINS = ['#f1c9a5', '#d9a06f', '#a86a43', '#6f4429'];
const SKY = { dia: ['#5fb4e6', '#cfeaf5'], tarde: ['#4b3a78', '#f39a5a'], noche: ['#070b1c', '#1a2444'] } as const;
/** Hacia dónde y cuánto se alargan las sombras, en metros. */
export const SHADOWS = { dia: [[0.7, 0.35]], tarde: [[3.1, 0.7]], noche: [[1.2, 0.6], [-1.2, 0.6]] } as const;

function sheet(width: number, height: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(width); c.height = Math.ceil(height);
  return [c, c.getContext('2d')!];
}

/** Estadio: cielo, gradas en tres lados, focos, banderas, banquillos y luz. En el barrio, casas y vecinos. */
export class Stadium {
  private rows = 0;
  private from = 0;
  private steps: HTMLCanvasElement | null = null;
  /** [pose][grupo]: pose 0 de pie, 1 brazos arriba. */
  private fans: HTMLCanvasElement[][] = [];
  /** Gradas con todo el público ya puesto, por pose: cuando nadie salta se copia una imagen en vez de cinco. */
  private seated: HTMLCanvasElement[] = [];
  private high = 0;

  prepare(s: MatchState, v: MatchVisuals): void {
    const L = s.pitch.length / 2;
    const big = v.stadium === 'grande';
    this.rows = big ? 13 : v.stadium === 'modesto' ? 5 : 1;
    this.from = -L - 18;
    const width = (2 * L + 36) * P;
    this.high = 1.1 + this.rows * ROW + 1.4;
    const height = this.high * P;
    const [steps, sc] = sheet(width, height);
    const layers = [0, 1].map(() => Array.from({ length: GROUPS }, () => sheet(width, height)));
    const home = [v.kits.local.primary, v.kits.local.primary, v.kits.local.secondary, '#c9ced6', '#5b6577', v.kits.local.primary];
    const guest = [v.kits.visitante.primary, v.kits.visitante.primary, v.kits.visitante.secondary];
    const seats = big ? 2 * L + 36 : 0;
    for (let r = this.rows - 1; r >= 0; r--) {
      const y = height - (1.1 + r * ROW) * P;
      if (v.stadium !== 'barrio') {
        sc.fillStyle = r % 2 ? '#1d2839' : '#243147';
        sc.fillRect(0, y - ROW * P + 2, width, ROW * P + 2);
      }
      for (let i = 0; i * 0.86 < (seats || 2 * L + 36); i++) {
        const n = noise(i * 13 + r * 71);
        const mx = i * 0.86 + (r % 2) * 0.4;
        const aisle = big && mx % 17 < 1.1;
        if (aisle) { sc.fillStyle = '#39465e'; sc.fillRect(mx * P, y - 3, 0.9 * P, 3); continue; }
        if (n < (big ? 0.07 : v.stadium === 'modesto' ? 0.4 : 0.8)) continue;
        // La esquina derecha es de la afición visitante.
        const away = big && mx > 2 * L + 36 - 30 && mx < 2 * L + 36 - 14;
        const pool = away ? guest : home;
        const shirt = pool[Math.floor(n * 97) % pool.length]!;
        const skin = FAN_SKINS[Math.floor(n * 53) % 4]!;
        const g = Math.floor(n * 1000) % GROUPS;
        for (const pose of [0, 1]) {
          const c = layers[pose]![g]![1];
          const x = Math.round(mx * P);
          const put = (dx: number, dy: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(x + dx, Math.round(y) - dy - h, w, h); };
          put(0, 0, 10, 9, shirt);
          put(0, 0, 10, 2, 'rgba(0,0,0,.25)');
          if (pose && n > 0.3) { put(-2, 7, 2, 8, skin); put(10, 7, 2, 8, skin); if (n > 0.8) put(-3, 15, 16, 3, pool[0]!); }
          put(2, 9, 6, 6, skin);
          put(2, 13, 6, 3, n > 0.5 ? '#2a1d16' : '#6d4a26');
        }
      }
    }
    this.steps = steps;
    this.fans = layers.map((pose) => pose.map(([c]) => c));
    this.seated = this.fans.map((pose) => { const [c, to] = sheet(width, height); for (const layer of [steps, ...pose]) to.drawImage(layer, 0, 0); return c; });
  }

  /** Copia un trozo de grada con la transformación activa. */
  private strip(ctx: Ctx, sx: number, w: number, mood: Mood, unit: number, scale: number): void {
    const h = this.high * P;
    const pose = mood.cheer > 0.5 ? 1 : 0;
    // Un salto de menos de medio píxel no se ve.
    if (mood.cheer * 9 * unit * scale < 0.5) { ctx.drawImage(this.seated[pose]!, sx, 0, w, h, 0, 0, w, h); return; }
    ctx.drawImage(this.steps!, sx, 0, w, h, 0, 0, w, h);
    this.fans[pose]!.forEach((layer, g) => {
      const hop = mood.cheer * 9 * Math.abs(Math.sin(mood.time * (6.2 + g * 0.7) + g * 1.9)) * unit;
      ctx.drawImage(layer, sx, 0, w, h, 0, -hop, w, h);
    });
  }

  draw(ctx: Ctx, cam: Camera, s: MatchState, v: MatchVisuals, mood: Mood): void {
    if (!this.steps) this.prepare(s, v);
    const L = s.pitch.length / 2;
    const W = s.pitch.width / 2;
    const y0 = -W - (v.stadium === 'barrio' ? 0 : v.ground ? 1.4 : 3.2);
    const left = cam.project(this.from, y0);
    const k = cam.scaleAt(y0);
    const sky = ctx.createLinearGradient(0, Math.min(0, left.y - k * 26), 0, Math.max(1, left.y));
    sky.addColorStop(0, SKY[v.light][0]); sky.addColorStop(1, SKY[v.light][1]);
    // Por debajo todo se tapa: solo se pinta el cielo que asoma.
    ctx.fillStyle = sky;
    if (left.y > 0) ctx.fillRect(0, 0, cam.width, Math.min(cam.height, left.y + 2));
    if (v.ground && v.ground !== 'calle') {
      ctx.fillStyle = GROUND_EDGE[v.ground];
      ctx.fillRect(0, left.y - 1, cam.width, cam.height + Math.abs(left.y));
      drawGround(ctx, cam, v.ground, L, y0, v, mood.cheer, mood.time);
      return;
    }
    if (v.stadium === 'barrio') { this.street(ctx, cam, L, y0, v, mood); return; }

    ctx.fillStyle = '#111927';
    ctx.fillRect(0, left.y - k * 1.2, cam.width, cam.height + Math.abs(left.y) + k * 2);
    const top = this.high - 0.4;
    if (v.stadium === 'grande') this.roof(ctx, cam, y0, top, k);
    this.lamps(ctx, cam, L, y0, top, v);
    if (left.y > 0) {
      ctx.save();
      ctx.translate(left.x, left.y - this.high * k);
      ctx.scale(k / P, k / P);
      const from = Math.max(0, -left.x / k * P);
      const w = Math.min(this.steps!.width - from, cam.width / k * P + P);
      if (w > 0) { ctx.translate(from, 0); this.strip(ctx, from, w, mood, 1, k / P); }
      ctx.restore();
      this.flags(ctx, cam, L, y0, v, mood);
    }
    if (v.stadium === 'grande') for (const side of [-1, 1] as const) this.end(ctx, cam, side, L, W, mood);
    this.boards(ctx, cam, L, W, y0, v, k);
    this.benches(ctx, cam, y0, v, mood);
  }

  /** Grada tras la portería, en tramos para seguir la perspectiva. */
  private end(ctx: Ctx, cam: Camera, side: 1 | -1, L: number, W: number, mood: Mood): void {
    const x = side * (L + 4.6);
    const edge = cam.project(x, 0);
    if (side > 0 ? edge.x > cam.width + 300 : edge.x < -300) return;
    const step = 9;
    for (let y = -W - 3.2; y < W + 24; y += step) {
      const a = cam.project(x, y);
      const b = cam.project(x, y + step);
      if (b.y < -200 || a.y > cam.height + 400) continue;
      const k = cam.scaleAt(y + step / 2);
      const [ux, uy] = [side * 0.95 * k, -0.62 * k];
      const sx = ((y + W + 40 + (side > 0 ? 7 : 0)) % 90) * P;
      ctx.save();
      ctx.transform((b.x - a.x) / (step * P), (b.y - a.y) / (step * P), -ux / P, -uy / P, a.x + ux * this.high, a.y + uy * this.high);
      this.strip(ctx, sx, step * P, mood, 0.7, k / P);
      ctx.restore();
    }
    ctx.fillStyle = '#0c121b';
    poly(ctx, cam, rect(side * (L + 3.7), -W - 3.2, side * (L + 4.7), W + 40));
    ctx.fill();
  }

  private roof(ctx: Ctx, cam: Camera, y0: number, top: number, k: number): void {
    const a = cam.project(this.from, y0, top + 1.6);
    if (a.y + k * 3 < 0) return;
    ctx.fillStyle = '#0d1420';
    ctx.fillRect(0, a.y + k * 1.2, cam.width, k * 2);
    ctx.fillStyle = '#d5dde8';
    ctx.fillRect(0, a.y, cam.width, k * 0.9);
    ctx.fillStyle = '#8f9bb0';
    ctx.fillRect(0, a.y + k * 0.9, cam.width, k * 0.35);
  }

  private lamps(ctx: Ctx, cam: Camera, L: number, y0: number, top: number, v: MatchVisuals): void {
    for (const x of [-L * 0.85, -L * 0.28, L * 0.28, L * 0.85]) {
      const q = cam.project(x, y0, top + 5);
      const k = cam.scaleAt(y0);
      ctx.fillStyle = '#5c687d';
      ctx.fillRect(q.x - k * 0.15, q.y, k * 0.3, k * 5);
      ctx.fillStyle = '#2b3546';
      ctx.fillRect(q.x - k * 1.6, q.y - k * 1.4, k * 3.2, k * 1.7);
      ctx.fillStyle = v.light === 'dia' ? '#c3ccd8' : '#fffbe6';
      for (let i = 0; i < 8; i++) ctx.fillRect(q.x - k * 1.4 + (i % 4) * k * 0.72, q.y - k * 1.2 + Math.floor(i / 4) * k * 0.7, k * 0.52, k * 0.5);
      if (v.light === 'dia') continue;
      const g = ctx.createRadialGradient(q.x, q.y - k * 0.5, 0, q.x, q.y - k * 0.5, k * 9);
      g.addColorStop(0, 'rgba(255,250,215,.5)'); g.addColorStop(1, 'rgba(255,250,215,0)');
      ctx.fillStyle = g;
      ctx.fillRect(q.x - k * 9, q.y - k * 9.5, k * 18, k * 18);
    }
  }

  private flags(ctx: Ctx, cam: Camera, L: number, y0: number, v: MatchVisuals, mood: Mood): void {
    const k = cam.scaleAt(y0);
    for (let i = 0; i < 11; i++) {
      const guest = i === 10;
      const kit = guest ? v.kits.visitante : v.kits.local;
      const x = guest ? L - 6 : -L + 4 + i * (2 * L / 11) + noise(i) * 5;
      const q = cam.project(x, y0, 2.4 + noise(i + 7) * (this.rows - 3) * ROW);
      if (q.x < -90 || q.x > cam.width + 90) continue;
      const sway = Math.sin(mood.time * (1.6 + mood.cheer * 3) + i * 1.7) * (0.2 + mood.cheer * 0.3);
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(sway);
      ctx.fillStyle = '#d8dde6';
      ctx.fillRect(-k * 0.05, -k * 2.7, k * 0.1, k * 2.7);
      for (let j = 0; j < 7; j++) {
        const wave = Math.sin(mood.time * 6 - j * 0.8 + i) * k * 0.13 * j / 4;
        ctx.fillStyle = kit.primary;
        ctx.fillRect(j * k * 0.32, -k * 2.7 + wave, k * 0.34, k * 1.5);
        ctx.fillStyle = kit.pattern === 'liso' && !guest ? kit.secondary : kit.secondary;
        ctx.fillRect(j * k * 0.32, -k * 2.2 + wave, k * 0.34, k * 0.5);
      }
      ctx.restore();
    }
    // Destellos de cámaras en los momentos grandes.
    if (mood.cheer > 0.6) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 9; i++) {
        const t = Math.floor(mood.time * 9) + i * 31;
        const q = cam.project((noise(t) * 2 - 1) * L, y0, 2 + noise(t + 5) * this.rows * ROW);
        ctx.fillRect(q.x - k * 0.14, q.y - k * 0.14, k * 0.28, k * 0.28);
      }
    }
  }

  private boards(ctx: Ctx, cam: Camera, L: number, W: number, y0: number, v: MatchVisuals, k: number): void {
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    for (let i = 0; i * 12 + this.from < L + 18; i++) {
      const p = cam.project(this.from + i * 12, y0, 1.05);
      if (p.x > cam.width || p.x + 12 * k < 0) continue;
      const own = i % 3 === 0;
      ctx.fillStyle = '#0c121b';
      ctx.fillRect(p.x, p.y, 12 * k + 1, 1.1 * k);
      ctx.fillStyle = own ? v.kits.local.primary : i % 2 ? '#17243a' : '#23324d';
      ctx.fillRect(p.x + 2, p.y + k * 0.08, 12 * k - 4, k * 0.9);
      ctx.font = `700 ${Math.round(k * 0.62)}px Bahnschrift, "Arial Narrow", sans-serif`;
      ctx.fillStyle = own ? v.kits.local.text : '#dfe8f5';
      ctx.fillText(v.boards[i % v.boards.length]!, p.x + 6 * k, p.y + k * 0.55);
    }
    // Banderines de córner.
    for (const x of [-L, L]) for (const y of [-W, W]) {
      const q = cam.project(x, y);
      const u = cam.scaleAt(y);
      ctx.fillStyle = '#f4f4ee'; ctx.fillRect(q.x - u * 0.05, q.y - u * 1.5, u * 0.1, u * 1.5);
      ctx.fillStyle = v.kits.local.primary; ctx.fillRect(q.x, q.y - u * 1.5, u * 0.6, u * 0.42);
    }
  }

  /** Banquillos con suplentes y los dos entrenadores en la banda. */
  private benches(ctx: Ctx, cam: Camera, y0: number, v: MatchVisuals, mood: Mood): void {
    const y = y0 + 0.7;
    const k = cam.scaleAt(y);
    // Boca del túnel, en el centro: por ahí salen los equipos.
    const door = cam.project(0, y - 0.7);
    const hole = (x: number, z: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(door.x + x * k, door.y - (z + h) * k, w * k, h * k); };
    if (door.x > -k * 5 && door.x < cam.width + k * 5) {
      hole(-3.4, 0, 6.8, 3.9, '#c9d4e2'); hole(-3, 0, 6, 3.5, '#05070b'); hole(-3, 0, 6, 0.12, '#2a3344');
      hole(-3.4, 3.5, 3.4, 0.4, v.kits.local.primary); hole(0, 3.5, 3.4, 0.4, v.kits.visitante.primary);
    }
    for (const side of [-1, 1] as const) {
      const kit = v.kits[side < 0 ? 'local' : 'visitante'];
      const q = cam.project(side * 13, y);
      if (q.x < -k * 8 || q.x > cam.width + k * 8) continue;
      const box = (x: number, z: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(q.x + x * k, q.y - (z + h) * k, w * k, h * k); };
      box(-4.2, 0, 8.4, 2.3, '#0f1826');
      for (let i = 0; i < 7; i++) {
        const skin = FAN_SKINS[(i * 3 + (side > 0 ? 1 : 0)) % 4]!;
        const hop = mood.cheer > 0.6 && side < 0 ? Math.abs(Math.sin(mood.time * 7 + i)) * 0.3 : 0;
        box(-3.7 + i * 1.1, 0.35 + hop, 0.7, 0.75, '#e8e2d0'); box(-3.7 + i * 1.1, 0.35 + hop, 0.7, 0.3, kit.primary);
        box(-3.55 + i * 1.1, 1.1 + hop, 0.42, 0.42, skin); box(-3.55 + i * 1.1, 1.4 + hop, 0.42, 0.16, '#2a1d16');
      }
      box(-4.3, 2.1, 8.6, 0.24, '#c9d4e2');
      const walk = Math.sin(mood.time * 0.5 + side) * 1.6 - side * 6.4;
      const arm = Math.sin(mood.time * 2.2 + side * 2) > 0.3 ? 0.75 : 0;
      box(walk, -0.9, 0.24, 0.75, '#14161b'); box(walk + 0.34, -0.9, 0.24, 0.75, '#14161b');
      box(walk - 0.04, -0.2, 0.66, 0.85, side < 0 ? '#26324a' : '#3a3a40'); box(walk + 0.22, 0.05, 0.14, 0.6, '#f4f4ee');
      box(walk - 0.24, 0.05 + arm * 0.6, 0.2, 0.6, '#26324a'); box(walk + 0.64, 0.05 + arm * 0.6, 0.2, 0.6, '#26324a');
      box(walk + 0.05, 0.68, 0.48, 0.48, FAN_SKINS[side < 0 ? 1 : 0]!); box(walk + 0.05, 1.04, 0.48, 0.18, side < 0 ? '#8c8a86' : '#3b2417');
    }
  }

  private street(ctx: Ctx, cam: Camera, L: number, y0: number, v: MatchVisuals, mood: Mood): void {
    const k = cam.scaleAt(y0);
    const box = (x: number, z: number, w: number, h: number, color: string) => {
      const p = cam.project(x, y0, z);
      if (p.x > cam.width || p.x + w * k < 0) return;
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(p.x), Math.floor(p.y - h * k), Math.ceil(w * k) + 1, Math.ceil(h * k) + 1);
    };
    const from = this.from;
    const dark = v.light === 'noche';
    for (let i = 0; i * 7 + from < L + 18; i++) {
      const x = from + i * 7;
      const h = 6 + noise(i) * 5;
      box(x, 0, 6.7, h, (dark ? ['#5e2f38', '#2a4a55', '#6a5a3a', '#483a5e'] : ['#c95b4a', '#4f8f8b', '#d9b45b', '#8d6a9f'])[i % 4]!);
      box(x, h, 6.7, 0.35, '#3a3338');
      for (let j = 0; j < 4; j++) {
        const lit = noise(i * 9 + j) > (dark ? 0.35 : 0.7);
        const [wx, wz] = [x + 1 + (j % 2) * 2.9, 3 + Math.floor(j / 2) * 2.6];
        if (wz + 1.5 > h) continue;
        box(wx - 0.12, wz - 0.12, 1.64, 1.74, '#2b2430'); box(wx, wz, 1.4, 1.5, lit ? '#ffe08a' : '#2b3340');
      }
      if (i % 3 === 1) for (let j = 0; j < 5; j++) box(x + 0.6 + j * 1.1, 5.2 - Math.sin(j / 4 * 3.1) * 0.5, 0.75, 0.9, ['#f4f1e4', '#e8622c', '#8fd0f2', '#f2c230', '#c3332f'][j]!);
    }
    box(from, 0, 2 * L + 36, 2.3, '#b8ab97');
    box(from, 2.2, 2 * L + 36, 0.25, '#8c8070');
    ['#e8622c', '#1f6fb5', '#f2c230', '#2f8f4e', '#7a3b8f'].forEach((c, i) => { box(-22 + i * 10, 0.4, 5.4, 1.4, c); box(-21.3 + i * 10, 0.8, 4, 0.4, '#fff6dd'); });
    // Vecinos asomados al muro.
    const p = cam.project(from, y0, 0);
    if (this.steps) {
      ctx.save();
      ctx.translate(p.x, p.y - (this.high + 1.25) * k);
      ctx.scale(k / P, k / P);
      this.fans[mood.cheer > 0.5 ? 1 : 0]!.forEach((layer, g) => ctx.drawImage(layer, 0, -mood.cheer * 8 * Math.abs(Math.sin(mood.time * (6 + g) + g))));
      ctx.restore();
    }
    // Guirnalda de bombillas de lado a lado.
    ctx.strokeStyle = '#2b2430';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const q = cam.project(-L - 4 + i * (2 * L + 8) / 40, y0, 5.6 - Math.sin((i % 10) / 10 * Math.PI) * 1.1); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }
    ctx.stroke();
    for (let i = 0; i <= 40; i += 2) {
      const q = cam.project(-L - 4 + i * (2 * L + 8) / 40, y0, 5.4 - Math.sin((i % 10) / 10 * Math.PI) * 1.1);
      ctx.fillStyle = v.light === 'dia' ? '#fff6dd' : ['#ffd166', '#ff8a5c', '#c8f04b'][i / 2 % 3]!;
      ctx.beginPath(); ctx.arc(q.x, q.y, k * 0.17, 0, 7); ctx.fill();
    }
  }
}

/** Luz del momento sobre el campo, antes de pintar a los jugadores para que ellos destaquen. */
export function drawLight(ctx: Ctx, cam: Camera, v: MatchVisuals): void {
  const { width: w, height: h } = cam;
  if (v.light === 'dia') {
    if (v.weather !== 'seco') return;
    // Nubes que pasan: su sombra cruza el campo muy despacio.
    const t = performance.now() / 1000;
    for (let i = 0; i < 3; i++) {
      const q = cam.project(((t * 2.2 + i * 71) % 210) - 105, i * 26 - 26);
      const r = cam.zoom * (20 + i * 3);
      ctx.save();
      ctx.translate(q.x, q.y); ctx.scale(1, 0.5);
      const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
      g.addColorStop(0, 'rgba(6,36,48,.15)'); g.addColorStop(1, 'rgba(6,36,48,0)');
      ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
    return;
  }
  if (v.light === 'tarde') {
    const g = ctx.createLinearGradient(0, 0, w, h * 0.6);
    g.addColorStop(0, 'rgba(255,168,76,.30)'); g.addColorStop(0.55, 'rgba(255,120,70,.12)'); g.addColorStop(1, 'rgba(58,30,92,.24)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    return;
  }
  const c = cam.project(0, 0);
  const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, cam.zoom * 62);
  g.addColorStop(0, 'rgba(12,20,56,.10)'); g.addColorStop(0.6, 'rgba(10,16,48,.26)'); g.addColorStop(1, 'rgba(6,10,34,.42)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
}
