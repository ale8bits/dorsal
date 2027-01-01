import type { MatchPlayer, MatchState } from '../types/index.ts';
import type { Camera } from './camera.ts';

/** Segundos que se queda el nombre tras tocarla, y los últimos en los que se va. */
const [STAY, FADE] = [2.4, 0.5];
const plates = new Map<string, HTMLCanvasElement>();
/** El nombre se dibuja una vez y luego se estampa: escribir letras en cada imagen calienta el celular. */
function plate(text: string, color: string, size: number): HTMLCanvasElement {
  const key = `${text}|${color}|${size}`;
  const had = plates.get(key);
  if (had) return had;
  if (plates.size > 90) plates.clear();
  const made = document.createElement('canvas');
  const c = made.getContext('2d')!;
  const font = `800 ${size}px Bahnschrift, Arial, sans-serif`;
  c.font = font;
  made.width = Math.ceil(c.measureText(text).width) + 10; made.height = Math.ceil(size * 1.35);
  c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = 4; c.strokeStyle = 'rgba(8,14,20,.85)'; c.fillStyle = color;
  c.strokeText(text, made.width / 2, made.height / 2); c.fillText(text, made.width / 2, made.height / 2);
  plates.set(key, made);
  return made;
}

/** Quién la ha tocado hace poco: su nombre sobre la cabeza y se va solo. */
export class Touches {
  private readonly left = new Map<string, number>();
  draw(ctx: CanvasRenderingContext2D, cam: Camera, s: MatchState, dt: number, surname: (name: string) => string): void {
    for (const [id, t] of this.left) if (t <= dt) this.left.delete(id); else this.left.set(id, t - dt);
    for (const id of [s.ballOwnerId, s.lastTouchId]) if (id && (id === s.ballOwnerId || (s.pass?.age ?? 1) < 0.1)) this.left.set(id, STAY);
    const side = s.players.find((p) => p.id === (s.controlledPlayerId ?? s.userId))?.side ?? 'local';
    for (const [id, t] of this.left) {
      // Quien llevas ya tiene el suyo.
      const p: MatchPlayer | undefined = id === s.controlledPlayerId || id === s.secondPlayerId ? undefined : s.players.find((o) => o.id === id);
      if (!p || p.referee) continue;
      const at = cam.project(p.pos.x, p.pos.y);
      const u = cam.scaleAt(p.pos.y) * 0.118;
      const img = plate(surname(p.name), p.side === side ? '#cfe6ff' : '#ffb4a6', Math.round(Math.max(11, cam.width * 0.0125, Math.min(18, u * 4.4))));
      ctx.globalAlpha = Math.min(1, t / FADE);
      ctx.drawImage(img, Math.round(at.x - img.width / 2), Math.round(at.y - u * 29.5 - img.height));
    }
    ctx.globalAlpha = 1;
  }
}
