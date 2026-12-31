import type { KitColors, Look } from '../types/index.ts';
import { Backdrop, ease, GOLD, INK, seat } from './backdrop.ts';

export interface Star { look: Look; jersey: number; keeper: boolean; me: boolean; kit: KitColors }
export interface AfterFrame { kind: 'trofeo' | 'camiseta'; star: Star; still: boolean }

/** El final del partido: el trofeo al mejor, o tu camiseta para alguien de la grada. */
export class AfterStage extends Backdrop {
  draw(f: AfterFrame, t: number): void {
    this.fit();
    this.ctx.imageSmoothingEnabled = true;
    if (f.kind === 'trofeo') this.trophy(f, t); else this.gift(f, t);
    this.open(t);
  }
  /** Grada de noche al fondo. */
  private crowd(floor: number, t: number, colors: string[], jump: number): void {
    const { w } = this;
    this.block(0, 0, w, floor, '#141c31');
    const size = Math.max(7, floor / 13);
    const rows = Math.ceil(floor / (size * 1.15));
    for (let r = 0; r < rows; r++) for (let i = 0; i < w / size + 1; i++) {
      const s = seat(i * 7 + r * 131);
      if (s < 0.12) continue;
      const up = Math.max(0, Math.sin(t * 7 + s * 40)) * size * 0.35 * jump;
      const [x, y] = [i * size - (r % 2) * size * 0.5, r * size * 1.15 + size * 0.4 - up];
      this.block(x, y + size * 0.45, size * 0.8, size * 0.7, colors[Math.floor(s * 97) % colors.length]!);
      this.block(x + size * 0.18, y, size * 0.44, size * 0.48, ['#e8b48a', '#c98a5b', '#7c4a2a', '#f6d3b3'][Math.floor(s * 53) % 4]!);
    }
    this.block(0, 0, w, floor, 'rgba(8,12,28,.42)');
  }
  private beam(x: number, k: number, color: string): void {
    const { ctx, h } = this;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 6, 0); ctx.lineTo(x + 6, 0); ctx.lineTo(this.w / 2 + k, h); ctx.lineTo(this.w / 2 - k, h); ctx.fill();
  }
  private trophy(f: AfterFrame, t: number): void {
    const { w, h } = this;
    const { kit } = f.star;
    this.crowd(h * 0.5, t, [kit.primary, kit.secondary, '#f3ecd9', '#39456b'], f.still ? 0 : 1);
    // Panel de patrocinadores y suelo.
    this.block(0, h * 0.5, w, h * 0.3, '#0f1730'); this.block(0, h * 0.5, w, h * 0.012, GOLD);
    for (let i = 0; i < 6; i++) this.text(i % 2 ? 'VOLTA SPORT' : 'DORSAL', w * (0.09 + i * 0.165), h * 0.555, h * 0.028, i % 2 ? '#6f7fb0' : '#ffd166', w * 0.13);
    this.block(0, h * 0.79, w, h * 0.21, '#2f7d3c'); for (let i = 0; i < 6; i++) if (i % 2) this.block(i * w / 6, h * 0.79, w / 6, h * 0.21, '#37894a');
    this.beam(w * 0.12, w * 0.2, 'rgba(255,240,190,.30)'); this.beam(w * 0.88, w * 0.2, 'rgba(255,240,190,.30)');
    // Llega andando, lo recibe y lo levanta.
    const k = ease(t / 1.1);
    const u = this.unit(0.7);
    const x = w * (0.2 + k * 0.3);
    const up = t > 1.25;
    this.player(f.star, kit, x, h * 0.93, u, t, up ? { gesture: 'tarjeta', prop: { kind: 'trofeo' } } : {}, k < 0.98 ? 3 : 0);
    if (up && !f.still) {
      if (f.star.me) this.confetti([kit.primary, GOLD], t);
      for (let i = 0; i < 4; i++) if ((t * 1.3 + seat(i) * 3) % 1 < 0.06) { const [fx, fy] = [w * (0.1 + i * 0.27), h * (0.14 + seat(i + 5) * 0.3)]; this.ctx.fillStyle = 'rgba(255,255,255,.85)'; this.ctx.beginPath(); this.ctx.arc(fx, fy, h * 0.03, 0, 7); this.ctx.fill(); }
    }
    this.banner('MEJOR DEL PARTIDO', h * 0.09, h * 0.075, '#ffe7ad', w * 0.9);
  }

  /** La camiseta suelta, colgando de las manos. */
  private shirt(kit: KitColors, jersey: number, x: number, y: number, s: number, tilt: number): void {
    const { ctx } = this;
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
    const cut = (g: number) => { ctx.beginPath(); ctx.moveTo(-s * 0.3 - g, -s * 0.5 - g); ctx.lineTo(s * 0.3 + g, -s * 0.5 - g); ctx.lineTo(s * 0.72 + g, -s * 0.18); ctx.lineTo(s * 0.52 + g, s * 0.06 + g); ctx.lineTo(s * 0.36 + g, -s * 0.06); ctx.lineTo(s * 0.36 + g, s * 0.62 + g); ctx.lineTo(-s * 0.36 - g, s * 0.62 + g); ctx.lineTo(-s * 0.36 - g, -s * 0.06); ctx.lineTo(-s * 0.52 - g, s * 0.06 + g); ctx.lineTo(-s * 0.72 - g, -s * 0.18); ctx.closePath(); ctx.fill(); };
    ctx.fillStyle = INK; cut(s * 0.07); ctx.fillStyle = kit.primary; cut(0);
    ctx.save(); ctx.beginPath(); ctx.rect(-s * 0.36, -s * 0.5, s * 0.72, s * 1.12); ctx.clip();
    if (kit.pattern === 'rayas') for (const k of [-0.27, -0.02, 0.23]) this.block(s * k, -s * 0.5, s * 0.12, s * 1.12, kit.secondary);
    else if (kit.pattern === 'franja') this.block(-s * 0.12, -s * 0.5, s * 0.24, s * 1.12, kit.secondary);
    else if (kit.pattern === 'mitades') this.block(0, -s * 0.5, s * 0.36, s * 1.12, kit.secondary);
    ctx.restore();
    this.block(-s * 0.15, -s * 0.5, s * 0.3, s * 0.09, kit.secondary);
    ctx.font = `800 ${s * 0.52}px Bahnschrift, Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = s * 0.1; ctx.strokeStyle = kit.text === '#ffffff' ? '#0b1512' : '#ffffff'; ctx.strokeText(String(jersey), 0, s * 0.18);
    ctx.fillStyle = kit.text; ctx.fillText(String(jersey), 0, s * 0.18);
    ctx.restore();
  }
  /** Te acercas a la valla, te la quitas y se la das. Quien la recibe no se lo cree. */
  private gift(f: AfterFrame, t: number): void {
    const { w, h } = this;
    const { star } = f;
    const under: KitColors = { primary: '#e9edf2', secondary: star.kit.secondary, pattern: 'liso', text: '#e9edf2' };
    const floor = h * 0.56;
    this.crowd(floor, t, [star.kit.primary, star.kit.secondary, '#f3ecd9'], t > 3 && !f.still ? 1 : 0.35);
    this.block(0, floor, w, h * 0.25, '#1b2540'); this.block(0, floor, w, h * 0.018, '#c9d2da'); for (let i = 0; i < 14; i++) this.block(i * w / 14, floor, w * 0.004, h * 0.1, '#8fa0b5');
    this.block(0, h * 0.8, w, h * 0.2, '#2f7d3c'); this.block(0, h * 0.8, w, h * 0.02, '#f3f6ee');
    const u = this.unit(0.62);
    const given = ease((t - 2.7) / 0.7);
    const got = t > 3.4;
    const [kx, ky] = [w * 0.68, h * 0.71];
    // El niño, tras la valla, con su familia al lado.
    const joy = got && !f.still ? Math.abs(Math.sin(t * 8)) * u * 2.2 : 0;
    const adult = { look: { skin: star.look.skin, hair: 1, hairColor: 1 }, suit: '#5b6b8c', me: false };
    this.person(adult, w * 0.84, h * 0.72, u * 0.86, t, { gesture: got ? 'aplaude' : 'agradece' }, 0, true, false);
    this.player({ look: { skin: 2, hair: 2, hairColor: 1 }, jersey: got ? star.jersey : 0, keeper: false, me: false }, got ? star.kit : { primary: '#8b93a3', secondary: '#3a4a6b', pattern: 'liso', text: '#8b93a3' }, kx, ky - joy, u * 0.62, t, { gesture: got ? 'anima' : 'agradece', id: 'crio' }, 0, true);
    // Valla publicitaria.
    this.block(w * 0.52, h * 0.66, w * 0.48, h * 0.16, INK); this.block(w * 0.525, h * 0.67, w * 0.475, h * 0.14, star.kit.primary); this.text('GRACIAS, AFICIÓN', w * 0.76, h * 0.74, h * 0.055, star.kit.text, w * 0.42);
    const k = ease(t / 1.5);
    const x = w * (0.08 + k * 0.32);
    const off = t > 2.1;
    this.player({ ...star, jersey: off ? 0 : star.jersey, me: true }, off ? under : star.kit, x, h * 0.95, u, t, t > 1.6 && t < 2.1 ? { gesture: 'agradece' } : off && !got ? { gesture: 'palma' } : got ? { gesture: 'aplaude' } : {}, k < 0.98 ? 3 : 0);
    if (off && !got) { const [ax, ay] = [x + u * 7, h * 0.95 - u * 13]; this.shirt(star.kit, star.jersey, ax + (kx - ax) * given, ay + (ky - u * 9 - ay) * given - Math.sin(given * Math.PI) * h * 0.08, u * 6, Math.sin(t * 6) * 0.12); }
    if (got && !f.still) for (let i = 0; i < 5; i++) { const p = (t * 0.6 + i * 0.2) % 1; this.text('♥', kx + Math.sin(i * 2.1 + t) * u * 6, ky - u * 13 - p * h * 0.22, h * 0.05 * (1 - p * 0.5), `rgba(255,90,120,${1 - p})`); }
  }
}
