import { Touches } from './names.ts';
import { surname } from '../config/names.ts';
import { BALANCE_CONFIG } from '../config/balance.ts';
import type { KitColors, MatchPlayer, MatchState, MatchVisuals } from '../types/index.ts';
import { Camera } from './camera.ts';
import { drawGoal, drawPitch } from './pitch.ts';
import { drawAim, drawCharge, drawOffside, Juice, type Charge } from './juice.ts';
import { drawPlayer } from './player.ts';
import { lean } from './dive.ts';
import { drawSupport } from './support.ts';
import { Gait, spriteEdge } from './gait.ts';
import { drawHalf } from './training.ts';
import { drawLight, SHADOWS, Stadium } from './stadium.ts';

/** Quien arbitra viste de negro y amarillo. */
const REFEREE: KitColors = { primary: '#16181f', secondary: '#0c0d12', pattern: 'liso', text: '#ffd400' };
interface Call { x: number; at: { x: number; y: number }; label: string; k: number; who: string; last: string | null; dir: number }
interface Ring { x: number; y: number; z: number; life: number; size: number; color: string }
interface Particle { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; color: string; size: number }
const calm = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** La red se infla de golpe, oscila y se queda algo hundida. */
const netWave = (t: number): number => t < 0.08 ? t / 0.08 : 0.25 + 0.75 * Math.exp(-(t - 0.08) * 2.6) * Math.cos((t - 0.08) * 11);

/** Dibuja un MatchState. Solo lee: nada de lo que ocurre aquí afecta al partido. */
const SHOT_SWEET = BALANCE_CONFIG.match.shot.human.sweet;
const { fadeOut, black, fadeIn, hold } = BALANCE_CONFIG.match.setPiece;
/** Cuánto negro toca en un saque: cierra, coloca y abre. */
export function setPieceFade(s: MatchState): number {
  if (s.phase !== 'balon-parado') return 0;
  const t = Math.max(0, s.phaseTimer - hold);
  const k = t > fadeIn + black ? 1 - (t - fadeIn - black) / fadeOut : t > fadeIn ? 1 : t / fadeIn;
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
}

export class Scene {
  readonly camera = new Camera();
  private readonly stadium = new Stadium();
  private readonly ctx: CanvasRenderingContext2D;
  private readonly gait = new Gait();
  private particles: Particle[] = [];
  readonly juice = new Juice();
  private time = 0;
  private flash = 0;
  private lastGoals = 0;
  private rings: Ring[] = [];
  private netHit: number | null = null;
  private ghosts: { x: number; y: number; life: number; player: MatchPlayer }[] = [];
  /** Ánimo de la grada al que se tiende, 0–1. */
  cheer = 0;
  private crowd = 0;
  /** La grada y el clima no se paran con las pausas de impacto. */
  private clockTime = 0;
  captainId: string | null = null;
  /** Zona que te pide el DT; null si ya estás en ella. */
  zone: { x: number; y: number } | null = null;
  /** Tarjetas que el árbitro aún no ha enseñado: no se marcan. */
  secret: ReadonlySet<string> = new Set();
  /** Línea del fuera de juego; roja si estás adelantado. */
  offside: { x: number; off: boolean } | null = null;
  /** Repetición del fuera de juego: línea del defensa, y la de quien estaba adelantado. */
  offsideCall: Call | null = null;
  private edges: { key: string; at: Map<string, number> } = { key: '', at: new Map() };
  /** Está pasando una escena: los gestos se mueven aunque el partido esté parado. */
  acting = false;
  /** A quién pasarías con el botón de cambiar. */
  nextId: string | null = null;
  /** Hacia dónde empujas la palanca; quieta, la flecha sigue la mirada del jugador. */
  pointing: { x: number; y: number } = { x: 0, y: 0 };
  zoneColor = 'rgba(255,255,255,.6)';

  private readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('El navegador no permite dibujar en canvas');
    this.ctx = ctx;
  }

  resize(width: number, height: number, ratio: number, thumbs = false): void {
    // Tope de resolución: mantiene 60 FPS en pantallas 4K.
    const k = Math.min(ratio, 1920 / Math.max(1, width));
    this.canvas.width = Math.round(width * k);
    this.canvas.height = Math.round(height * k);
    this.camera.width = this.canvas.width;
    this.camera.height = this.canvas.height;
    this.camera.frame(width, thumbs);
  }
  reset(): void { this.particles = []; this.juice.reset(); this.rings = []; this.ghosts = []; this.lastGoals = 0; this.camera.x = this.camera.y = 0; }

  /** Golpeo: césped que salta hacia atrás y, si va fuerte, una onda en el punto de contacto. */
  impact(s: MatchState, power: number): void {
    const b = s.ball;
    const n = Math.round(4 + power * 16);
    const colors = s.pitch.surface === 'cemento' ? ['#dccdb4', '#b9ab95'] : s.pitch.surface === 'cesped-mojado' ? ['#bfe3ee', '#4fae5b'] : ['#5cb85f', '#2f7a3a', '#8a6b3c'];
    const a = Math.atan2(b.vy, b.vx) + Math.PI;
    for (let i = 0; i < n; i++) {
      const t = a + (Math.random() - 0.5) * 1.5;
      const v = (1.5 + Math.random() * 4) * (0.5 + power);
      this.particles.push({ x: b.x, y: b.y, z: 0.1, vx: Math.cos(t) * v, vy: Math.sin(t) * v, vz: 1.5 + Math.random() * 4 * power, life: 0.55, max: 0.55, color: colors[i % colors.length]!, size: 0.1 + Math.random() * 0.1 });
    }
    if (power > 0.45) this.rings.push({ x: b.x, y: b.y, z: b.z + 0.2, life: 0.28, size: 0.8 + power * 1.8, color: '#fff6dd' });
    if (!calm && power > 0.7) this.camera.shake = Math.max(this.camera.shake, power * 0.35);
  }
  /** Chispazo de choque: entradas, paradas y postes. */
  clash(x: number, y: number, z: number, color: string, size = 1.4): void {
    this.rings.push({ x, y, z, life: 0.3, size, color });
    for (let i = 0; i < 10; i++) { const t = i / 10 * 6.3; this.particles.push({ x, y, z, vx: Math.cos(t) * 5, vy: Math.sin(t) * 4, vz: Math.random() * 3, life: 0.3, max: 0.3, color, size: 0.13 }); }
  }

  /** Botón que estás cargando y cuánto, 0–1. */
  charge: Charge | null = null;
  /** Fundido a negro que pide quien dirige la escena, 0–1. */
  fade = 0;

  /** `view`: segundos reales para la cámara; `dt` puede ir más lento o parado. */
  draw(state: MatchState, v: MatchVisuals, dt: number, view = dt): void {
    let s = state;
    const { ctx, camera: cam } = this;
    this.time += dt;
    this.gait.begin(s, dt, this.acting, this.offsideCall !== null);
    const dark = Math.max(this.fade, setPieceFade(s));
    // Con la pantalla en negro la cámara salta a su sitio.
    cam.follow(s.ball, { x: s.ball.vx, y: s.ball.vy }, s.pitch.length / 2, s.pitch.width / 2, dark > 0.97 ? 9 : view, v.stadium === 'barrio', s.players.find((p) => p.id === s.controlledPlayerId)?.pos ?? null);
    this.crowd += (this.cheer - this.crowd) * (1 - Math.exp(-view * 2.5));
    this.clockTime += view;
    this.stadium.draw(ctx, cam, s, v, { cheer: this.crowd, time: this.clockTime });
    drawSupport(ctx, cam, s, v, this.crowd, this.clockTime);
    drawPitch(ctx, cam, s, v);
    drawHalf(ctx, cam, s, v);
    drawLight(ctx, cam, v);
    this.effects(s, v, dt);
    let call = this.offsideCall;
    if (call) { const c = this.onEdge(s, v, call); call = c.call; s = { ...s, players: s.players.map((p) => (p.id === c.call.last ? { ...p, pos: { x: p.pos.x + c.shift, y: p.pos.y } } : p)) }; }

    // Un balón que pega por fuera también la hace temblar.
    if (s.phase !== 'gol' && Math.abs(s.ball.x) > s.pitch.length / 2 && Math.abs(s.ball.y) < s.pitch.goalWidth / 2 + 1.4 && s.ball.z < s.pitch.goalHeight + 0.4 && Math.hypot(s.ball.vx, s.ball.vy) > 4) this.netHit = this.time;
    const bulge = s.phase === 'gol' ? netWave(BALANCE_CONFIG.match.goalSeconds - s.phaseTimer) : this.netHit !== null && this.time - this.netHit < 2 ? netWave(this.time - this.netHit) * 0.45 : 0;
    const side = s.ball.x > 0 ? 1 : -1;
    for (const g of [-1, 1] as const) drawGoal(ctx, cam, s, g, 'red', g === side ? bulge : 0, this.time);
    this.shadows(s, v);
    this.juice.watch(s, dt);
    this.juice.ground(ctx, cam, s.players.find((p) => p.id === s.controlledPlayerId), this.time, s.cornerAim || (s.penalty && s.secondPlayerId) ? null : this.pointing, dt);
    if (call) drawOffside(ctx, cam, s.pitch.width / 2, call);
    this.markers(s);

    // De lejos a cerca: el orden por `y` resuelve quién tapa a quién.
    const items: { y: number; draw: () => void }[] = s.players.map((p) => ({ y: p.pos.y, draw: () => this.player(s, v, p, dt) }));
    // En las manos (portero o saque de banda), el balón se dibuja con él.
    if (s.players.some((p) => p.id === s.ballOwnerId && (p.hands || p.mood?.kind === 'banda'))) this.juice.drop();
    else items.push({ y: s.ball.y + 0.05, draw: () => this.juice.ball(ctx, cam, s, dt) });
    items.sort((a, b) => a.y - b.y);
    let front = false;
    for (const it of items) {
      if (!front && it.y > 0) { front = true; for (const g of [-1, 1] as const) drawGoal(ctx, cam, s, g, 'frente', 0); }
      it.draw();
    }
    if (!front) for (const g of [-1, 1] as const) drawGoal(ctx, cam, s, g, 'frente', 0);
    // La mira va por encima de todos: en un área llena no se puede perder de vista.
    if (!this.camera.focus) this.touches.draw(ctx, cam, s, dt, surname);
    if (s.cornerAim) drawAim(ctx, cam, s.ball, s.cornerAim, this.time);
    this.overlay(v, dt);
    if (dark > 0) { ctx.fillStyle = `rgba(5,8,12,${dark})`; ctx.fillRect(0, 0, cam.width, cam.height); }
  }

  private readonly touches = new Touches();
  private player(s: MatchState, v: MatchVisuals, p: MatchPlayer, dt: number): void {
    const pose = this.gait.pose(p, dt);
    if (p.dive && p.action === 'estirada') { pose.lean = lean(this.camera, p, p.dive); pose.speed = 0; }
    const at = this.camera.project(p.pos.x, p.pos.y);
    if (at.x < -80 || at.x > this.camera.width + 80) return;
    const u = this.camera.scaleAt(p.pos.y) * 0.118;
    if (at.y < -u * 12 || at.y > this.camera.height + u * 60) return;
    if (p.action === 'regate' && dt > 0) this.ghosts.push({ x: p.pos.x, y: p.pos.y, life: 0.22, player: { ...p } });
    const [wide, tall] = this.juice.stretch(p.id);
    const squashed = wide !== 1;
    if (squashed) { this.ctx.save(); this.ctx.translate(at.x, at.y); this.ctx.scale(wide, tall); this.ctx.translate(-at.x, -at.y); }
    drawPlayer(this.ctx, at.x, at.y, u, p, p.referee ? REFEREE : (p.position === 'POR' ? v.keepers : v.kits)[p.side], pose, p.id === this.captainId);
    if (squashed) this.ctx.restore();
    if (p.yellow && !this.secret.has(p.id)) { this.ctx.fillStyle = '#ffd23f'; this.ctx.fillRect(at.x + u * 4.6, at.y - u * 24, u * 1.6, u * 2.4); }
  }

  /** Las líneas, donde acaba el dibujo de cada jugador y no en el centro de sus pies. Cada postura abulta distinto: el defensa se arrima esos centímetros a la suya, y así lo que se ve son los metros que se señalaron. */
  private onEdge(s: MatchState, v: MatchVisuals, c: Call): { call: Call; shift: number } {
    const key = `${c.who}|${c.last}|${c.x}`;
    const edge = (id: string | null): number => {
      const p = s.players.find((o) => o.id === id);
      return p ? c.dir * spriteEdge(p, (p.position === 'POR' ? v.keepers : v.kits)[p.side], this.gait.pose(p, 0), c.dir) : 0;
    };
    if (this.edges.key !== key) this.edges = { key, at: new Map([['who', edge(c.who)], ['last', edge(c.last)]]) };
    const [who, last] = [this.edges.at.get('who')!, this.edges.at.get('last')!];
    return { call: { ...c, x: c.x + (c.last ? who : 0), at: { x: c.at.x + who, y: c.at.y } }, shift: (who - last) * c.k };
  }

  /** Sombras alargadas según la hora: una de sol, dos de focos. */
  private shadows(s: MatchState, v: MatchVisuals): void {
    const { ctx, camera: cam } = this;
    if (v.weather !== 'seco' && v.light !== 'noche') return;
    const casts = SHADOWS[v.light];
    ctx.lineCap = 'round';
    ctx.lineWidth = cam.zoom * 0.62;
    ctx.strokeStyle = `rgba(8,14,24,${casts.length > 1 ? 0.13 : 0.2})`;
    for (const [dx, dy] of casts) {
      ctx.beginPath();
      for (const p of s.players) {
        const [a, b] = [cam.project(p.pos.x + dx * 0.12, p.pos.y + dy * 0.12), cam.project(p.pos.x + dx, p.pos.y + dy)];
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  private markers(s: MatchState): void {
    const { ctx, camera: cam } = this;
    const user = s.players.find((p) => p.id === s.controlledPlayerId);
    const ring = (p: MatchPlayer, color: string, r: number, width: number) => {
      const q = cam.project(p.pos.x, p.pos.y);
      const k = cam.scaleAt(p.pos.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.ellipse(q.x, q.y, r * k, r * k * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      return q;
    };
    const second = s.players.find((p) => p.id === s.secondPlayerId);
    if (second) { ring(second, '#ff9d3c', 0.95, 3.5); this.tag(second, '#ff9d3c'); }
    if (!user) return;
    const next = s.players.find((p) => p.id === this.nextId);
    if (next && next !== user) {
      const n = cam.project(next.pos.x, next.pos.y);
      const h = cam.scaleAt(next.pos.y) * 0.118;
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.moveTo(n.x - h * 2.1, n.y - h * 29.6); ctx.lineTo(n.x + h * 2.1, n.y - h * 29.6); ctx.lineTo(n.x, n.y - h * 27); ctx.fill();
    }
    if (this.offside) {
      const [a, b] = [cam.project(this.offside.x, -s.pitch.width / 2), cam.project(this.offside.x, s.pitch.width / 2)];
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = this.offside.off ? '#ff6b4a' : 'rgba(255,255,255,.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (this.zone) {
      const z = cam.project(this.zone.x, this.zone.y);
      const k = cam.scaleAt(this.zone.y) * (1.9 + Math.sin(this.time * 3) * 0.12);
      ctx.setLineDash([9, 8]);
      ctx.strokeStyle = this.zoneColor;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(z.x, z.y, k, k * 0.5, 0, 0, 6.3); ctx.stroke();
      ctx.setLineDash([]);
    }
    const q = ring(user, '#c8f04b', 0.95, 3.5);
    const u = cam.scaleAt(user.pos.y) * 0.118;
    ctx.fillStyle = '#c8f04b';
    const y = q.y - u * (27 + Math.sin(this.time * 5));
    ctx.beginPath(); ctx.moveTo(q.x - u * 2, y - u * 2.4); ctx.lineTo(q.x + u * 2, y - u * 2.4); ctx.lineTo(q.x, y); ctx.fill();
    this.tag(user, '#ffffff');
    if (this.charge) drawCharge(ctx, cam, user, this.charge, this.charge.kind === 'tiro' ? [...SHOT_SWEET] as [number, number] : s.passTarget?.sweet ?? null);
  }

  /** El apellido de quien llevas, encima de la flecha. */
  private tag(p: MatchPlayer, color: string): void {
    const { ctx, camera: cam } = this;
    const at = cam.project(p.pos.x, p.pos.y);
    const u = cam.scaleAt(p.pos.y) * 0.118;
    const name = surname(p.name);
    ctx.save();
    ctx.font = `800 ${Math.max(12, Math.min(20, u * 5))}px Bahnschrift, Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineJoin = 'round';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,14,20,.85)'; ctx.fillStyle = color;
    ctx.strokeText(name, at.x, at.y - u * 30.6); ctx.fillText(name, at.x, at.y - u * 30.6);
    ctx.restore();
  }

  private effects(s: MatchState, v: MatchVisuals, dt: number): void {
    const goals = s.teams.local.goals + s.teams.visitante.goals;
    if (goals > this.lastGoals) {
      if (!calm) { this.flash = 1; this.camera.shake = 1; }
      const kit = v.kits[s.events.findLast((e) => e.type === 'gol')?.side ?? 'local'];
      for (let i = 0; i < 190; i++) {
        this.particles.push({ x: this.camera.x + (Math.random() - 0.5) * 44, y: this.camera.y + (Math.random() - 0.5) * 20, z: 3 + Math.random() * 14, vx: (Math.random() - 0.5) * 3, vy: 0, vz: -2 - Math.random() * 2, life: 4, max: 4, color: [kit.primary, kit.secondary, '#ffd166'][i % 3]!, size: 0.2 });
      }
    }
    this.lastGoals = goals;
    const dust = s.pitch.surface === 'cesped-mojado' ? 'rgba(200,230,240,.8)' : s.pitch.surface === 'cemento' ? 'rgba(220,205,180,.7)' : 'rgba(120,96,52,.75)';
    for (const p of s.players) {
      const speed = Math.hypot(p.vel.x, p.vel.y);
      const slide = p.action === 'barrida' || (p.dive != null && p.action === 'estirada' && p.dive.t > p.dive.air && p.dive.t < p.dive.air + 0.25);
      const turning = speed > 4 && Math.cos(Math.atan2(p.vel.y, p.vel.x) - p.facing) < 0.6;
      const dash = p.action === 'sprint' && speed > 6;
      if (dt > 0 && ((slide || turning) ? Math.random() < 0.55 : dash && Math.random() < 0.14)) this.particles.push({ x: p.pos.x, y: p.pos.y, z: 0.1, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, vz: 1 + Math.random(), life: 0.45, max: 0.45, color: dust, size: 0.16 });
    }
    this.particles = this.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt);
      if (p.max < 1) p.vz -= 12 * dt;
    }
    this.rings = this.rings.filter((r) => (r.life -= dt) > 0);
    this.ghosts = this.ghosts.filter((g) => (g.life -= dt) > 0);
    for (const g of this.ghosts) {
      const at = this.camera.project(g.x, g.y);
      this.ctx.globalAlpha = g.life;
      drawPlayer(this.ctx, at.x, at.y, this.camera.scaleAt(g.y) * 0.118, g.player, v.kits[g.player.side], { stride: 0, speed: 6, time: this.time }, false);
    }
    this.ctx.globalAlpha = 1;
  }

  private overlay(v: MatchVisuals, dt: number): void {
    const { ctx, camera: cam } = this;
    for (const p of this.particles) {
      const q = cam.project(p.x, p.y, p.z);
      ctx.globalAlpha = Math.min(1, p.life / p.max * 1.6);
      ctx.fillStyle = p.color;
      const r = p.size * cam.zoom;
      ctx.fillRect(q.x, q.y, r, r);
    }
    for (const g of this.rings) {
      const q = cam.project(g.x, g.y, g.z);
      const t = 1 - g.life / 0.3;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = g.color;
      ctx.lineWidth = Math.max(1, cam.zoom * 0.16 * (1 - t));
      ctx.beginPath(); ctx.ellipse(q.x, q.y, g.size * cam.zoom * (0.2 + t), g.size * cam.zoom * (0.2 + t) * 0.7, 0, 0, 6.3); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (cam.tension > 0.05) {
      const g = ctx.createRadialGradient(cam.width / 2, cam.height / 2, cam.height * 0.45, cam.width / 2, cam.height / 2, cam.width * 0.62);
      g.addColorStop(0, 'rgba(6,10,14,0)'); g.addColorStop(1, `rgba(6,10,14,${cam.tension * 0.42})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, cam.width, cam.height);
    }
    if (v.weather === 'nieve') {
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (let i = 0; i < 130; i++) {
        const depth = 1 + i % 3;
        const x = (i * 137.5 + Math.sin(this.clockTime * 0.9 + i) * 26 + this.clockTime * 22 * depth - cam.x * depth * 5) % cam.width;
        const y = (i * 71.3 + this.clockTime * 58 * depth) % cam.height;
        ctx.fillRect(x < 0 ? x + cam.width : x, y, depth * 1.5, depth * 1.5);
      }
    }
    if (v.weather === 'lluvia') {
      ctx.strokeStyle = 'rgba(200,225,240,.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 90; i++) {
        const x = (i * 137.5 + this.clockTime * 160) % cam.width;
        const y = (i * 71.3 + this.clockTime * 1100 + i * i) % cam.height;
        ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 16);
      }
      ctx.stroke();
    }
    this.flash = Math.max(0, this.flash - dt * 1.8);
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,250,225,${this.flash * 0.55})`; ctx.fillRect(0, 0, cam.width, cam.height); }
  }

  /** Minimapa: posiciones de todos sobre un campo en miniatura. */
  minimap(canvas: HTMLCanvasElement, s: MatchState, v: MatchVisuals): void {
    const c = canvas.getContext('2d');
    if (!c) return;
    const { width: w, height: h } = canvas;
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(10,12,23,.78)';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,.35)';
    c.strokeRect(3, 3, w - 6, h - 6);
    c.beginPath(); c.moveTo(w / 2, 3); c.lineTo(w / 2, h - 3); c.stroke();
    const at = (x: number, y: number): [number, number] => [w / 2 + x / s.pitch.length * (w - 8), h / 2 + y / s.pitch.width * (h - 8)];
    for (const p of s.players) {
      const [x, y] = at(p.pos.x, p.pos.y);
      const mine = p.id === s.controlledPlayerId;
      c.fillStyle = mine ? '#3be8c0' : v.kits[p.side].primary;
      c.strokeStyle = mine ? '#0a0c17' : 'rgba(0,0,0,.6)';
      c.beginPath(); c.arc(x, y, mine ? 5 : 3.4, 0, 7); c.fill(); c.stroke();
    }
    if (this.zone) { const [zx, zy] = at(this.zone.x, this.zone.y); c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(zx, zy, 6, 0, 7); c.stroke(); }
    c.fillStyle = '#fff';
    const [x, y] = at(s.ball.x, s.ball.y);
    c.fillRect(x - 2, y - 2, 4, 4);
  }
}
