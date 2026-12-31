import type { AwardId } from '../types/index.ts';
import { Backdrop, ease, GOLD, INK, seat, type Cast } from './backdrop.ts';

export interface GalaFrame {
  shot: 'alfombra' | 'casa' | 'sala' | 'pantalla' | 'premio' | 'butaca';
  award?: AwardId | undefined; title?: string | undefined; names?: string[] | undefined; winner?: Cast | undefined;
  faces?: { name: string; club: string; note: string; cast: Cast }[] | undefined;
  talking: boolean; colors: [string, string];
}
const HOST: Cast = { look: { skin: 2, hair: 5, hairColor: 1 }, suit: '#7a1f3d', me: false };

/** Decorados de la gala en el mismo estilo de bloques. `t`: segundos desde que empezó el plano. */
export class GalaStage extends Backdrop {
  draw(f: GalaFrame, t: number, time: number): void {
    this.fit();
    if (f.shot === 'alfombra') this.carpet(f, t, time);
    else if (f.shot === 'casa') this.home(f, time);
    else if (f.shot === 'butaca') this.seats(f, t, time);
    else this.theatre(f, t, time);
    this.open(t);
  }

  private carpet(f: GalaFrame, t: number, time: number): void {
    const { ctx, w, h } = this;
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0d1030'); sky.addColorStop(1, '#3a2350');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // Fachada del teatro con ventanales encendidos.
    this.block(0, h * 0.14, w, h * 0.5, '#6d5a4a'); this.block(0, h * 0.14, w, h * 0.03, '#8d7660');
    const n = Math.ceil(w / 90);
    for (let i = 0; i < n; i++) { const x = (i + 0.5) * w / n; this.block(x - 22, h * 0.24, 44, h * 0.26, INK); this.block(x - 18, h * 0.26, 36, h * 0.23, i % 3 ? '#ffd98a' : '#f3b95c'); this.block(x - 2, h * 0.26, 4, h * 0.23, INK); }
    this.block(0, h * 0.62, w, h * 0.38, '#241a26');
    ctx.fillStyle = '#b3202f'; ctx.beginPath(); ctx.moveTo(w * 0.24, h * 0.62); ctx.lineTo(w * 0.76, h * 0.62); ctx.lineTo(w * 1.02, h); ctx.lineTo(-w * 0.02, h); ctx.fill();
    const u = this.unit(0.5);
    // Fotógrafos a los lados, con sus destellos.
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1; const x = w / 2 + s * (w * 0.3 + (i >> 1) * u * 7);
      this.person({ look: { skin: i % 5, hair: (i * 2) % 7, hairColor: i % 4 }, suit: '#2b303a', me: false }, x, h * 0.7, u * 0.62, time + i, { gesture: 'firme' }, 0, s > 0);
      const flash = seat(i + Math.floor(time * 3.3) * 7);
      if (flash > 0.8) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(x - s * u * 3, h * 0.7 - u * 9, u * 2.4, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, 0, w, h); }
    }
    const walk = ease(t / 1.4);
    if (f.winner) this.person(f.winner, w * (0.2 + 0.24 * walk), h * 0.8, u, time, walk < 1 ? {} : f.talking ? {} : { gesture: 'agradece' }, walk < 1 ? 4 : 0);
    this.person({ look: { skin: 1, hair: 1, hairColor: 2 }, suit: '#1f2f4a', me: false }, w * 0.6, h * 0.8, u, time, f.talking ? { gesture: 'saludo' } : {}, 0, true);
    this.block(w * 0.6 - u * 5.2, h * 0.8 - u * 12.4, u * 1.4, u * 2.4, INK);
  }

  private home(f: GalaFrame, time: number): void {
    const { ctx, w, h } = this;
    this.block(0, 0, w, h, '#2f2a3a'); this.block(0, h * 0.7, w, h * 0.3, '#4a3527'); this.block(0, h * 0.68, w, h * 0.03, '#1d1826');
    this.block(w * 0.08, h * 0.12, w * 0.13, h * 0.2, INK); this.block(w * 0.085, h * 0.13, w * 0.12, h * 0.18, '#7fa66a'); // foto
    const [x, y, tw, th] = [w * 0.62, h * 0.16, w * 0.32, h * 0.36];
    this.block(x - 6, y - 6, tw + 12, th + 12, INK); this.block(x, y, tw, th, '#321a3f'); this.block(x, y + th * 0.72, tw, th * 0.28, '#8a2434');
    this.trophy('balon-de-oro', x + tw / 2, y + th * 0.6, th * 0.022, time);
    this.block(x + tw * 0.2, h * 0.6, tw * 0.6, h * 0.1, '#1d1826');
    const glow = ctx.createRadialGradient(x + tw / 2, y + th / 2, 10, x + tw / 2, y + th / 2, w * 0.6);
    glow.addColorStop(0, `rgba(170,140,255,${0.26 + Math.sin(time * 5) * 0.04})`); glow.addColorStop(1, 'rgba(170,140,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
    const u = this.unit(0.48);
    const floor = h * 0.8;
    this.block(w * 0.06, floor - u * 15, w * 0.5, u * 11, '#7a3b3b'); this.block(w * 0.06, floor - u * 15, w * 0.5, u * 1.4, '#96504c');
    const family: Cast[] = [{ look: { skin: f.winner?.look.skin ?? 1, hair: 5, hairColor: 0 }, suit: '#c98a3a', me: false }, ...(f.winner ? [f.winner] : []), { look: { skin: f.winner?.look.skin ?? 1, hair: 0, hairColor: 0 }, suit: '#4d6b8a', me: false }];
    family.forEach((c, i) => this.person({ ...c, suit: c.me ? '#3f7d4f' : c.suit }, w * (0.16 + i * 0.15), floor, u, time, i === 0 && f.talking ? { gesture: 'saludo' } : {}, 0, false, false));
    this.block(w * 0.06, floor - u * 6.5, w * 0.5, u * 5.5, '#8a4644'); this.block(w * 0.04, floor - u * 11, u * 3, u * 10.5, '#6b3232'); this.block(w * 0.55, floor - u * 11, u * 3, u * 10.5, '#6b3232');
  }

  private theatre(f: GalaFrame, t: number, time: number): void {
    const { ctx, w, h } = this;
    const floor = h * 0.7;
    this.block(0, 0, w, h, '#1b0f22');
    const back = ctx.createRadialGradient(w / 2, h * 0.3, 10, w / 2, h * 0.3, w * 0.6); back.addColorStop(0, '#5a2a63'); back.addColorStop(1, '#1b0f22');
    ctx.fillStyle = back; ctx.fillRect(0, 0, w, floor);
    this.block(0, floor, w, h * 0.12, '#8a5a34'); this.block(0, floor, w, 4, '#c98f55'); this.block(0, floor + h * 0.1, w, h * 0.2, '#0c0810');
    for (let i = 0; i < 12; i++) this.block(i * w / 12, floor + 4, 2, h * 0.1, '#6f4526');
    const [sx, sy, sw, sh] = [w * 0.2, h * 0.05, w * 0.6, h * 0.5];
    const screen = f.shot === 'pantalla';
    if (screen || f.shot === 'sala') {
      this.block(sx - 6, sy - 6, sw + 12, sh + 12, GOLD); this.block(sx, sy, sw, sh, '#0f1326');
      if (f.names) this.names(f, sx, sy, sw, sh, t);
      else if (screen && f.faces) this.faces(f, sx, sy, sw, sh, t, time);
      else { this.trophy(f.award ?? 'balon-de-oro', w / 2, sy + sh * 0.66, sh * 0.026, time); this.text(f.title ?? 'La gala', w / 2, sy + sh * 0.87, Math.min(sh * 0.13, sw * 0.07), '#ffe7ad', sw * 0.92); }
    }
    this.curtains(w, floor);
    const u = this.unit(screen ? 0.36 : 0.44);
    if (f.shot === 'premio' && f.winner) {
      this.beam(w * 0.5, floor + u * 2, w * 0.13);
      const walk = ease(t / 1.3);
      const at = w * (0.16 + 0.34 * walk);
      const big = this.unit(0.62);
      this.trophy(f.award ?? 'balon-de-oro', w * 0.5 + big * 8.5, floor + big * 1.4, big * 0.5, time);
      this.person(f.winner, at, floor + big * 1.4, big, time, walk < 1 ? {} : t > 1.6 && !f.talking ? { gesture: 'agradece' } : { gesture: 'saludo' }, walk < 1 ? 5 : 0);
      if (t > 1.2) this.confetti(f.colors, t - 1.2);
      if (f.title) { const size = Math.min(h * 0.1, w * 0.06); ctx.lineWidth = size * 0.18; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.font = `800 ${size}px Bahnschrift, Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(f.title, w / 2, h * 0.09, w * 0.8); this.text(f.title, w / 2, h * 0.09, size, '#ffe7ad', w * 0.8); }
    }
    const lectern = w * (f.shot === 'premio' ? 0.83 : 0.13);
    this.person(HOST, lectern, floor + u, u, time, f.talking && f.shot !== 'premio' ? { gesture: 'saludo' } : f.shot === 'premio' ? { gesture: 'aplaude' } : {}, 0, f.shot === 'premio');
    this.block(lectern - u * 3.4, floor - u * 7.6, u * 6.8, u * 9, INK); this.block(lectern - u * 3, floor - u * 7.2, u * 6, u * 8.4, '#5c3b22'); this.block(lectern - u, floor - u * 5, u * 2, u * 2, GOLD);
    this.crowd(h * 0.86, u * 0.8, time, f.shot === 'premio');
  }

  private curtains(w: number, floor: number): void {
    for (const side of [0, 1]) for (let i = 0; i < 5; i++) { const fold = w * 0.022; const x = side ? w - (i + 1) * fold : i * fold; this.block(x, 0, fold, floor + 6, i % 2 ? '#8f1d33' : '#b32a42'); }
    for (let i = 0; i < 16; i++) this.block(i * w / 16, 0, w / 16 + 1, this.h * (i % 2 ? 0.035 : 0.05), i % 2 ? '#8f1d33' : '#b32a42');
  }
  private beam(x: number, y: number, r: number): void {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(255,236,180,.16)'; ctx.beginPath(); ctx.moveTo(x - r * 0.18, 0); ctx.lineTo(x + r * 0.18, 0); ctx.lineTo(x + r, y); ctx.lineTo(x - r, y); ctx.fill();
    ctx.fillStyle = 'rgba(255,236,180,.3)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.2, 0, 0, 7); ctx.fill();
  }
  private faces(f: GalaFrame, x: number, y: number, w: number, h: number, t: number, time: number): void {
    const { ctx } = this;
    this.text(f.title ?? '', x + w / 2, y + h * 0.11, Math.min(h * 0.13, w * 0.07), GOLD, w * 0.9);
    f.faces!.forEach((n, i) => {
      const k = ease((t - 0.35 - i * 0.35) / 0.3);
      if (k <= 0) return;
      const cw = w * 0.3; const cx = x + w * (0.18 + i * 0.32); const top = y + h * 0.22;
      ctx.save(); ctx.globalAlpha = k; ctx.beginPath(); ctx.rect(cx - cw / 2, top, cw, h * 0.5); ctx.clip();
      this.block(cx - cw / 2, top, cw, h * 0.5, n.cast.me ? '#4a6420' : '#2a3358');
      const u = h * 0.5 / 17;
      this.person(n.cast, cx, top + h * 0.5 + u * 8, u, time + i);
      ctx.restore(); ctx.globalAlpha = k;
      this.text(n.name, cx, y + h * 0.78, Math.min(h * 0.08, w * 0.038), '#fff', cw); this.text([n.club, n.note].filter(Boolean).join(' · '), cx, y + h * 0.89, Math.min(h * 0.062, w * 0.028), '#b9c3e6', cw); ctx.globalAlpha = 1;
    });
  }
  private names(f: GalaFrame, x: number, y: number, w: number, h: number, t: number): void {
    this.text(f.title ?? '', x + w / 2, y + h * 0.1, Math.min(h * 0.12, w * 0.07), GOLD, w * 0.9);
    f.names!.forEach((name, i) => { if (t < 0.4 + i * 0.12) return; const row = i % 6; this.text(name, x + w * (i < 6 ? 0.27 : 0.73), y + h * (0.24 + row * 0.13), Math.min(h * 0.085, w * 0.04), '#fff', w * 0.45); });
  }

  private seats(f: GalaFrame, t: number, time: number): void {
    const { ctx, w, h } = this;
    this.block(0, 0, w, h, '#1a0d18');
    const u = this.unit(0.6);
    for (let r = 0; r < 3; r++) { const y = h * (0.3 + r * 0.12); for (let i = -1; i < 14; i++) this.fan(i * w / 12 + (r % 2) * w / 24, y, u * (0.42 + r * 0.06), r * 20 + i + 3, time, false); }
    const list = f.faces ?? [];
    list.forEach((n, i) => {
      const x = w * (list.length > 1 ? 0.32 + i * 0.36 : 0.5);
      this.block(x - u * 6, h * 0.86 - u * 17, u * 12, u * 20, '#6b1626'); this.block(x - u * 6, h * 0.86 - u * 17, u * 12, u * 1.2, '#96304a');
      this.person(n.cast, x, h * 0.86, u, time + i, list.length === 1 ? { gesture: 'aplaude' } : { gesture: 'firme' }, 0, i === 1);
      if (list.length > 1) this.text(n.name, x, h * 0.09, Math.min(h * 0.08, w * 0.04), '#ffe7ad', w * 0.34);
    });
    if (list.length > 1) { const k = (Math.sin(t * 2.4) + 1) / 2; ctx.fillStyle = 'rgba(255,236,180,.13)'; ctx.beginPath(); ctx.ellipse(w * (0.32 + k * 0.36), h * 0.55, w * 0.15, h * 0.42, 0, 0, 7); ctx.fill(); }
    this.block(0, h * 0.86, w, h * 0.14, '#0c0810');
  }
  /** Una cabeza del patio de butacas. */
  private fan(x: number, y: number, u: number, i: number, time: number, clap: boolean): void {
    const bob = clap ? Math.abs(Math.sin(time * 6 + i)) * u : 0;
    const hair = ['#0e0b10', '#1c1210', '#2a1a12', '#3a2a18'][i & 3]!;
    this.block(x - u * 5, y - u * 1 - bob, u * 10, u * 10, '#120c16'); this.block(x - u * 3, y - u * 7 - bob, u * 6, u * 7, hair); this.block(x - u * 3, y - u * 7 - bob, u * 6, u, 'rgba(255,220,170,.22)');
    if (clap) { this.block(x - u * 4.6, y - u * 3 - bob * 2, u * 1.6, u * 2.4, '#5b4030'); this.block(x + u * 3, y - u * 3 - bob * 2, u * 1.6, u * 2.4, '#5b4030'); }
  }
  private crowd(y: number, u: number, time: number, clap: boolean): void {
    const step = u * 10.5;
    for (let r = 0; r < 2; r++) for (let i = 0; i * step < this.w + step; i++) this.fan(i * step + (r % 2) * step / 2, y + r * u * 6, u * (1 + r * 0.15), Math.floor(seat(i + r * 50) * 99), time, clap);
  }

  /** Cada premio con su forma: balón, bota, guante, estrella o copa. `y` es la base. */
  private trophy(id: AwardId, x: number, y: number, u: number, time: number): void {
    const { ctx } = this;
    const b = (dx: number, dy: number, w: number, h: number, c: string) => this.block(x + dx * u, y + dy * u, w * u, h * u, c);
    const solid = (dx: number, dy: number, w: number, h: number, c: string) => { b(dx - 0.5, dy - 0.5, w + 1, h + 1, INK); b(dx, dy, w, h, c); };
    solid(-5, -3, 10, 3, '#3a2a1c'); solid(-3, -5, 6, 2, '#6b4a2c');
    if (id === 'balon-de-oro') {
      const disc = (dx: number, dy: number, r: number, c: string) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + dx * u, y + dy * u, r * u, 0, 7); ctx.fill(); };
      disc(0, -11, 6.7, INK); disc(0, -11, 6, GOLD); disc(-1.6, -12.8, 3, '#ffdf7e'); disc(0, -11, 1.6, '#b97d12'); for (let i = 0; i < 5; i++) disc(Math.cos(i * 1.257) * 4.6, -11 + Math.sin(i * 1.257) * 4.6, 1, '#b97d12');
    } else if (id === 'bota-de-oro') { solid(-5, -9, 11, 3.6, GOLD); solid(-5, -14, 5, 6, GOLD); b(-4.4, -13.4, 1.2, 7, '#ffdf7e'); b(1, -8.6, 3, 0.8, '#b97d12'); }
    else if (id === 'yashin') { solid(-4, -12, 8, 7, '#e9eef5'); for (let i = 0; i < 4; i++) solid(-4 + i * 2.1, -16, 1.6, 4.4, '#e9eef5'); b(-3.4, -8, 6.8, 1.2, GOLD); }
    else if (id === 'kopa') { solid(-1.4, -12, 2.8, 7, GOLD); solid(-4.5, -17, 9, 5.5, GOLD); b(-3.8, -16.4, 1.4, 4, '#ffdf7e'); b(-1, -15.6, 2, 3, '#fff7dc'); }
    else { solid(-1.2, -8, 2.4, 3, GOLD); solid(-4.4, -16, 8.8, 8, GOLD); solid(-7, -15, 2, 4.5, GOLD); solid(5, -15, 2, 4.5, GOLD); b(-3.6, -15.4, 1.5, 6.4, '#ffdf7e'); }
    // Destello que recorre el metal.
    const k = (time * 0.5) % 1;
    if (k < 0.4) { ctx.fillStyle = `rgba(255,255,255,${0.9 - k * 2})`; const [gx, gy] = [x + (k * 20 - 4) * u, y - (15 - k * 8) * u]; ctx.fillRect(gx - u * 0.3, gy - u * 2, u * 0.6, u * 4); ctx.fillRect(gx - u * 2, gy - u * 0.3, u * 4, u * 0.6); }
  }
}
