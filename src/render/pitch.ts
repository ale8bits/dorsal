import type { MatchState, MatchVisuals, Vec2 } from '../types/index.ts';
import type { Camera } from './camera.ts';

type Ctx = CanvasRenderingContext2D;
const TURF = {
  cesped: ['#3f9a4c', '#388c45'], 'cesped-mojado': ['#2f7f4a', '#297343'], barro: ['#6c7a3e', '#5f6b38'], cemento: ['#5d7f93', '#567689'],
} as const;

/** En los campos pequeños, qué hay fuera de las líneas y con qué color se pinta el suelo. */
export const GROUND_EDGE = { calle: '#7d7466', colegio: '#8f959b', parque: '#4b8a42', solar: '#a5865a', poli: '#9a5b45' } as const;
const GROUND_TURF = { calle: null, colegio: ['#3f7f9f', '#3a7694'], parque: ['#58a24a', '#4f9643'], solar: ['#b8935f', '#af8a57'], poli: ['#3d9a5b', '#379153'] } as const;

export function poly(ctx: Ctx, cam: Camera, points: Vec2[], close = true): void {
  ctx.beginPath();
  points.forEach((p, i) => { const q = cam.project(p.x, p.y); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); });
  if (close) ctx.closePath();
}
export const rect = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
const arc = (cx: number, cy: number, r: number, a0: number, a1: number): Vec2[] =>
  Array.from({ length: 25 }, (_, i) => ({ x: cx + Math.cos(a0 + (a1 - a0) * i / 24) * r, y: cy + Math.sin(a0 + (a1 - a0) * i / 24) * r }));

/** Azar fijo para el decorado: no cambia entre fotogramas ni toca el del partido. */
export const noise = (i: number): number => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };

export function drawPitch(ctx: Ctx, cam: Camera, s: MatchState, v: MatchVisuals): void {
  const L = s.pitch.length / 2;
  const W = s.pitch.width / 2;
  const street = v.stadium === 'barrio';
  const [a, b] = (v.ground && GROUND_TURF[v.ground]) || TURF[s.pitch.surface];
  // Franja de césped o acera entre la línea y la grada.
  const edge = street ? 30 : 3.8;
  ctx.fillStyle = v.ground ? GROUND_EDGE[v.ground] : street ? '#7d7466' : '#2c6e3b';
  poly(ctx, cam, rect(-L - edge, -W - (street ? 0 : v.ground ? 1.4 : 3.2), L + edge, W + 40));
  ctx.fill();

  ctx.fillStyle = a;
  poly(ctx, cam, rect(-L, -W, L, W)); ctx.fill();
  const stripes = street ? 0 : 14;
  ctx.fillStyle = b;
  for (let i = 1; i < stripes; i += 2) {
    const x0 = -L + i * 2 * L / stripes;
    const x1 = x0 + 2 * L / stripes + 0.05;
    // Solo las franjas que caen en pantalla.
    if (Math.max(cam.project(x1, -W).x, cam.project(x1, W).x) < 0 || Math.min(cam.project(x0, -W).x, cam.project(x0, W).x) > cam.width) continue;
    poly(ctx, cam, rect(x0, -W, x1, W)); ctx.fill();
  }
  if (!street) {
    // Siega en cuadros y brillo en el centro: el césped deja de ser plano.
    for (let i = 0; i < 9; i += 2) {
      const y0 = -W + i * 2 * W / 9;
      ctx.fillStyle = 'rgba(255,255,190,.055)';
      poly(ctx, cam, rect(-L, y0, L, y0 + 2 * W / 9)); ctx.fill();
    }
    const c = cam.project(0, 0);
    const glow = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, cam.zoom * 60);
    glow.addColorStop(0, 'rgba(215,255,130,.16)'); glow.addColorStop(1, 'rgba(10,50,40,.20)');
    ctx.fillStyle = glow;
    poly(ctx, cam, rect(-L, -W, L, W)); ctx.fill();
  }
  if (street) {
    ctx.fillStyle = 'rgba(232,98,44,.55)';
    for (const side of [-1, 1]) { poly(ctx, cam, rect(side * L, -5, side * (L - 6), 5)); ctx.fill(); }
    ctx.fillStyle = 'rgba(0,0,0,.10)';
    for (let i = 0; i < 14; i++) { const x = (noise(i) * 2 - 1) * L * 0.9; const y = (noise(i + 40) * 2 - 1) * W * 0.9; poly(ctx, cam, arc(x, y, 0.3 + noise(i + 80), 0, 6.3)); ctx.fill(); }
  } else {
    // Desgaste en áreas pequeñas, puntos de penalti y centro.
    ctx.fillStyle = 'rgba(150,132,70,.20)';
    for (const [x, y, r] of [[-L + 3, 0, 4], [L - 3, 0, 4], [-L + 11, 0, 1.4], [L - 11, 0, 1.4], [0, 0, 2.2]] as const) {
      for (let i = 0; i < 3; i++) { poly(ctx, cam, arc(x + noise(i + r) - 0.5, y + (noise(i * 3 + r) - 0.5) * 2, r * (1 - i * 0.24), 0, 6.3)); ctx.fill(); }
    }
    if (s.pitch.surface === 'cesped-mojado') {
      ctx.fillStyle = 'rgba(190,225,235,.10)';
      for (let i = 0; i < 26; i++) { poly(ctx, cam, arc((noise(i) * 2 - 1) * L, (noise(i + 9) * 2 - 1) * W, 0.8 + noise(i + 5) * 2, 0, 6.3)); ctx.fill(); }
    }
  }

  if (v.weather === 'nieve') {
    ctx.fillStyle = 'rgba(236,243,252,.34)';
    poly(ctx, cam, rect(-L, -W, L, W)); ctx.fill();
    ctx.fillStyle = 'rgba(245,249,255,.13)';
    for (let i = 0; i < 40; i++) { poly(ctx, cam, arc((noise(i) * 2 - 1) * L, (noise(i + 9) * 2 - 1) * W, 1.5 + noise(i + 5) * 4, 0, 6.3)); ctx.fill(); }
  }
  ctx.strokeStyle = v.weather === 'nieve' ? '#f08a3c' : 'rgba(255,255,255,.86)';
  ctx.lineWidth = Math.max(1.5, cam.zoom * 0.1);
  ctx.lineJoin = 'round';
  const line = (pts: Vec2[], close = false) => { poly(ctx, cam, pts, close); ctx.stroke(); };
  line(rect(-L, -W, L, W), true);
  line([{ x: 0, y: -W }, { x: 0, y: W }]);
  line(arc(0, 0, street ? 3.5 : 9.15, 0, Math.PI * 2));
  const depth = street ? 6 : 16.5;
  const half = street ? 5 : Math.min(20.16, W - 3);
  for (const side of [-1, 1]) {
    line([{ x: side * L, y: -half }, { x: side * (L - depth), y: -half }, { x: side * (L - depth), y: half }, { x: side * L, y: half }]);
    if (street) continue;
    line([{ x: side * L, y: -9.16 }, { x: side * (L - 5.5), y: -9.16 }, { x: side * (L - 5.5), y: 9.16 }, { x: side * L, y: 9.16 }]);
    const c = side === 1 ? Math.PI : 0;
    line(arc(side * (L - 11), 0, 9.15, c - 0.925, c + 0.925));
    ctx.fillStyle = '#fff';
    poly(ctx, cam, arc(side * (L - 11), 0, 0.17, 0, 6.3)); ctx.fill();
    for (const y of [-W, W]) line(arc(side * L, y, 1, 0, 0).concat(arc(side * L, y, 1, side === 1 ? Math.PI : 0, side === 1 ? (y > 0 ? Math.PI * 1.5 : Math.PI / 2) : (y > 0 ? -Math.PI / 2 : Math.PI / 2)).slice(1)).slice(1));
  }
}

export function drawGoal(ctx: Ctx, cam: Camera, s: MatchState, side: 1 | -1, part: 'red' | 'frente', bulge: number, time = 0): void {
  const x = side * s.pitch.length / 2;
  const w = s.pitch.goalWidth / 2;
  const h = s.pitch.goalHeight;
  const d = side * 1.7;
  const p = (dx: number, y: number, z: number) => cam.project(x + dx, y, z);
  const seg = (a: Vec2, b: Vec2) => { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
  if (part === 'red') {
    // Cuelga suelta: el aire la mueve, y tras un balón tiembla entera. Arriba y en los postes está atada.
    const sway = (y: number, z: number) => Math.sin(time * 1.7 + y * 1.3 + z) * Math.cos(time * 0.9 - y * 0.6) * (0.05 + Math.abs(bulge) * 0.16) * (1 - (y / w) ** 2) * (1 - (z / h) ** 3) * 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,.42)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 12; i++) {
      const y = -w + i * 2 * w / 12;
      // La red cede donde pega el balón.
      const give = (bulge * Math.exp(-(((y - s.ball.y) / 1.3) ** 2)) + sway(y, h / 2)) * side;
      const top = p(d * 0.45, y, h), low = p(d, y, 0), mid = p(d * 0.72 + give * 2.1, y, h * 0.5);
      ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.quadraticCurveTo(2 * mid.x - (top.x + low.x) / 2, 2 * mid.y - (top.y + low.y) / 2, low.x, low.y); ctx.stroke();
      seg(p(0, y, h), p(d * 0.45, y, h));
    }
    for (let j = 0; j <= 6; j++) {
      const t = j / 6;
      const dx = d * (0.45 + 0.55 * (1 - t));
      const hit = bulge * Math.exp(-(((h * t - s.ball.z) / 1.1) ** 2)) * 2.1;
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) { const y = -w + i * w / 6; const q = p(dx + (hit * Math.exp(-(((y - s.ball.y) / 1.3) ** 2)) + sway(y, h * t)) * side, y, h * t); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }
      ctx.stroke();
      seg(p(0, -w, h * t), p(dx, -w, h * t));
      seg(p(0, w, h * t), p(dx, w, h * t));
    }
    return;
  }
  ctx.lineCap = 'round';
  for (const [color, width] of [['#1a2028', 0.24], ['#ffffff', 0.15]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = cam.zoom * width;
    ctx.beginPath();
    [p(0, -w, 0), p(0, -w, h), p(0, w, h), p(0, w, 0)].forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}
