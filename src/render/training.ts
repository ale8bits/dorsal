import type { MatchState, MatchVisuals } from '../types/index.ts';
import type { Camera } from './camera.ts';

/** Media cancha de entrenamiento: valla y conos en el medio campo y un carro de balones. */
export function drawHalf(ctx: CanvasRenderingContext2D, cam: Camera, s: MatchState, v: MatchVisuals): void {
  if (!v.half) return;
  const W = s.pitch.width / 2;
  const x = -v.half * 1.4;
  const far = cam.project(x - v.half * 80, -W - 3);
  const [a, b] = [cam.project(x, -W - 3), cam.project(x, W + 6)];
  // La otra mitad queda en sombra: hoy no se usa.
  ctx.fillStyle = 'rgba(10,22,20,.42)';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(far.x, b.y); ctx.lineTo(far.x, a.y); ctx.fill();
  const panels = 16;
  for (let i = 0; i < panels; i++) {
    const y = -W + i * (2 * W / panels);
    const q = cam.project(x, y);
    if (q.x < -60 || q.x > cam.width + 60) return;
    const k = cam.scaleAt(y);
    const n = cam.project(x, y + 2 * W / panels - 0.7);
    ctx.fillStyle = i % 2 ? '#f2f0e6' : v.kits.local.primary;
    ctx.beginPath(); ctx.moveTo(q.x, q.y - k * 0.95); ctx.lineTo(n.x, n.y - k * 0.95); ctx.lineTo(n.x, n.y - k * 0.1); ctx.lineTo(q.x, q.y - k * 0.1); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(q.x - k * 0.08, q.y - k, k * 0.16, k);
    const c = cam.project(x + v.half * 1.6, y + 1);
    ctx.fillStyle = '#ff7a2f';
    ctx.beginPath(); ctx.moveTo(c.x - k * 0.24, c.y); ctx.lineTo(c.x + k * 0.24, c.y); ctx.lineTo(c.x, c.y - k * 0.6); ctx.fill();
  }
  const cart = cam.project(v.half * 8, -W - 1.6);
  const k = cam.scaleAt(-W);
  ctx.fillStyle = '#39465e'; ctx.fillRect(cart.x - k, cart.y - k * 0.8, k * 2, k * 0.7);
  ctx.fillStyle = '#f6f4ea';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(cart.x - k * 0.75 + i * k * 0.37, cart.y - k * (0.92 + (i % 2) * 0.12), k * 0.2, 0, 7); ctx.fill(); }
}
