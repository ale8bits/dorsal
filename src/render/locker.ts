import type { KitColors, Look } from '../types/index.ts';
import { Backdrop, ease, GOLD, INK, seat, type Cast } from './backdrop.ts';

interface Mate { look: Look; jersey: number; keeper: boolean }
export interface LockerFrame {
  shot: 'entrada' | 'dt' | 'pizarra' | 'tu' | 'grito'; mood: 'calma' | 'bien' | 'mal'; who: string; talking: boolean; still: boolean;
  kit: KitColors; keeper: KitColors; crest: string; score: string; me: Mate; mates: Mate[]; coach: Look; coachSuit: string; dots: { x: number; y: number; me: boolean }[];
}
const WALL = '#26303f';
const TILE = '#2d394b';

/** El vestuario al descanso: taquillas, pizarra, el DT en medio y tú escuchando. */
export class LockerStage extends Backdrop {
  draw(f: LockerFrame, t: number, time: number): void {
    this.fit();
    const { ctx, w, h } = this;
    const push = f.still ? 0 : Math.min(1, t / 8) * 0.045;
    ctx.save();
    ctx.translate(w / 2, h * 0.4); ctx.scale(1 + push, 1 + push); ctx.translate(-w / 2, -h * 0.4);
    if (f.shot === 'entrada') this.arrive(f, t, time);
    else if (f.shot === 'pizarra') this.board(f, t, time);
    else if (f.shot === 'dt') this.coach(f, time);
    else if (f.shot === 'tu') this.mine(f, time);
    else this.huddle(f, t, time);
    ctx.restore();
    const g = ctx.createRadialGradient(w / 2, h * 0.38, h * 0.4, w / 2, h * 0.38, w * 0.68);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, f.mood === 'mal' ? 'rgba(48,6,10,.62)' : 'rgba(4,8,16,.58)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    this.open(t);
  }
  private boss = (f: LockerFrame): Cast => ({ look: f.coach, suit: f.coachSuit, me: false });
  private kitOf = (f: LockerFrame, m: Mate): KitColors => (m.keeper ? f.keeper : f.kit);

  /** Pared de azulejo con las taquillas, los colores del club y el marcador. */
  private wall(f: LockerFrame, floor: number, n = 9): void {
    const { w, h } = this;
    this.block(0, 0, w, floor, WALL);
    for (let y = 0; y < floor; y += h * 0.05) for (let x = 0; x < w; x += h * 0.1) if ((Math.round(x / (h * 0.1)) + Math.round(y / (h * 0.05))) % 2) this.block(x, y, h * 0.098, h * 0.048, TILE);
    this.block(0, h * 0.045, w, h * 0.03, f.kit.primary); this.block(0, h * 0.075, w, h * 0.008, f.kit.secondary);
    const lw = w / n;
    for (let i = 0; i < n; i++) {
      const m = f.mates[i % f.mates.length]!;
      const x = i * lw + lw * 0.06;
      this.block(x, h * 0.12, lw * 0.88, floor - h * 0.12, INK); this.block(x + 3, h * 0.12 + 3, lw * 0.88 - 6, floor - h * 0.12 - 3, '#3f2f28');
      this.block(x + 3, h * 0.12 + 3, lw * 0.88 - 6, h * 0.045, f.kit.primary); this.text(String(m.jersey), x + lw * 0.44, h * 0.146, h * 0.034, f.kit.text);
      // Ropa colgada, bolsa y botas.
      const c = ['#59627a', '#7a5a4a', '#46705e', '#6a4f78'][Math.floor(seat(i + 3) * 4)]!;
      this.block(x + lw * 0.2, h * 0.2, lw * 0.48, h * 0.15, c); this.block(x + lw * 0.12, h * 0.21, lw * 0.64, h * 0.05, c);
      this.block(x + lw * 0.14, floor - h * 0.055, lw * 0.26, h * 0.04, '#1b1f28'); this.block(x + lw * 0.5, floor - h * 0.03, lw * 0.2, h * 0.018, ['#ffd23f', '#38d6e8', '#f4f4ee'][i % 3]!);
    }
    this.block(0, 0, w, h * 0.045, '#1a2130');
    for (const k of [0.22, 0.5, 0.78]) { this.block(w * k - w * 0.06, h * 0.008, w * 0.12, h * 0.016, '#eaf4ff'); const g = this.ctx.createRadialGradient(w * k, 0, 0, w * k, 0, h * 0.6); g.addColorStop(0, 'rgba(225,240,255,.24)'); g.addColorStop(1, 'rgba(225,240,255,0)'); this.ctx.fillStyle = g; this.ctx.fillRect(0, 0, w, h * 0.7); }
  }
  private floor(from: number): void {
    const { w, h } = this;
    this.block(0, from, w, h - from, '#39424f');
    for (let i = 1; i < 7; i++) this.block(0, from + (h - from) * (i / 7) ** 1.6, w, 2, '#2c343f');
  }
  private scoreboard(f: LockerFrame, x: number, y: number): void {
    const { h } = this;
    this.block(x - h * 0.23, y - h * 0.055, h * 0.46, h * 0.11, INK); this.block(x - h * 0.223, y - h * 0.048, h * 0.446, h * 0.096, '#0a0f0c');
    this.text(f.score, x, y + h * 0.006, h * 0.06, '#c8f04b', h * 0.42);
  }
  /** Banco con gente sentada; `lively` hace que alguno beba o estire. */
  private bench(f: LockerFrame, y: number, u: number, from: number, to: number, count: number, time: number, mine: number | null): void {
    const { w } = this;
    this.block(w * from - u * 5, y - u * 5.6, w * (to - from) + u * 10, u * 1.5, INK); this.block(w * from - u * 4.8, y - u * 5.4, w * (to - from) + u * 9.6, u * 1.1, '#a87450');
    for (let i = 0; i < count; i++) {
      const x = w * (from + (to - from) * (count === 1 ? 0.5 : i / (count - 1)));
      const who = i === mine ? f.me : f.mates[(i + 2) % f.mates.length]!;
      this.player({ ...who, me: i === mine }, this.kitOf(f, who), x, y, u, time + i * 0.7, { gesture: i % 3 === 1 && f.mood === 'mal' ? 'hundido' : 'sentado' }, 0, x > w * 0.5);
    }
  }

  private arrive(f: LockerFrame, t: number, time: number): void {
    const { w, h } = this;
    const floor = h * 0.5;
    this.wall(f, floor, 10); this.floor(floor); this.scoreboard(f, w * 0.5, h * 0.24);
    const u = this.unit(0.3);
    this.bench(f, h * 0.6, u, 0.12, 0.34, 3, time, null); this.bench(f, h * 0.6, u, 0.68, 0.9, 3, time, null);
    // Entráis los últimos; el DT espera en medio con los brazos cruzados.
    this.person(this.boss(f), w * 0.5, h * 0.62, u * 1.12, time, f.talking && t > 0.8 ? { gesture: f.mood === 'mal' ? 'encara' : 'palma' } : { gesture: 'firme' }, 0, t > 1);
    const go = Math.min(1, t / 2.4);
    const big = u * 1.32;
    f.mates.slice(5, 7).forEach((m, i) => this.player({ ...m, me: false }, this.kitOf(f, m), w * (-0.16 - i * 0.09 + go * 0.34), h * 0.75, big, time + i, go < 1 ? {} : { gesture: 'cabizbajo' }, go < 1 ? 3 : 0));
    this.player({ ...f.me, me: true }, this.kitOf(f, f.me), w * (-0.04 + go * 0.34), h * 0.78, big, time + 0.4, {}, go < 1 ? 3 : 0);
  }
  /** Primer plano del DT con las taquillas detrás. */
  private coach(f: LockerFrame, time: number): void {
    const { ctx, w, h } = this;
    ctx.save(); ctx.translate(w / 2, 0); ctx.scale(1.35, 1.35); ctx.translate(-w / 2, 0); this.wall(f, h, 8); ctx.restore();
    this.block(0, 0, w, h, 'rgba(8,12,20,.4)');
    const u = this.unit(0.94);
    const shake = f.still || f.mood !== 'mal' || !f.talking ? 0 : Math.sin(time * 32) * u * 0.13;
    this.person(this.boss(f), w * 0.5 + shake, h * 0.98, u, time, { gesture: f.mood === 'mal' ? 'encara' : f.mood === 'bien' ? 'aplaude' : f.talking ? 'palma' : 'firme' }, 0, true);
    // Vuestras cabezas, de espaldas.
    const near = this.unit(0.8);
    this.player({ ...f.me, me: true }, this.kitOf(f, f.me), w * 0.16, h * 1.26, near, time, { facing: -1.2 });
    this.player({ ...f.mates[(3) % f.mates.length]!, me: false }, this.kitOf(f, f.mates[(3) % f.mates.length]!), w * 0.86, h * 1.3, near, time + 1, { facing: -1.2 });
  }
  /** Pizarra: el dibujo del equipo, y tu ficha marcada. */
  private board(f: LockerFrame, t: number, time: number): void {
    const { ctx, w, h } = this;
    this.wall(f, h * 0.62, 9); this.floor(h * 0.62);
    const [bx, by, bw, bh] = [w * 0.42, h * 0.1, w * 0.44, h * 0.44];
    this.block(bx - 8, by - 8, bw + 16, bh + 16, INK); this.block(bx - 4, by - 4, bw + 8, bh + 8, '#c9d2da'); this.block(bx, by, bw, bh, '#1f6b41');
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
    ctx.strokeRect(bx + 6, by + 6, bw - 12, bh - 12); ctx.beginPath(); ctx.moveTo(bx + bw / 2, by + 6); ctx.lineTo(bx + bw / 2, by + bh - 6); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx + bw / 2, by + bh / 2, bh * 0.16, 0, 7); ctx.stroke(); ctx.strokeRect(bx + 6, by + bh * 0.26, bw * 0.13, bh * 0.48); ctx.strokeRect(bx + bw * 0.87 - 6, by + bh * 0.26, bw * 0.13, bh * 0.48);
    const spot = (d: { x: number; y: number }): [number, number] => [bx + bw * (0.46 + d.x * 0.38), by + bh * (0.5 + d.y * 0.4)];
    for (const d of f.dots) {
      const [x, y] = spot(d);
      const s = d.me ? 1.5 : 1;
      ctx.fillStyle = d.me ? '#ffffff' : INK; ctx.beginPath(); ctx.arc(x, y, h * 0.021 * s, 0, 7); ctx.fill();
      ctx.fillStyle = d.me ? '#ff4d3d' : f.kit.primary; ctx.beginPath(); ctx.arc(x, y, h * 0.0165 * s, 0, 7); ctx.fill();
    }
    // La flecha que te toca a ti se dibuja sola.
    const mine = f.dots.find((d) => d.me);
    if (mine) {
      const [x, y] = spot(mine);
      const k = ease((t - 0.7) / 1.2);
      const [tx, ty] = [Math.min(bx + bw * 0.93, x + bw * 0.2), y + (y > by + bh / 2 ? -1 : 1) * bh * 0.16];
      if (k > 0) {
        const [ex, ey] = [x + (tx - x) * k, y + (ty - y) * k];
        ctx.strokeStyle = GOLD; ctx.lineWidth = h * 0.008; ctx.setLineDash([h * 0.018, h * 0.012]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
        const a = Math.atan2(ty - y, tx - x); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * h * 0.024, ey + Math.sin(a) * h * 0.024); ctx.lineTo(ex + Math.cos(a + 2.4) * h * 0.02, ey + Math.sin(a + 2.4) * h * 0.02); ctx.lineTo(ex + Math.cos(a - 2.4) * h * 0.02, ey + Math.sin(a - 2.4) * h * 0.02); ctx.fill();
      }
    }
    this.scoreboard(f, w * 0.15, h * 0.2);
    this.person(this.boss(f), w * 0.33, h * 0.72, this.unit(0.5), time, f.talking ? { gesture: 'palma' } : { gesture: 'firme' });
    const near = this.unit(0.66);
    this.player({ ...f.me, me: true }, this.kitOf(f, f.me), w * 0.6, h * 1.1, near, time, { facing: -1.2 }); this.player({ ...f.mates[(4) % f.mates.length]!, me: false }, this.kitOf(f, f.mates[(4) % f.mates.length]!), w * 0.8, h * 1.12, near, time + 1, { facing: -1.2 });
  }
  /** Tú, en el banco, con los tuyos a los lados. */
  private mine(f: LockerFrame, time: number): void {
    const { w, h } = this;
    this.wall(f, h * 0.7, 6); this.floor(h * 0.7);
    const u = this.unit(0.62);
    for (const [i, x] of [0.22, 0.79].entries()) this.player({ ...f.mates[(i + 1) % f.mates.length]!, me: false }, this.kitOf(f, f.mates[(i + 1) % f.mates.length]!), w * x, h * 0.86, u * 0.9, time + i, { gesture: 'sentado' }, 0, i === 1);
    this.block(0, h * 0.86 - u * 5.4, w, u * 1.1, '#a87450');
    const hot = f.mood === 'mal';
    this.player({ ...f.me, me: true }, this.kitOf(f, f.me), w * 0.5, h * 0.92, u * 1.18, time, { gesture: hot ? 'encara' : f.talking ? 'palma' : 'firme' });
    if (!f.still) for (let i = 0; i < 2; i++) { const p = (time * 0.7 + i * 0.5) % 1; this.block(w * 0.5 + (i ? 1 : -1) * u * 3.8, h * 0.92 - u * (26 - p * 9), u * 0.7, u, `rgba(159,220,244,${1 - p})`); }
  }
  /** Manos al centro y al campo. */
  private huddle(f: LockerFrame, t: number, time: number): void {
    const { w, h } = this;
    this.wall(f, h * 0.5, 10); this.floor(h * 0.5); this.scoreboard(f, w * 0.5, h * 0.24);
    const u = this.unit(0.42);
    const beat = f.still ? 0 : Math.max(0, Math.sin(t * 7)) * u * 1.4;
    const ring = [...f.mates.slice(0, 3), ...f.mates.slice(3, 6)];
    ring.slice(0, 3).forEach((m, i) => this.player({ ...m, me: false }, this.kitOf(f, m), w * (0.34 + i * 0.16), h * 0.68 - beat, u * 0.94, time + i, { gesture: 'anima' }, 0, i > 1));
    this.person(this.boss(f), w * 0.26, h * 0.76, u, time, { gesture: 'aplaude' });
    ring.slice(3).forEach((m, i) => this.player({ ...m, me: false }, this.kitOf(f, m), w * [0.4, 0.66, 0.76][i]!, h * 0.84 - beat, u * 1.06, time + i, { gesture: 'anima' }, 0, i > 0));
    this.player({ ...f.me, me: true }, this.kitOf(f, f.me), w * 0.53, h * 0.88 - beat, u * 1.14, time, { gesture: 'anima' });
  }
}
