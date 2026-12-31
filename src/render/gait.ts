import type { KitColors, MatchPlayer, MatchState } from '../types/index.ts';
import { drawPlayer, type Pose } from './player.ts';

/** Segundos sin moverse del sitio para dar a alguien por parado. La repetición más lenta cambia de fotograma cada 0,12. */
const SETTLED = 0.17;
interface Step { x: number; y: number; still: number; stride: number; run: number }

/** El movimiento que se ve: las piernas solo corren si el jugador avanza de verdad, y en los parones se paran también los gestos. */
export class Gait {
  private readonly steps = new Map<string, Step>();
  private time = 0;
  /** Imagen detenida: todos se quedan en la postura exacta en que estaban. */
  private frozen = false;

  begin(s: MatchState, dt: number, acting: boolean, frozen: boolean): void {
    this.frozen = frozen;
    const stopped = !acting && (s.phase === 'descanso' || s.phase === 'final' || (s.phase === 'balon-parado' && s.staged === true));
    if (!stopped && !frozen) this.time += dt;
  }
  pose(p: MatchPlayer, dt: number): Pose {
    let g = this.steps.get(p.id);
    if (!g) this.steps.set(p.id, g = { x: p.pos.x, y: p.pos.y, still: 0, stride: p.jersey, run: 0 });
    const speed = Math.hypot(p.vel.x, p.vel.y);
    if (this.frozen) { g.x = p.pos.x; g.y = p.pos.y; return { stride: g.stride, speed: g.run, time: this.time }; }
    if (dt > 0) {
      const moved = Math.abs(p.pos.x - g.x) + Math.abs(p.pos.y - g.y) > 1e-4;
      g.x = p.pos.x; g.y = p.pos.y;
      g.still = moved ? 0 : g.still + dt;
      // Al pararse, el paso se apaga en un instante; no se queda corriendo en el sitio.
      g.run = g.still > SETTLED ? Math.max(0, g.run - dt * 40) : speed;
      if (g.still <= SETTLED) g.stride += speed * dt * 2.3;
    }
    return { stride: g.stride, speed: g.run, time: this.time };
  }
}

/** Metros desde los pies hasta el último píxel del dibujo hacia `dir`. Se pinta una vez aparte y se mira. */
export function spriteEdge(p: MatchPlayer, kit: KitColors, pose: Pose, dir: number): number {
  const [w, h, u] = [168, 150, 4];
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  drawPlayer(ctx, w / 2, h - 24, u, p, kit, pose, false);
  const { data } = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < w / 2; i++) {
    const x = dir > 0 ? w - 1 - i : i;
    // Las sombras son translúcidas: no cuentan.
    let solid = 0;
    for (let y = 0; y < h; y++) if (data[(y * w + x) * 4 + 3]! > 200) solid++;
    if (solid > 1) return Math.abs(x + (dir > 0 ? 1 : 0) - w / 2) / u * 0.118;
  }
  return 0;
}
