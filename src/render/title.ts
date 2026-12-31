import type { Celebration, KitColors, MatchPlayer } from '../types/index.ts';
import { CELEBRATION_ORDER } from './pose.ts';
import { drawPlayer } from './player.ts';

const INK = '#0b1512';
const STREET: KitColors = { primary: '#e8622c', secondary: '#1b1b2a', pattern: 'liso', text: '#ffffff' };
const CLUBS: KitColors[] = [
  { primary: '#f4f6fb', secondary: '#c9a45a', pattern: 'liso', text: '#15181c' }, { primary: '#a50044', secondary: '#1b3f94', pattern: 'rayas', text: '#ffffff' }, { primary: '#d5202b', secondary: '#ffffff', pattern: 'rayas', text: '#ffffff' },
  { primary: '#59b8ec', secondary: '#ffffff', pattern: 'liso', text: '#15181c' }, { primary: '#15804a', secondary: '#ffffff', pattern: 'rayas', text: '#ffffff' }, { primary: '#f7d331', secondary: '#15181c', pattern: 'liso', text: '#15181c' },
];
/** Guion en segundos: barrio, túnel, estadio, regate, tiro, gol y fiesta. */
const TUNNEL = 4.2, DODGE = 6.3, SHOT = 8, GOAL = 8.55, END = 12.5;
const noise = (n: number): number => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const ease = (v: number): number => { const k = clamp01(v); return k * k * (3 - 2 * k); };

/** Toda una carrera en doce segundos, en bucle, detrás del menú. */
export class TitleScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly start: number;
  constructor(canvas: HTMLCanvasElement, now: number) { this.canvas = canvas; this.start = now; }

  /** `fixed`: segundo del guion en que se queda quieta si no se quieren animaciones. */
  draw(now: number, fixed?: number): void {
    const { canvas } = this;
    const ratio = Math.min(devicePixelRatio || 1, 1920 / Math.max(1, canvas.clientWidth));
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    if (!w || !h) return;
    const ctx = canvas.getContext('2d')!;
    const total = fixed ?? now - this.start;
    const loop = Math.floor(total / END);
    const t = total % END;
    const tall = h > w;
    const ground = h * (tall ? 0.9 : 0.84);
    const u = Math.min(h * 0.0125, w * (tall ? 0.017 : 0.011));
    // En un celular tumbado los botones ocupan media pantalla: el jugador corre más a la derecha.
    const at = w * (tall ? 0.4 : w > h * 1.9 ? 0.68 : 0.58);
    const speed = u * 72;
    // Tras el tiro la cámara frena con él.
    const run = t < SHOT ? t : SHOT + (1 - Math.exp(-(t - SHOT) * 3)) / 3;
    const cam = run * speed;
    const gate = TUNNEL * speed;
    const place = (world: number) => at + world - cam;
    const edge = place(gate);

    ctx.save();
    if (edge > 0) this.street(ctx, w, h, ground, u, cam);
    if (edge < w) {
      ctx.save();
      ctx.beginPath(); ctx.rect(Math.max(0, edge), 0, w, h); ctx.clip();
      this.stadium(ctx, w, h, ground, u, cam, t, CLUBS[loop % CLUBS.length]!);
      ctx.restore();
    }
    const goalX = place(SHOT * speed + u * 50);
    if (t > TUNNEL) this.goal(ctx, goalX, ground, u, t);

    // Un rival que se come el amago.
    const rival = place(DODGE * speed + u * 6) - (t - DODGE) * u * 22;
    if (rival > -u * 20 && rival < w + u * 20 && t > TUNNEL + 0.3) {
      const beaten = t > DODGE - 0.05;
      this.player(ctx, rival, ground - u * 3, u * 0.96, { primary: '#2b3346', secondary: '#e9e4d2', pattern: 'liso', text: '#ffffff' }, t, { action: beaten ? 'barrida' : 'libre', jersey: 4, skin: 4, left: true, speed: beaten ? 0 : 5 });
    }
    const kit = t < TUNNEL ? STREET : CLUBS[loop % CLUBS.length]!;
    const partying = t > GOAL + 0.35;
    const dodge = Math.abs(t - DODGE) < 0.28;
    const kick = t > SHOT - 0.02 && t < SHOT + 0.2;
    this.player(ctx, at, ground, u, kit, t, { action: partying ? 'celebra' : dodge ? 'regate' : kick ? 'tiro' : 'libre', lock: kick ? SHOT + 0.2 - t : 0.2, jersey: 9, skin: loop % 5, speed: t < SHOT ? 7 : 0, dance: CELEBRATION_ORDER[(loop * 4 + 3) % CELEBRATION_ORDER.length]! });
    this.ball(ctx, t, at, goalX, ground, u);
    if (edge > -u * 40 && edge < w + u * 40) this.tunnel(ctx, edge, h, ground, u);
    if (t > GOAL) this.party(ctx, w, h, t - GOAL, u, kit);
    // Entra y sale en negro para cerrar el bucle.
    const dark = Math.max(1 - t / 0.5, (t - END + 0.6) / 0.6);
    if (dark > 0 && fixed === undefined) { ctx.fillStyle = `rgba(8,14,18,${clamp01(dark)})`; ctx.fillRect(0, 0, w, h); }
    ctx.restore();
  }

  private player(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, kit: KitColors, t: number, o: { action: MatchPlayer['action']; jersey: number; skin: number; speed: number; lock?: number; left?: boolean; dance?: Celebration }): void {
    const p: MatchPlayer = {
      id: o.left ? 'rival' : 'user', name: '', side: 'local', position: 'DC', jersey: o.jersey, skill: {} as MatchPlayer['skill'], look: { skin: o.skin, hair: o.left ? 0 : 3, hairColor: 0 }, slot: { x: 0, y: 0 }, pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 },
      facing: o.left ? Math.PI : 0, intent: 'usuario', ...(o.dance ? { celebration: o.dance } : {}), action: o.action, actionLock: o.lock ?? 0.2, touchLock: 0, think: 0, goals: 0, assists: 0, enteredAt: 0, energy: 100, yellow: false, sentOff: false, rating: 6,
    };
    drawPlayer(ctx, x, y, u, p, kit, { stride: t * 13, speed: o.speed, time: t }, false);
  }

  private ball(ctx: CanvasRenderingContext2D, t: number, at: number, goalX: number, ground: number, u: number): void {
    let x = at + u * (7 + Math.abs(Math.sin(t * 6.5)) * 4);
    let y = ground - u * 1.6;
    if (Math.abs(t - DODGE) < 0.35) y -= Math.cos((t - DODGE) / 0.35 * Math.PI / 2) * u * 12; // sombrero
    if (t > SHOT) {
      const k = clamp01((t - SHOT) / (GOAL - SHOT));
      const drop = clamp01((t - GOAL) / 0.5);
      x = at + u * 8 + (goalX + u * 12 - at - u * 8) * k;
      y = ground - u * 1.6 - Math.sin(k * 2.1) * u * 21 * (1 - drop * drop);
      if (k < 1) for (let i = 1; i < 7; i++) { ctx.fillStyle = `rgba(255,255,255,${0.32 - i * 0.045})`; ctx.beginPath(); ctx.arc(x - i * u * 3.4, y + i * u * 0.9, u * (1.5 - i * 0.12), 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, u * 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#fbfbf5'; ctx.beginPath(); ctx.arc(x, y, u * 1.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#262a33';
    for (let i = 0; i < 3; i++) { const a = t * 14 + i * 2.1; ctx.beginPath(); ctx.arc(x + Math.cos(a) * u * 0.9, y + Math.sin(a) * u * 0.9, u * 0.42, 0, 7); ctx.fill(); }
  }

  private street(ctx: CanvasRenderingContext2D, w: number, h: number, ground: number, u: number, cam: number): void {
    const sky = ctx.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, '#2b2a55'); sky.addColorStop(0.5, '#c65a5a'); sky.addColorStop(1, '#ffc27a');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffe3a3'; ctx.beginPath(); ctx.arc(w * 0.8, ground - u * 34, u * 9, 0, 7); ctx.fill();
    const row = (depth: number, size: number, tall: number, color: string, lit: string) => {
      const step = u * size;
      const from = Math.floor(cam * depth / step);
      for (let i = from; i * step - cam * depth < w; i++) {
        const x = i * step - cam * depth;
        const top = ground - u * (tall * (0.55 + noise(i + size) * 0.6));
        ctx.fillStyle = color; ctx.fillRect(x, top, step * 0.96, ground - top);
        for (let k = 0; k < 6; k++) if (noise(i * 9 + k) > 0.45) { ctx.fillStyle = lit; ctx.fillRect(x + step * (0.16 + (k % 3) * 0.26), top + u * (4 + Math.floor(k / 3) * 8), step * 0.13, u * 4); }
      }
    };
    row(0.12, 24, 52, '#5a3558', '#ffcf7a55'); row(0.35, 30, 34, '#3d2745', '#ffd88a');
    // Cuerda con ropa y valla de la cancha.
    ctx.strokeStyle = '#2a1b30'; ctx.lineWidth = u * 0.4;
    const gap = u * 9;
    for (let i = Math.floor(cam * 0.8 / gap); i * gap - cam * 0.8 < w; i++) { const x = i * gap - cam * 0.8; ctx.beginPath(); ctx.moveTo(x, ground - u * 5); ctx.lineTo(x, ground - u * 19); ctx.moveTo(x, ground - u * 19); ctx.lineTo(x + gap, ground - u * 7); ctx.moveTo(x, ground - u * 7); ctx.lineTo(x + gap, ground - u * 19); ctx.stroke(); }
    ctx.fillStyle = '#6d7f8c'; ctx.fillRect(0, ground - u * 5, w, h);
    ctx.fillStyle = '#5d6f7c'; ctx.fillRect(0, ground - u * 5, w, u * 1.2);
    for (let i = Math.floor(cam / (u * 40)); i * u * 40 - cam < w; i++) { ctx.fillStyle = '#f3ecd966'; ctx.fillRect(i * u * 40 - cam, ground + u * 3, u * 18, u * 0.9); }
  }

  private stadium(ctx: CanvasRenderingContext2D, w: number, h: number, ground: number, u: number, cam: number, t: number, kit: KitColors): void {
    const sky = ctx.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, '#060b1c'); sky.addColorStop(1, '#1d3a5c');
    // Lo de abajo lo tapa la grada.
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, Math.max(0, ground - u * 46));
    const party = t > GOAL ? 1 : 0;
    const seat = u * 3.1;
    const shift = cam * 0.4;
    const from = Math.floor(shift / seat);
    const top = ground - u * 47;
    ctx.fillStyle = '#101a2e'; ctx.fillRect(0, top, w, ground - top);
    const colors = [kit.primary, kit.secondary, '#f3ecd9', '#39465e', '#26324a'];
    for (let r = 0; r < 11; r++) for (let i = from; i * seat - shift < w; i++) {
      const id = i * 13 + r * 71;
      if (noise(id) < 0.12) continue;
      const jump = Math.max(0, Math.sin(t * (party ? 13 : 5) + noise(id) * 6)) * u * (party ? 1.7 : 0.35);
      const x = i * seat - shift + (r % 2) * seat * 0.5;
      const y = top + u * 3 + r * u * 3.1 - jump;
      ctx.fillStyle = colors[Math.floor(noise(id + 5) * colors.length)]!; ctx.fillRect(x, y + u, u * 2, u * 2);
      ctx.fillStyle = noise(id + 9) > 0.5 ? '#e8b48a' : '#7c4a2a'; ctx.fillRect(x + u * 0.4, y, u * 1.2, u * 1.1);
      if (noise(id + Math.floor(t * 7)) > 0.9965) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - u * 0.3, y - u * 0.6, u * 2.2, u * 2.2); }
    }
    // Vallas y focos.
    for (let i = Math.floor(cam * 0.7 / (u * 34)); i * u * 34 - cam * 0.7 < w; i++) { ctx.fillStyle = i % 2 ? kit.primary : '#c8f04b'; ctx.fillRect(i * u * 34 - cam * 0.7, ground - u * 11, u * 33.4, u * 5.4); }
    ctx.globalCompositeOperation = 'lighter';
    for (const [k, s] of [[0.52, 1], [0.92, -1]] as const) {
      const x = w * k;
      const beam = ctx.createLinearGradient(x, 0, x, ground);
      beam.addColorStop(0, 'rgba(200,225,255,.26)'); beam.addColorStop(1, 'rgba(200,225,255,0)');
      const sway = Math.sin(t * 0.9 + k * 9) * u * 14;
      ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(x - u * 3, 0); ctx.lineTo(x + u * 3, 0); ctx.lineTo(x + s * u * 26 + sway + u * 22, ground); ctx.lineTo(x + s * u * 26 + sway - u * 22, ground); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#2c7a3f'; ctx.fillRect(0, ground - u * 5.6, w, h);
    const band = u * 26;
    for (let i = Math.floor(cam / band); i * band - cam < w; i++) if (i % 2) { ctx.fillStyle = '#338a48'; ctx.fillRect(i * band - cam, ground - u * 5.6, band, h); }
    ctx.fillStyle = '#eaf3e4'; ctx.fillRect(0, ground - u * 5.6, w, u * 0.7);
  }

  private tunnel(ctx: CanvasRenderingContext2D, x: number, h: number, ground: number, u: number): void {
    // Un pilar pasa por delante: al otro lado, la camiseta ya es otra.
    const wide = u * 16;
    ctx.fillStyle = INK; ctx.fillRect(x - wide, 0, wide * 2, h);
    ctx.fillStyle = '#1b2a30'; ctx.fillRect(x - wide + u, 0, wide * 2 - u * 2, h);
    ctx.fillStyle = '#c8f04b'; ctx.fillRect(x - wide + u * 3, ground - u * 34, wide * 2 - u * 6, u * 1.2);
    ctx.font = `italic 800 ${u * 8}px Bahnschrift, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('AL', x, ground - u * 23); ctx.fillText('CAMPO', x, ground - u * 14, wide * 1.7);
  }

  private goal(ctx: CanvasRenderingContext2D, x: number, ground: number, u: number, t: number): void {
    if (x > ctx.canvas.width + u * 6) return;
    const hit = t > GOAL ? Math.exp(-(t - GOAL) * 4) * Math.cos((t - GOAL) * 22) * u * 5 : 0;
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = u * 0.28;
    for (let i = 0; i <= 7; i++) {
      const k = i / 7;
      ctx.beginPath(); ctx.moveTo(x + u * 17 * k, ground - u * 31); ctx.quadraticCurveTo(x + u * 17 * k + hit, ground - u * 16, x + u * 17 * k, ground - u * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, ground - u * (31 - 29 * k)); ctx.quadraticCurveTo(x + u * 9 + hit, ground - u * (31 - 29 * k), x + u * 17, ground - u * (31 - 29 * k)); ctx.stroke();
    }
    ctx.fillStyle = INK; ctx.fillRect(x - u * 1.4, ground - u * 33.4, u * 20, u * 2.8); ctx.fillRect(x - u * 1.4, ground - u * 33, u * 2.8, u * 34);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - u * 0.9, ground - u * 32.9, u * 19, u * 1.8); ctx.fillRect(x - u * 0.9, ground - u * 32.5, u * 1.8, u * 33);
  }

  private party(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, u: number, kit: KitColors): void {
    if (t < 0.35) { ctx.fillStyle = `rgba(255,255,255,${(0.35 - t) * 1.3})`; ctx.fillRect(0, 0, w, h); }
    const colors = [kit.primary, kit.secondary, '#ffd166', '#c8f04b'];
    ctx.globalAlpha = ease(Math.min(t * 3, 1));
    for (let i = 0; i < 90; i++) {
      const y = ((noise(i) * 1.2 - 1.1 + t * (0.26 + noise(i + 40) * 0.22)) * h);
      if (y < 0) continue;
      ctx.fillStyle = colors[i % 4]!;
      ctx.fillRect(noise(i + 80) * w + Math.sin(t * 3 + i) * u * 4, y, u * (0.5 + Math.abs(Math.sin(t * 6 + i)) * 1.1), u * 1.6);
    }
    ctx.globalAlpha = 1;
  }
}
