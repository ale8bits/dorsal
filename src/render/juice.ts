import type { MatchPlayer, MatchState, Vec2 } from '../types/index.ts';
import type { Camera } from './camera.ts';

type Ctx = CanvasRenderingContext2D;
interface Mark { x: number; y: number; life: number; max: number; color: string; size: number; inward: boolean }
interface Spark { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number }
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export type Charge = { kind: 'pase' | 'elevado' | 'tiro'; k: number };
export const CHARGE_COLOR = { pase: '#c8f04b', elevado: '#6cc4ff', tiro: '#ff9d3c' } as const;

/** Lo que hace que cada gesto se note: aros, chispas y el rebote de los muñecos. Solo dibuja. */
export class Juice {
  private marks: Mark[] = [];
  private sparks: Spark[] = [];
  private readonly squash = new Map<string, number>();
  private trail: { x: number; y: number; z: number }[] = [];
  private spin = 0;
  /** Ángulo de la flecha, suavizado. */
  private arrow = 0;
  private controlled: string | null = null;
  private owner: string | null = null;
  /** Color de la estela del último golpeo. */
  private tint = '255,250,235';

  reset(): void { this.marks = []; this.sparks = []; this.trail = []; this.squash.clear(); this.controlled = this.owner = null; }

  /** Aro en el césped; hacia dentro llama la atención sobre quien está en el centro. */
  mark(x: number, y: number, color: string, size = 2.2, inward = false): void { this.marks.push({ x, y, color, size, inward, life: 0.42, max: 0.42 }); }
  /** Golpeo de una persona: de qué botón vino y con cuánta barra. */
  kick(b: { x: number; y: number }, kind: Charge['kind'], k: number): void {
    this.tint = kind === 'tiro' ? '255,170,70' : kind === 'elevado' ? '140,210,255' : '205,245,95';
    this.mark(b.x, b.y, CHARGE_COLOR[kind], 1.4 + k * 2.2);
  }

  /** Mira qué ha cambiado desde el fotograma anterior. */
  watch(s: MatchState, dt: number): void {
    const find = (id: string | null) => s.players.find((p) => p.id === id);
    if (s.controlledPlayerId !== this.controlled) {
      const now = find(s.controlledPlayerId);
      if (now && this.controlled !== null && s.phase === 'en-juego') this.mark(now.pos.x, now.pos.y, '#c8f04b', 3.4, true);
      this.controlled = s.controlledPlayerId;
    }
    if (s.ballOwnerId !== this.owner) {
      const now = find(s.ballOwnerId);
      if (this.owner) this.squash.set(this.owner, 0.22);
      if (now && s.phase === 'en-juego') { this.squash.set(now.id, 0.3); this.mark(now.pos.x, now.pos.y, 'rgba(255,255,255,.8)', 1.5); }
      if (s.ballOwnerId) this.tint = '255,250,235';
      this.owner = s.ballOwnerId;
    }
    for (const [id, left] of this.squash) if (left - dt <= 0) this.squash.delete(id); else this.squash.set(id, left - dt);
    this.marks = this.marks.filter((m) => (m.life -= dt) > 0);
    const b = s.ball;
    const speed = Math.hypot(b.vx, b.vy);
    if (!calm && dt > 0 && s.shot && speed > 25 && this.sparks.length < 40) {
      for (let i = 0; i < 2; i++) this.sparks.push({ x: b.x, y: b.y, z: b.z + 0.2, vx: b.vx * 0.12 + (Math.random() - 0.5) * 4, vy: b.vy * 0.12 + (Math.random() - 0.5) * 4, vz: Math.random() * 3, life: 0.35 });
    }
    this.sparks = this.sparks.filter((p) => (p.life -= dt) > 0);
    for (const p of this.sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= 9 * dt; }
  }

  /** Estirón y rebote al tocar el balón: ancho y alto del muñeco. */
  stretch(id: string): [number, number] {
    const left = this.squash.get(id);
    if (!left || calm) return [1, 1];
    const k = Math.sin(left * 21) * left * 0.55;
    return [1 + k, 1 - k];
  }

  /** Aros y luz del jugador que llevas; va bajo los muñecos. */
  ground(ctx: Ctx, cam: Camera, me: MatchPlayer | undefined, time: number, pointing: Vec2 | null, dt: number): void {
    for (const m of this.marks) {
      const q = cam.project(m.x, m.y);
      const t = Math.max(0, 1 - m.life / m.max);
      const r = m.size * cam.scaleAt(m.y) * (m.inward ? 1.15 - t * 0.85 : 0.25 + t * 0.8);
      ctx.globalAlpha = (1 - t) * 0.9;
      ctx.strokeStyle = m.color;
      ctx.lineWidth = Math.max(1.5, cam.zoom * 0.17 * (1 - t * 0.6));
      ctx.beginPath(); ctx.ellipse(q.x, q.y, r, r * 0.5, 0, 0, 6.3); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (!me) return;
    const q = cam.project(me.pos.x, me.pos.y);
    const k = cam.scaleAt(me.pos.y);
    const pulse = calm ? 1 : 1 + Math.sin(time * 5) * 0.05;
    ctx.fillStyle = 'rgba(200,240,75,.16)';
    ctx.beginPath(); ctx.ellipse(q.x, q.y, k * 1.35 * pulse, k * 0.68 * pulse, 0, 0, 6.3); ctx.fill();
    if (!pointing) return;
    // Punta de flecha blanca, tumbada en el césped: hacia donde apunta la palanca.
    const want = Math.hypot(pointing.x, pointing.y) > 0.2 ? Math.atan2(pointing.y, pointing.x) : me.facing;
    this.arrow += Math.atan2(Math.sin(want - this.arrow), Math.cos(want - this.arrow)) * (1 - Math.exp(-dt * 22));
    const [c, d] = [Math.cos(this.arrow), Math.sin(this.arrow)];
    const far = cam.project(me.pos.x + c * 2.4, me.pos.y + d * 2.4);
    // Las dos alas se abren en pantalla, no en el campo: en diagonal la punta no se deforma.
    const size = Math.hypot(far.x - q.x, far.y - q.y) || 1;
    const [ux, uy] = [(far.x - q.x) / size, (far.y - q.y) / size];
    const wing = (side: number) => ({ x: far.x - ux * k * 0.5 - uy * side * k * 0.48, y: far.y - uy * k * 0.5 + ux * side * k * 0.48 });
    const [left, tip, right] = [wing(1), far, wing(-1)];
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const [color, width, drop] of [['rgba(8,20,14,.35)', 0.3, 0.07], ['#ffffff', 0.24, 0]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(3, k * width);
      ctx.beginPath(); ctx.moveTo(left.x, left.y + k * drop); ctx.lineTo(tip.x, tip.y + k * drop); ctx.lineTo(right.x, right.y + k * drop); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  /** Olvida la estela: el balón ha dejado de rodar suelto. */
  drop(): void { this.trail = []; }

  /** Balón con estela del color del golpeo; se estira cuando va rápido. */
  ball(ctx: Ctx, cam: Camera, s: MatchState, dt: number): void {
    const b = s.ball;
    const speed = Math.hypot(b.vx, b.vy);
    const k = cam.scaleAt(b.y);
    const ground = cam.project(b.x, b.y);
    const at = cam.project(b.x, b.y, b.z + 0.22);
    const r = Math.max(4.5, k * 0.235);
    // La sombra crece y se aclara con la altura.
    ctx.fillStyle = `rgba(8,16,12,${Math.max(0.12, 0.42 - b.z * 0.05)})`;
    ctx.beginPath(); ctx.ellipse(ground.x, ground.y, r * (1.05 + b.z * 0.12), r * (0.5 + b.z * 0.05), 0, 0, 6.3); ctx.fill();
    if (dt > 0) {
      if (speed > 12 && !s.ballOwnerId) this.trail.push({ x: b.x, y: b.y, z: b.z }); else this.trail.splice(0, 2);
      if (this.trail.length > 8 + speed * 0.4) this.trail.shift();
    }
    const hot = s.shot ? Math.min(1, Math.max(0, (speed - 18) / 14)) : 0;
    ctx.lineCap = 'round';
    for (let i = 1; i < this.trail.length; i++) {
      const [f, t] = [this.trail[i - 1]!, this.trail[i]!];
      const [p, q] = [cam.project(f.x, f.y, f.z + 0.22), cam.project(t.x, t.y, t.z + 0.22)];
      const n = i / this.trail.length;
      ctx.strokeStyle = hot > 0.1 ? `rgba(255,${Math.round(225 - hot * 110 * (1.3 - n))},${Math.round(150 - hot * 100)},${n * (0.35 + hot * 0.45)})` : `rgba(${this.tint},${n * 0.45})`;
      ctx.lineWidth = r * (1.7 + hot * 0.7) * n;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    for (const p of this.sparks) {
      const q = cam.project(p.x, p.y, p.z);
      ctx.globalAlpha = Math.min(1, p.life * 4);
      ctx.fillStyle = p.life > 0.2 ? '#ffe08a' : '#ff7a3c';
      const w = cam.zoom * 0.11;
      ctx.fillRect(q.x - w / 2, q.y - w / 2, w, w);
    }
    ctx.globalAlpha = 1;
    this.spin += speed * dt * 2.2;
    const long = calm || s.ballOwnerId ? 0 : Math.min(0.3, speed / 100);
    ctx.save();
    ctx.translate(at.x, at.y);
    const way = Math.atan2(b.vy * 0.55 - b.vz, b.vx);
    ctx.rotate(way); ctx.scale(1 + long, 1 - long * 0.6); ctx.rotate(-way);
    ctx.fillStyle = '#14161b';
    ctx.beginPath(); ctx.arc(0, 0, r + 1.8, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#fbfbf5';
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#262a33';
    for (let i = 0; i < 3; i++) { const a = this.spin + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.26, 0, 6.3); ctx.fill(); }
    ctx.fillStyle = 'rgba(20,30,50,.18)';
    ctx.beginPath(); ctx.arc(0, 0, r, 0.3, 2.84); ctx.fill();
    ctx.restore();
  }
}

/** Barra de fuerza bajo el jugador: el tramo claro es el que sale mejor. */
export function drawCharge(ctx: Ctx, cam: Camera, me: MatchPlayer, c: Charge, sweet: readonly [number, number] | null): void {
  const q = cam.project(me.pos.x, me.pos.y);
  const u = cam.scaleAt(me.pos.y) * 0.118;
  const w = u * 20, h = u * 2.6;
  const x = q.x - w / 2, y = q.y + u * 4;
  const bar = (left: number, wide: number, top: number, high: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(left, top, Math.max(0, wide), high, high / 2); ctx.fill(); };
  bar(x - u * 0.7, w + u * 1.4, y - u * 0.7, h + u * 1.4, '#0c1814e6');
  if (sweet) bar(x + w * sweet[0], w * (sweet[1] - sweet[0]), y, h, '#ffffff52');
  const enough = !sweet || c.k >= sweet[0];
  bar(x, w * c.k, y + h * 0.18, h * 0.64, c.k > 0.97 && c.kind === 'tiro' ? '#ff5a3c' : enough ? CHARGE_COLOR[c.kind] : '#ffd166');
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w * c.k - u * 0.35, y - u * 0.3, u * 0.7, h + u * 0.6);
}

/** Mira del córner: el arco que hará el balón y dónde va a caer. */
export function drawAim(ctx: Ctx, cam: Camera, from: Vec2, to: Vec2, time: number): void {
  const n = 18;
  const flow = calm ? 0 : (time * 1.1) % 1;
  ctx.fillStyle = '#fff';
  for (let i = 0; i < n; i++) {
    const t = (i + flow) / n;
    const q = cam.project(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, Math.sin(t * Math.PI) * 6);
    ctx.globalAlpha = 0.25 + t * 0.65;
    ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.5, cam.zoom * 0.09), 0, 6.3); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const q = cam.project(to.x, to.y);
  const k = cam.scaleAt(to.y);
  const beat = calm ? 1 : 1 + Math.sin(time * 6) * 0.08;
  ctx.fillStyle = 'rgba(255,209,102,.24)';
  ctx.beginPath(); ctx.ellipse(q.x, q.y, k * 1.7 * beat, k * 0.85 * beat, 0, 0, 6.3); ctx.fill();
  for (const [color, width] of [['#10201c', 0.24], ['#ffd166', 0.13]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, k * width);
    ctx.beginPath(); ctx.ellipse(q.x, q.y, k * 1.7 * beat, k * 0.85 * beat, 0, 0, 6.3); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(q.x - k * 0.6, q.y); ctx.lineTo(q.x + k * 0.6, q.y); ctx.moveTo(q.x, q.y - k * 0.3); ctx.lineTo(q.x, q.y + k * 0.3);
    ctx.stroke();
  }
  const top = q.y - k * (3.3 + (calm ? 0 : Math.sin(time * 6) * 0.2));
  ctx.beginPath(); ctx.moveTo(q.x - k * 0.55, top); ctx.lineTo(q.x + k * 0.55, top); ctx.lineTo(q.x, top + k * 0.7); ctx.closePath();
  ctx.lineWidth = Math.max(3, k * 0.2); ctx.lineJoin = 'round'; ctx.strokeStyle = '#10201c'; ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.fill();
}

/** Fuera de juego: franja entre la línea del último defensa (azul) y la del adelantado (roja), con la distancia. */
export function drawOffside(ctx: Ctx, cam: Camera, half: number, o: { x: number; at: Vec2; label: string; k: number }): void {
  const reach = half * o.k;
  const [a, b, c, d] = [cam.project(o.x, o.at.y - reach), cam.project(o.x, o.at.y + reach), cam.project(o.at.x, o.at.y + reach), cam.project(o.at.x, o.at.y - reach)];
  ctx.fillStyle = 'rgba(255,72,58,.26)';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.fill();
  for (const [p, q, color] of [[a, b, '#38b6ff'], [d, c, '#ff483a']] as const) {
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(3, cam.zoom * 0.09);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
  }
  const at = cam.project((o.x + o.at.x) / 2, o.at.y + 1.5);
  const size = Math.max(20, cam.width * 0.026);
  ctx.globalAlpha = o.k;
  ctx.font = `800 ${size}px Bahnschrift, Arial, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(o.label).width + size;
  ctx.fillStyle = '#10201c'; ctx.beginPath(); ctx.roundRect(at.x - w / 2, at.y, w, size * 1.5, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(o.label, at.x, at.y + size * 0.8);
  ctx.globalAlpha = 1;
}
