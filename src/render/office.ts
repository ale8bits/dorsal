import type { Gesture, KitColors, Look } from '../types/index.ts';
import { Backdrop, ease, GOLD, INK, seat, type Cast } from './backdrop.ts';

export type OfficeShot = 'pasillo' | 'entrada' | 'mesa' | 'director' | 'presidente' | 'tu' | 'agente' | 'espera' | 'acuerdo' | 'portazo';
export interface OfficeFrame {
  shot: OfficeShot; kit: KitColors; crest: string; name: string;
  me: Look; agent: Look; boss: Look; chief: Look;
  who: string; talking: boolean;
  mood: 'calma' | 'bien' | 'mal' | 'duda';
  /** De 0 a 1: cuánto aprieta la sala. */
  tension: number;
  /** Suena el teléfono de tu agente. */
  phone?: boolean;
  /** Sin vaivén de cámara. */
  still?: boolean;
}
const WOOD = '#3b2a22';
const WOOD2 = '#46332a';
const DARK = '#15100f';

/** El despacho donde se negocia. La cámara cambia de sitio según quién habla y se acerca cuando la cosa se tensa. */
export class OfficeStage extends Backdrop {
  draw(f: OfficeFrame, t: number, time: number): void {
    this.fit();
    this.block(0, 0, this.w, this.h, DARK);
    const { ctx, w, h } = this;
    const push = f.still ? 0 : Math.min(1, t / 9) * 0.05 + f.tension * 0.05;
    ctx.save();
    ctx.translate(w / 2, h * 0.36); ctx.scale(1 + push, 1 + push); ctx.translate(-w / 2, -h * 0.36);
    if (f.shot === 'pasillo') this.corridor(f, t, time);
    else if (f.shot === 'espera') this.waiting(f, t, time);
    else if (f.shot === 'entrada') this.arrival(f, t, time);
    else if (f.shot === 'mesa') this.across(f, time);
    else if (f.shot === 'director' || f.shot === 'presidente') this.close(f, time);
    else if (f.shot === 'tu' || f.shot === 'agente') this.reverse(f, time);
    else if (f.shot === 'acuerdo') this.handshake(f, t, time);
    else this.walkout(f, t, time);
    ctx.restore();
    this.vignette(f.tension, time);
    this.open(t);
  }

  private glow(x: number, y: number, r: number, color: string): void {
    const g = this.ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    this.ctx.fillStyle = g; this.ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /** La luz se cierra y se enrojece cuando se les acaba la paciencia. */
  private vignette(k: number, time: number): void {
    const { ctx, w, h } = this;
    const beat = k > 0.6 ? (0.5 + 0.5 * Math.sin(time * 6)) * 0.12 : 0;
    const g = ctx.createRadialGradient(w / 2, h * 0.36, h * (0.42 - k * 0.12), w / 2, h * 0.36, w * 0.66);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(${Math.round(20 + k * 60)},4,8,${0.55 + k * 0.25 + beat})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  private outline(x: number, y: number, s: number): void {
    const p = (px: number, py: number): [number, number] => [x + (px - 25) * s, y + (py - 29) * s];
    const { ctx } = this;
    ctx.beginPath(); ctx.moveTo(...p(3, 4)); ctx.lineTo(...p(47, 4)); ctx.lineTo(...p(47, 31));
    ctx.bezierCurveTo(...p(47, 44), ...p(36, 52), ...p(25, 56)); ctx.bezierCurveTo(...p(14, 52), ...p(3, 44), ...p(3, 31)); ctx.closePath();
  }
  /** El mismo escudo de los menús, en grande. `s` es la escala: mide 50 × 58. */
  private shield(f: OfficeFrame, x: number, y: number, s: number): void {
    const { ctx } = this;
    const { primary: a, secondary: b, pattern } = f.kit;
    ctx.save(); this.outline(x, y, s); ctx.clip();
    const r = (px: number, py: number, pw: number, ph: number, c: string) => this.block(x + (px - 25) * s, y + (py - 29) * s, pw * s, ph * s, c);
    r(0, 0, 50, 60, a);
    if (pattern === 'rayas') for (const k of [8, 22, 36]) r(k, 0, 7, 60, b);
    else if (pattern === 'franja') r(18, 0, 14, 60, b);
    else if (pattern === 'mitades') r(25, 0, 25, 60, b);
    else r(0, 0, 50, 13, b);
    r(0, 22, 50, 17, '#11201cdd');
    ctx.restore();
    this.outline(x, y, s); ctx.lineWidth = 3.5 * s; ctx.strokeStyle = INK; ctx.stroke();
    this.text(f.crest, x, y + 1.5 * s, 13 * s, '#ffffff', 40 * s);
  }

  /** Pared noble: madera, escudo iluminado, vitrina, camisetas enmarcadas, ventana al estadio y reloj. */
  private wall(f: OfficeFrame, floor: number, big = 1, bare = false): void {
    const { w, h } = this;
    const n = 14;
    for (let i = 0; i < n; i++) this.block(i * w / n, 0, w / n + 1, floor, i % 2 ? WOOD : WOOD2);
    for (let i = 0; i <= n; i++) this.block(i * w / n - 1, 0, 2, floor, '#2a1d18');
    this.block(0, 0, w, h * 0.022, INK); this.block(0, h * 0.022, w, h * 0.012, f.kit.primary); this.block(0, h * 0.034, w, h * 0.005, f.kit.secondary);
    // El escudo manda en la sala.
    const s = h * 0.0068 * big;
    this.glow(w / 2, h * 0.24, h * 0.42, 'rgba(255,226,160,.34)');
    this.shield(f, w / 2, h * 0.24, s);
    // Vitrina con copas, a la izquierda.
    const [vx, vw] = [w * 0.045, w * 0.17];
    this.block(vx, h * 0.09, vw, h * 0.33, INK); this.block(vx + 4, h * 0.09 + 4, vw - 8, h * 0.33 - 8, '#241a1a'); this.glow(vx + vw / 2, h * 0.2, vw * 0.7, 'rgba(255,220,140,.3)');
    for (let r = 0; r < 3; r++) {
      const y = h * (0.185 + r * 0.105);
      this.block(vx + 4, y, vw - 8, 3, '#8d6a4a');
      for (let i = 0; i < 4; i++) { const [cx, c] = [vx + vw * (0.17 + i * 0.22), seat(i + r * 5) > 0.45 ? GOLD : '#dfe6ee']; const k = h * (0.012 + seat(i * 3 + r) * 0.006); this.block(cx - k, y - k * 3.6, k * 2, k * 1.8, c); this.block(cx - k * 0.3, y - k * 1.8, k * 0.6, k, c); this.block(cx - k * 0.8, y - k * 0.8, k * 1.6, k * 0.8, c); }
    }
    // Camisetas enmarcadas a los lados del escudo.
    for (const [x, num] of [[0.29, '9'], [0.71, '7']] as const) {
      if (bare && x > 0.5) continue;
      const [cx, cw, cy, ch] = [w * x, h * 0.17, h * 0.12, h * 0.21];
      this.block(cx - cw / 2, cy, cw, ch, GOLD); this.block(cx - cw / 2 + 4, cy + 4, cw - 8, ch - 8, '#efe7d6');
      this.block(cx - cw * 0.36, cy + ch * 0.2, cw * 0.72, ch * 0.2, f.kit.primary); this.block(cx - cw * 0.24, cy + ch * 0.2, cw * 0.48, ch * 0.62, f.kit.primary); this.block(cx - cw * 0.05, cy + ch * 0.2, cw * 0.1, ch * 0.62, f.kit.secondary);
      this.text(num, cx, cy + ch * 0.53, ch * 0.3, f.kit.text);
    }
    // Ventanal: el estadio encendido, de noche.
    const [x, y, ww, hh] = [w * 0.785, h * 0.09, w * 0.17, h * 0.33];
    this.block(x, y, ww, hh, INK); this.block(x + 4, y + 4, ww - 8, hh - 8, '#0d1734');
    for (let i = 0; i < 12; i++) this.block(x + 8 + seat(i) * (ww - 18), y + 8 + seat(i + 20) * hh * 0.4, 2, 2, '#cfd9ff');
    this.block(x + ww * 0.1, y + hh * 0.66, ww * 0.8, hh * 0.2, '#28324f'); this.block(x + ww * 0.14, y + hh * 0.7, ww * 0.72, hh * 0.05, f.kit.primary); this.block(x + 4, y + hh * 0.86, ww - 8, hh * 0.13, '#0a1020');
    for (const k of [0.16, 0.84]) { this.block(x + ww * k - 1, y + hh * 0.44, 3, hh * 0.24, '#56617f'); this.block(x + ww * k - 7, y + hh * 0.4, 15, 7, '#fff7d6'); this.glow(x + ww * k, y + hh * 0.42, ww * 0.26, 'rgba(255,247,214,.5)'); }
    this.block(x + ww / 2 - 2, y, 4, hh, INK);
  }
  private clock(x: number, y: number, r: number, time: number, f: OfficeFrame): void {
    const { ctx } = this;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r * 1.14, 0, 7); ctx.fill();
    ctx.fillStyle = f.tension > 0.6 ? '#ffd9cf' : '#f3ecd9'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; this.block(x + Math.cos(a) * r * 0.82 - 1.5, y + Math.sin(a) * r * 0.82 - 1.5, 3, 3, INK); }
    const hand = (a: number, k: number, lw: number, c: string) => { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(a) * r * k, y - Math.cos(a) * r * k); ctx.stroke(); };
    hand(-0.9, 0.5, r * 0.12, INK); hand(0.35, 0.72, r * 0.08, INK); hand(Math.floor(time) * Math.PI / 30, 0.82, r * 0.05, '#c0392b');
  }
  private suit(look: Look, suit: string, me = false): Cast { return { look, suit, me }; }
  private boss = (f: OfficeFrame): Cast => this.suit(f.boss, '#232b3d');
  private chief = (f: OfficeFrame): Cast => this.suit(f.chief, '#3a2430');
  private agent = (f: OfficeFrame): Cast => this.suit(f.agent, '#6a6f7a');
  private mine = (f: OfficeFrame): Cast => this.suit(f.me, '#2d3a55', true);
  /** Cómo se mueve cada uno según el ambiente. */
  private bossPose(f: OfficeFrame): { gesture?: Gesture } {
    if (f.who !== 'director') return f.mood === 'mal' ? { gesture: 'firme' } : {};
    return f.mood === 'mal' ? { gesture: 'encara' } : f.mood === 'bien' ? { gesture: 'aplaude' } : f.talking ? { gesture: 'palma' } : f.mood === 'duda' ? { gesture: 'firme' } : {};
  }

  /** Mesa larga con papeles, agua y banderines del club. */
  private desk(f: OfficeFrame, y: number, depth: number): void {
    const { w, h } = this;
    this.block(w * 0.07, y - 4, w * 0.86, depth + 8, INK); this.block(w * 0.072, y, w * 0.856, depth * 0.5, '#7b4f35'); this.block(w * 0.072, y + depth * 0.5, w * 0.856, depth * 0.5, '#5d3a28'); this.block(w * 0.072, y, w * 0.856, 4, '#a87450');
    for (const x of [0.36, 0.52, 0.64]) { this.block(w * x, y + depth * 0.1, w * 0.06, depth * 0.24, '#f5f0e2'); for (let i = 0; i < 3; i++) this.block(w * x + 5, y + depth * (0.14 + i * 0.06), w * 0.045, 2, '#8d8a80'); }
    for (const x of [0.31, 0.61]) { this.block(w * x, y - h * 0.035, h * 0.018, h * 0.045, '#bfe3f2cc'); this.block(w * x, y - h * 0.016, h * 0.018, h * 0.026, '#7dc0dccc'); }
    for (const x of [0.17, 0.83]) { this.block(w * x - 1.5, y - h * 0.12, 3, h * 0.125, '#d9d2c0'); this.block(w * x, y - h * 0.12, h * 0.07, h * 0.026, f.kit.primary); this.block(w * x, y - h * 0.094, h * 0.07, h * 0.02, f.kit.secondary); }
  }

  /** Pasillo: tú y tu agente hacia la puerta con el escudo. */
  private corridor(f: OfficeFrame, t: number, time: number): void {
    const { w, h, ctx } = this;
    this.block(0, 0, w, h * 0.6, '#2a2430'); this.block(0, h * 0.6, w, h * 0.4, '#1d1a24');
    for (let i = 0; i < 5; i++) { const x = w * (0.02 + i * 0.13); this.block(x, h * 0.12, w * 0.1, h * 0.24, GOLD); this.block(x + 4, h * 0.12 + 4, w * 0.1 - 8, h * 0.24 - 8, ['#3d5a48', '#4a4766', '#6a4a3c'][i % 3]!); for (let k = 0; k < 5; k++) this.block(x + w * (0.014 + k * 0.016), h * (0.24 + seat(i + k) * 0.02), w * 0.012, h * 0.09, k % 2 ? f.kit.primary : f.kit.secondary); this.glow(x + w * 0.05, h * 0.1, h * 0.16, 'rgba(255,230,170,.28)'); }
    this.block(0, h * 0.5, w, h * 0.014, f.kit.primary);
    // Alfombra con los colores del club.
    ctx.fillStyle = f.kit.primary; ctx.beginPath(); ctx.moveTo(0, h * 0.68); ctx.lineTo(w * 0.8, h * 0.63); ctx.lineTo(w * 0.9, h * 0.63); ctx.lineTo(w * 0.86, h * 0.8); ctx.lineTo(0, h * 0.86); ctx.fill();
    // La puerta se abre cuando llegáis.
    const k = ease((t - 2.6) / 1.1);
    const [dx, dw] = [w * 0.74, w * 0.2];
    this.block(dx - 8, h * 0.08, dw + 16, h * 0.56, INK); this.block(dx, h * 0.095, dw, h * 0.545, '#ffe9b8');
    if (k > 0) this.glow(dx + dw / 2, h * 0.36, h * 0.6 * k, 'rgba(255,233,184,.5)');
    for (const side of [0, 1]) { const pw = dw / 2 * (1 - k * 0.88); const px = side ? dx + dw - pw : dx; this.block(px, h * 0.095, pw, h * 0.545, '#5a3b2a'); this.block(px + pw * 0.14, h * 0.13, pw * 0.72, h * 0.2, '#4a2f22'); this.block(px + pw * 0.14, h * 0.37, pw * 0.72, h * 0.22, '#4a2f22'); this.block(side ? px + pw * 0.06 : px + pw * 0.84, h * 0.37, pw * 0.1, h * 0.03, GOLD); }
    this.block(dx + dw * 0.1, h * 0.012, dw * 0.8, h * 0.055, GOLD); this.text(f.name.toUpperCase(), dx + dw / 2, h * 0.041, h * 0.03, INK, dw * 0.74);
    this.shield(f, w * 0.69, h * 0.24, h * 0.0024);
    const u = this.unit(0.46);
    const go = Math.min(1, t / 3.4);
    const speed = go < 1 ? 3.6 : 0;
    this.person(this.agent(f), w * (0.02 + go * 0.5), h * 0.7, u, time, f.talking && !speed ? { gesture: 'palma' } : {}, speed);
    this.person(this.mine(f), w * (0.14 + go * 0.5), h * 0.74, u, time + 0.4, {}, speed);
  }
  /** Tu agente entra solo: tú esperas fuera. */
  private waiting(f: OfficeFrame, t: number, time: number): void {
    const { w, h } = this;
    this.block(0, 0, w, h * 0.6, '#2a2430'); this.block(0, h * 0.6, w, h * 0.4, '#1d1a24'); this.block(0, h * 0.5, w, h * 0.014, f.kit.primary);
    this.block(w * 0.4, h * 0.08, w * 0.2, h * 0.55, INK); this.block(w * 0.406, h * 0.095, w * 0.188, h * 0.535, '#5a3b2a'); this.block(w * 0.498, h * 0.095, w * 0.004, h * 0.535, '#ffe9b8');
    this.shield(f, w * 0.5, h * 0.25, h * 0.0034);
    this.clock(w * 0.75, h * 0.2, h * 0.085, time * 6, f);
    for (let i = 0; i < 3; i++) { this.block(w * (0.66 + i * 0.07), h * 0.5, w * 0.06, h * 0.1, f.kit.primary); this.block(w * (0.66 + i * 0.07), h * 0.6, w * 0.06, h * 0.03, INK); }
    // Das vueltas; al hablar tu agente, ya está fuera contigo.
    const u = this.unit(0.46);
    const x = Math.sin(t * 0.9);
    if (f.who === 'agente') { this.person(this.agent(f), w * 0.55, h * 0.7, u, time, f.talking ? { gesture: 'palma' } : {}, 0, true); this.person(this.mine(f), w * 0.36, h * 0.72, u, time); }
    else this.person(this.mine(f), w * (0.4 + x * 0.17), h * 0.72, u, time, {}, 2.6, Math.cos(t * 0.9) < 0);
  }
  /** Plano general: entráis y todos os miran. */
  private arrival(f: OfficeFrame, t: number, time: number): void {
    const { w, h } = this;
    this.wall(f, h * 0.5, 1.05); this.block(0, h * 0.5, w, h * 0.5, '#2b211f');
    for (let i = 0; i < 9; i++) this.block(0, h * (0.5 + i * 0.06), w, 2, '#231a18');
    const u = this.unit(0.34);
    this.person(this.chief(f), w * 0.6, h * 0.585, u, time, { gesture: 'firme' }, 0, true);
    this.person(this.boss(f), w * 0.42, h * 0.6, u, time, this.bossPose(f), 0, true);
    this.desk(f, h * 0.5, h * 0.12);
    const go = Math.min(1, t / 2.6);
    const speed = go < 1 ? 3.2 : 0;
    this.person(this.agent(f), w * (-0.12 + go * 0.27), h * 0.72, u * 1.15, time, {}, speed);
    this.person(this.mine(f), w * (-0.03 + go * 0.31), h * 0.76, u * 1.2, time + 0.3, {}, speed);
  }
  /** Por encima de vuestros hombros: ellos enfrente, con el escudo detrás. */
  private across(f: OfficeFrame, time: number): void {
    const { w, h } = this;
    this.wall(f, h * 0.52, 1.15);
    const u = this.unit(0.52);
    this.person(this.chief(f), w * 0.63, h * 0.665, u * 0.94, time, f.who === 'presidente' && f.talking ? { gesture: 'palma' } : { gesture: f.mood === 'bien' ? 'aplaude' : 'firme' }, 0, true);
    this.person(this.boss(f), w * 0.4, h * 0.68, u, time, this.bossPose(f), 0, true);
    this.desk(f, h * 0.5, h * 0.22);
    // Vosotros, de espaldas y cerca.
    const near = this.unit(0.86);
    this.person(this.mine(f), w * 0.2, h * 1.12, near, time, { facing: -1.2 }, 0, false, false);
    this.person(this.agent(f), w * 0.84, h * 1.14, near, time + 1, { facing: -1.2 }, 0, false, false);
  }
  /** Primer plano de quien manda. Cuanto menos paciencia, más encima lo tienes. */
  private close(f: OfficeFrame, time: number): void {
    const { w, h } = this;
    const u = this.unit(0.92 + f.tension * 0.16);
    this.ctx.save(); this.ctx.translate(w * 0.5, h * 0.24); this.ctx.scale(1.45, 1.45); this.ctx.translate(-w * 0.5, -h * 0.24); this.wall(f, h, 1.15, f.shot === 'director'); this.ctx.restore();
    this.block(0, 0, w, h, 'rgba(12,8,10,.42)');
    const chief = f.shot === 'presidente';
    if (!chief) this.clock(w * 0.8, h * 0.2, h * 0.1, time, f);
    const shake = f.still || f.mood !== 'mal' ? 0 : Math.sin(time * 34) * u * 0.12;
    this.person(chief ? this.chief(f) : this.boss(f), w * 0.5 + shake, h * 0.98, u, time, chief ? (f.talking ? { gesture: 'palma' } : { gesture: 'firme' }) : this.bossPose(f), 0, true);
    this.block(0, h * 0.72, w, h * 0.3, '#5d3a28'); this.block(0, h * 0.72, w, 5, '#a87450');
  }
  /** Contraplano: tu agente y tú, con la puerta detrás. */
  private reverse(f: OfficeFrame, time: number): void {
    const { w, h } = this;
    for (let i = 0; i < 10; i++) this.block(i * w / 10, 0, w / 10 + 1, h, i % 2 ? '#33272c' : '#3a2d32');
    this.block(w * 0.4, h * 0.02, w * 0.2, h, INK); this.block(w * 0.406, h * 0.035, w * 0.188, h, '#5a3b2a'); this.block(w * 0.498, 0, w * 0.004, h, INK);
    for (const x of [0.06, 0.8]) { this.block(w * x, h * 0.08, w * 0.14, h * 0.26, GOLD); this.block(w * x + 4, h * 0.08 + 4, w * 0.14 - 8, h * 0.26 - 8, '#3d5a48'); for (let k = 0; k < 6; k++) this.block(w * (x + 0.014 + k * 0.019), h * 0.19, w * 0.014, h * 0.11, k % 2 ? f.kit.primary : f.kit.secondary); }
    const mine = f.shot === 'tu';
    const u = this.unit(0.8);
    const sweat = f.tension > 0.6;
    this.person(this.agent(f), w * (mine ? 0.68 : 0.58), h * (mine ? 0.9 : 0.94), u * (mine ? 0.88 : 1.06), time, f.phone ? { gesture: 'saludo' } : !mine && f.talking ? { gesture: 'palma' } : {}, 0, !mine);
    this.person(this.mine(f), w * (mine ? 0.42 : 0.3), h * (mine ? 0.94 : 0.9), u * (mine ? 1.06 : 0.88), time, mine && f.talking ? { gesture: 'palma' } : {}, 0, false);
    if (sweat) { const [x, y] = [w * (mine ? 0.42 : 0.3) - u * 4.6, h * (mine ? 0.94 : 0.9) - u * (23 - (time * 3) % 5)]; this.block(x, y, u * 0.9, u * 1.3, '#9fdcf4'); }
    this.block(0, h * 0.72, w, h * 0.3, '#5d3a28'); this.block(0, h * 0.72, w, 5, '#a87450');
    if (f.phone) { const [x, y] = [w * (mine ? 0.8 : 0.72), h * 0.7]; const s = Math.sin(time * 40) * 3; this.block(x + s, y, h * 0.05, h * 0.026, INK); this.block(x + s + 3, y + 3, h * 0.05 - 6, h * 0.026 - 6, '#8fe0ff'); this.glow(x, y, h * 0.12, 'rgba(143,224,255,.4)'); }
  }
  /** Apretón de manos y foto con los flashes. */
  private handshake(f: OfficeFrame, t: number, time: number): void {
    const { w, h } = this;
    this.wall(f, h * 0.55, 1.15); this.block(0, h * 0.55, w, h * 0.45, '#2b211f');
    const u = this.unit(0.56);
    const k = ease(t / 1.1);
    const shake = { gesture: k < 1 ? undefined : 'saludo' as const };
    this.person(this.agent(f), w * 0.2, h * 0.73, u * 0.92, time, { gesture: 'aplaude' }); this.person(this.chief(f), w * 0.8, h * 0.73, u * 0.92, time, { gesture: 'aplaude' }, 0, true);
    this.person(this.mine(f), w * 0.5 - u * (18 - k * 11.6), h * 0.76, u, time, shake.gesture ? { gesture: shake.gesture } : {}, k < 1 ? 3 : 0);
    this.person(this.boss(f), w * 0.5 + u * (18 - k * 11.6), h * 0.76, u, time, shake.gesture ? { gesture: shake.gesture } : {}, k < 1 ? 3 : 0, true);
    for (let i = 0; i < 3; i++) { const p = (time * 0.7 + i * 0.41) % 1; if (t > 1 && p < 0.07 && !f.still) this.glow(w * (0.15 + i * 0.35), h * 0.5, h * 0.6, 'rgba(255,255,255,.4)'); }
  }
  /** Se levantan y se van. Os quedáis solos con el escudo. */
  private walkout(f: OfficeFrame, t: number, time: number): void {
    const { w, h } = this;
    this.wall(f, h * 0.52, 1.15);
    const u = this.unit(0.52);
    const go = Math.min(1, t / 2.6);
    if (go < 1) { this.person(this.chief(f), w * (0.63 + go * 0.5), h * 0.665, u * 0.94, time, {}, 3); this.person(this.boss(f), w * (0.4 + go * 0.72), h * 0.68, u, time, {}, 3.4); }
    this.desk(f, h * 0.5, h * 0.22);
    const near = this.unit(0.86);
    this.person(this.mine(f), w * 0.2, h * 1.12, near, time, { facing: -1.2, gesture: 'cabizbajo' }, 0, false, false);
    this.person(this.agent(f), w * 0.84, h * 1.14, near, time + 1, { facing: -1.2 }, 0, false, false);
  }
}
