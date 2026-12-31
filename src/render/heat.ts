import type { UserTrack } from '../types/index.ts';
import { MATCHDAY } from '../config/matchday.ts';

const { cols, rows } = MATCHDAY.track;
const MARK = { gol: '#ffd166', parada: '#7cc7ff', poste: '#ffffff', fuera: '#ff6b4a' } as const;

/** Tu partido desde arriba: cuanto más tiempo en un sitio, más claro. Atacas siempre hacia la derecha. */
export function drawHeat(canvas: HTMLCanvasElement, track: UserTrack & { flip: boolean }, pitch: { length: number; width: number }): void {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#14352a'; ctx.fillRect(0, 0, w, h);
  const at = (x: number, y: number): [number, number] => { const s = track.flip ? -1 : 1; return [(x * s / pitch.length + 0.5) * w, (y * s / pitch.width + 0.5) * h]; };
  // Un solo tono, de apagado a claro. Se suaviza para que no se vean las casillas.
  const most = Math.max(1, ...track.cells);
  const r = w / cols * 2.1;
  track.cells.forEach((n, i) => {
    if (!n) return;
    const k = Math.sqrt(n / most);
    const [x, y] = at((((i % cols) + 0.5) / cols - 0.5) * pitch.length, ((Math.floor(i / cols) + 0.5) / rows - 0.5) * pitch.width);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(200,240,75,${0.1 + k * 0.42})`); g.addColorStop(1, 'rgba(200,240,75,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  ctx.strokeStyle = 'rgba(243,236,217,.55)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 9.15 / pitch.width * h, 0, 7); ctx.stroke();
  const box = [16.5 / pitch.length * w, 40.3 / pitch.width * h] as const;
  ctx.strokeRect(0, (h - box[1]) / 2, box[0], box[1]); ctx.strokeRect(w - box[0], (h - box[1]) / 2, box[0], box[1]);
  for (const s of track.shots) {
    const [x, y] = at(s.x, s.y);
    ctx.strokeStyle = MARK[s.result]; ctx.lineWidth = s.result === 'gol' ? 2.5 : 1.5; ctx.setLineDash(s.result === 'gol' ? [] : [4, 4]);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(w - 2, h / 2 + (s.result === 'fuera' ? (y < h / 2 ? -1 : 1) * h * 0.12 : 0)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#0b1512'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
    ctx.fillStyle = MARK[s.result]; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill();
  }
}
