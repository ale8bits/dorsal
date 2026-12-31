import type { TitleId } from '../types/index.ts';
import { GOLD, INK } from './backdrop.ts';

export const SILVER = '#dfe6ee';
export const STEEL = '#a9b4c2';
export const PALE = '#ffffff';
/** El trofeo de cada competición, apoyado en (x, y); `u` es el tamaño del píxel y `tones` los colores del club. */
export function drawTrophy(ctx: CanvasRenderingContext2D, id: TitleId, x: number, y: number, u: number, time: number, tones: readonly [string, string] = [GOLD, PALE]): void {
  const block = (bx: number, by: number, w: number, h: number, c: string) => { ctx.fillStyle = c; ctx.fillRect(bx, by, w, h); };
  const b = (dx: number, dy: number, w: number, h: number, c: string) => block(x + dx * u, y + dy * u, w * u, h * u, c);
  const s = (dx: number, dy: number, w: number, h: number, c: string) => { b(dx - 0.5, dy - 0.5, w + 1, h + 1, INK); b(dx, dy, w, h, c); };
  const ear = (dx: number, dy: number, rx: number, ry: number, c: string) => { for (const [lw, color] of [[2.6, INK], [1.5, c]] as const) { ctx.strokeStyle = color; ctx.lineWidth = lw * u; ctx.beginPath(); ctx.ellipse(x + dx * u, y + dy * u, rx * u, ry * u, 0, 0, 7); ctx.stroke(); } };
  if (id === 'europa') { ear(-5.6, -11.5, 3, 4.6, SILVER); ear(5.6, -11.5, 3, 4.6, SILVER); s(-3, -2, 6, 2, STEEL); s(-1.4, -5, 2.8, 3, SILVER); s(-4, -10, 8, 5, SILVER); s(-5, -17, 10, 7, SILVER); b(-4, -16.4, 1.8, 10, PALE); b(3, -16.4, 1.6, 10, STEEL); }
  else if (id === 'libertadores') { ear(-4.6, -13, 1.6, 3.4, SILVER); ear(4.6, -13, 1.6, 3.4, SILVER); s(-4, -5.6, 8, 5.6, '#4a2f1b'); for (let i = 0; i < 6; i++) b(-3.3 + (i % 3) * 2.4, -4.8 + Math.floor(i / 3) * 2.2, 1.6, 1.3, i % 2 ? GOLD : SILVER); s(-1, -8, 2, 2.4, SILVER); s(-3.8, -16, 7.6, 8, SILVER); b(-3, -15.2, 1.5, 6.6, PALE); b(1.8, -15.2, 1.3, 6.6, STEEL); s(-4.4, -17, 8.8, 1.4, SILVER); s(-0.8, -20.4, 1.6, 3.4, '#b9834a'); }
  else if (id === 'uel') { s(-4, -2.4, 8, 2.4, '#d9b75a'); s(-3, -7, 6, 4.6, SILVER); s(-4.6, -16, 9.2, 9, SILVER); for (let i = 0; i < 4; i++) b(-4 + i * 2.3, -15, 0.8, 11, i % 2 ? STEEL : PALE); s(-5.2, -17.4, 10.4, 1.6, SILVER); }
  else if (id === 'uecl') { s(-3.4, -2, 6.8, 2, '#1f9d57'); s(-2.4, -9, 4.8, 7, SILVER); s(-3.6, -17, 7.2, 8, SILVER); for (let i = 0; i < 5; i++) b(-3 + i * 1.4, -16.4, 0.5, 14, i % 2 ? STEEL : '#1f9d57'); }
  else if (id === 'mundial') { s(-3.6, -3.4, 7.2, 3.4, GOLD); b(-3.6, -2.6, 7.2, 1.1, '#1f8a4c'); s(-2, -9, 4, 5.6, GOLD); s(-3.4, -12, 2.4, 5, GOLD); s(1, -12, 2.4, 5, GOLD); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y - 14.4 * u, 4.8 * u, 0, 7); ctx.fill(); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x, y - 14.4 * u, 4.2 * u, 0, 7); ctx.fill(); b(-2.6, -16.6, 2, 2, '#ffe79a'); b(0.6, -14, 2, 1.6, '#b97d12'); }
  else if (id === 'clubes') { s(-3.6, -2, 7.2, 2, INK); s(-1, -5, 2, 3, GOLD); for (const [r, c] of [[6.6, INK], [6, GOLD], [4.2, '#b97d12'], [3.5, '#ffdf7e'], [1.4, INK]] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y - 11 * u, r * u, 0, 7); ctx.fill(); } }
  else if (id === 'continental') { ear(-4.4, -12.4, 2, 3.2, SILVER); ear(4.4, -12.4, 2, 3.2, SILVER); s(-3.6, -3, 7.2, 3, '#3a2a1c'); s(-1.4, -5.4, 2.8, 2.4, SILVER); s(-3.6, -13, 7.2, 7.6, SILVER); s(-2, -16, 4, 3, SILVER); s(-3.2, -17.4, 6.4, 1.6, SILVER); b(-2.8, -12.4, 1.6, 6, PALE); b(1.6, -12.4, 1.2, 6, STEEL); }
  else if (id === 'juvenil' || id === 'copa-juvenil') { const c = id === 'juvenil' ? '#c98a4a' : '#d5c07a'; const up = id === 'juvenil' ? 0 : 2; s(-3, -3, 6, 3, '#5c3b22'); s(-0.9, -6 - up, 1.8, 3 + up, c); s(-3.2, -12 - up, 6.4, 6, c); s(-5.2, -11.4 - up, 1.6, 3.4, c); s(3.6, -11.4 - up, 1.6, 3.4, c); b(-2.5, -11.4 - up, 1.2, 4.6, '#fff0cf'); }
  else if (id === 'filial') { s(-3.2, -2.6, 6.4, 2.6, '#5c3b22'); s(-1, -6, 2, 3.4, STEEL); s(-3.6, -12, 7.2, 6, STEEL); s(-4.4, -13.4, 8.8, 1.6, STEEL); b(-2.8, -11.4, 1.3, 4.6, PALE); b(-3.6, -9.4, 7.2, 1.2, tones[0]); }
  else if (id === 'copa') { ear(-4.8, -12.4, 1.8, 3, SILVER); ear(4.8, -12.4, 1.8, 3, SILVER); s(-3.8, -4, 7.6, 4, '#3a2a1c'); s(-1.2, -7, 2.4, 3, GOLD); s(-4, -16, 8, 9, SILVER); b(-4, -12, 8, 1.4, GOLD); b(-3.2, -15.4, 1.6, 7.6, PALE); b(-6, -9.6, 1.4, 7, tones[0]); b(4.6, -9.6, 1.4, 7, tones[1]); }
  else { const c = id === 'segunda' ? STEEL : SILVER; s(-4, -3, 8, 3, '#3a2a1c'); s(-1.6, -7, 3.2, 4, c); s(-5, -13, 10, 6, c); s(-6, -14.6, 12, 1.8, id === 'segunda' ? c : GOLD); b(-4, -12.4, 1.8, 4.8, PALE); if (id === 'liga') for (let i = 0; i < 5; i++) b(-5.6 + i * 2.5, -16.8, 1.2, 2.2, GOLD); }
  const k = (time * 0.5) % 1;
  if (k < 0.4) { ctx.fillStyle = `rgba(255,255,255,${0.95 - k * 2})`; const [gx, gy] = [x + (k * 18 - 4) * u, y - (15 - k * 8) * u]; ctx.fillRect(gx - u * 0.3, gy - u * 2.2, u * 0.6, u * 4.4); ctx.fillRect(gx - u * 2.2, gy - u * 0.3, u * 4.4, u * 0.6); }
}
