import type { KitColors, Look, MatchPlayer, TitleId } from '../types/index.ts';
import { Backdrop, ease, GOLD, INK, seat } from './backdrop.ts';
import { SKINS } from './player.ts';
import { drawTrophy, PALE, SILVER, STEEL } from './trophy.ts';

export interface TitleFrame {
  shot: 'cesped' | 'campo' | 'barrio' | 'vestuario' | 'autobus' | 'avion';
  title: TitleId; heading: string; kit: KitColors; crest: string;
  team: { look: Look; jersey: number; keeper: boolean; me: boolean }[];
  holder: 'nadie' | 'capitan' | 'yo'; talking: boolean;
}
/** De noche se juegan las finales europeas y el Mundial de Clubes. */
const NIGHT: readonly TitleId[] = ['europa', 'libertadores', 'uel', 'uecl', 'clubes', 'mundial'];
const FIREWORKS: readonly TitleId[] = ['europa', 'libertadores', 'mundial', 'clubes', 'continental'];
const KEEPER: KitColors = { primary: '#d8f04b', secondary: '#1c2030', pattern: 'liso', text: '#14161b' };
const PARTY = ['brazos', 'baile', 'salto', 'avion', 'corazon'] as const;

/** Celebración de un título: cada sitio es un decorado y cada competición tiene su trofeo. */
export class TitleStage extends Backdrop {
  draw(f: TitleFrame, t: number, time: number): void {
    this.fit();
    if (f.shot === 'cesped') this.pitch(f, t, time);
    else if (f.shot === 'campo') this.ground(f, t, time);
    else if (f.shot === 'barrio') this.street(f, t, time);
    else if (f.shot === 'vestuario') this.lockers(f, time);
    else if (f.shot === 'autobus') this.bus(f, time);
    else this.plane(f, t, time);
    if (f.heading) this.banner(f.heading, this.h * 0.085, Math.min(this.h * 0.095, this.w * 0.05), f.heading.startsWith('¡') ? '#ffe7ad' : PALE);
    this.open(t);
  }
  private get colors(): [string, string] { return this.tones; }
  private tones: [string, string] = [GOLD, PALE];

  private mate(f: TitleFrame, i: number, x: number, y: number, u: number, time: number, o: Partial<MatchPlayer> = {}, left = false): void {
    const m = f.team[i % f.team.length]!;
    this.tones = [f.kit.primary, f.kit.secondary];
    this.player(m, m.keeper ? KEEPER : f.kit, x, y, u, time + i * 0.37, o, 0, left);
  }
  private readonly dance = (i: number): Partial<MatchPlayer> => ({ action: 'celebra', celebration: PARTY[i % PARTY.length]! });

  /** El que alza la copa, los demás alrededor. */
  private lift(f: TitleFrame, x: number, y: number, u: number, t: number, time: number): void {
    const up = f.holder !== 'nadie';
    const who = f.holder === 'yo' ? 0 : 1;
    const side = [...f.team.keys()].filter((i) => i !== who || !up);
    side.forEach((i, k) => {
      const s = k % 2 ? 1 : -1;
      const n = Math.floor(k / 2) + 1;
      this.mate(f, i, x + s * u * (3.5 + n * 8.6), y - u * (n % 2) * 2.2, u * 0.9, time, up ? this.dance(k) : { gesture: 'aplaude' }, s > 0);
    });
    if (!up) { this.block(x - u * 4.5, y - u * 6, u * 9, u * 7, INK); this.block(x - u * 4, y - u * 5.5, u * 8, u * 6, f.kit.primary); this.trophy(f.title, x, y - u * 5.6, u * 0.66, time); return; }
    const k = ease(t / 0.7);
    const hop = Math.abs(Math.sin(time * 4)) * u * 1.4 * k;
    this.mate(f, who, x, y - hop, u * 1.1, time, { gesture: 'tabla' });
    this.trophy(f.title, x, y - hop - u * (12 + 11 * k), u * 0.7, time);
  }

  private sky(top: string, bottom: string, to = this.h): void {
    const g = this.ctx.createLinearGradient(0, 0, 0, to); g.addColorStop(0, top); g.addColorStop(1, bottom);
    this.ctx.fillStyle = g; this.ctx.fillRect(0, 0, this.w, to);
  }
  private pitch(f: TitleFrame, t: number, time: number): void {
    const { w, h } = this;
    const night = NIGHT.includes(f.title);
    this.sky(night ? '#070b20' : '#5fb4e8', night ? '#1d2a55' : '#cfeefa', h * 0.3);
    const up = f.holder !== 'nadie';
    if (up && FIREWORKS.includes(f.title)) this.fireworks(t);
    // Grada llena, con las bufandas del campeón.
    this.block(0, h * 0.2, w, h * 0.32, '#1a2130');
    const s = Math.max(7, h * 0.024);
    for (let r = 0; r < 12; r++) for (let i = 0; i * s < w; i++) {
      const n = seat(i + r * 131);
      const jump = up ? Math.max(0, Math.sin(time * 7 + n * 9)) * s * 0.35 : 0;
      this.block(i * s + 1, h * 0.215 + r * s - jump, s - 2, s - 2, n < 0.42 ? f.kit.primary : n < 0.7 ? f.kit.secondary : n < 0.85 ? '#e9dfc9' : '#2a3346');
    }
    for (const x of [0.1, 0.9]) { this.block(w * x - 3, 0, 6, h * 0.22, '#39435a'); this.block(w * x - 26, h * 0.015, 52, 20, INK); for (let i = 0; i < 4; i++) this.block(w * x - 23 + i * 12, h * 0.015 + 4, 9, 12, night ? '#fff7d6' : '#dfe8ee'); }
    this.block(0, h * 0.5, w, h * 0.05, INK); this.block(0, h * 0.508, w, h * 0.034, f.kit.primary);
    for (let i = 0; i < 4; i++) this.text(f.crest.toUpperCase(), w * (i + 0.5) / 4, h * 0.526, h * 0.026, f.kit.text, w * 0.23);
    for (let i = 0; i < 10; i++) this.block(i * w / 10, h * 0.55, w / 10 + 1, h * 0.45, i % 2 ? '#2f8a3f' : '#37984a');
    // Tarima.
    this.block(w * 0.14, h * 0.67, w * 0.72, h * 0.1, INK); this.block(w * 0.145, h * 0.675, w * 0.71, h * 0.035, '#e8edf3'); this.block(w * 0.145, h * 0.71, w * 0.71, h * 0.055, f.kit.primary);
    if (night) { const g = this.ctx.createRadialGradient(w / 2, h * 0.5, 10, w / 2, h * 0.5, w * 0.5); g.addColorStop(0, 'rgba(255,244,200,.22)'); g.addColorStop(1, 'rgba(6,8,24,.42)'); this.ctx.fillStyle = g; this.ctx.fillRect(0, 0, w, h); }
    this.lift(f, w / 2, h * 0.695, this.unit(0.36), t, time);
    if (up) { this.streamers(t); this.confetti(this.colors, t); }
  }

  /** El campo de entrenamiento del filial: cuatro gatos, la familia en la valla y el DT del primer equipo mirando. */
  private ground(f: TitleFrame, t: number, time: number): void {
    const { w, h } = this;
    const up = f.holder !== 'nadie';
    this.sky('#8fc3dc', '#f3e9cf', h * 0.42); this.block(0, h * 0.42, w, h * 0.09, '#4b7a45');
    for (let i = 0; i < 13; i++) { const [x, r] = [i * w / 12, h * (0.07 + seat(i) * 0.06)]; this.block(x - w * 0.004, h * 0.34, w * 0.008, h * 0.12, '#5b4030'); this.block(x - r, h * 0.38 - r * 1.5, r * 2, r * 1.7, i % 2 ? '#4f8a4b' : '#417a45'); this.block(x - r * 0.6, h * 0.38 - r * 2, r * 1.2, r * 0.7, i % 2 ? '#5c9a56' : '#4c8a4e'); }
    // Una grada de tres escalones, con más cemento que gente.
    for (let r = 0; r < 3; r++) this.block(w * 0.22, h * (0.29 + r * 0.075), w * 0.56, h * 0.08, ['#b9b3a8', '#a8a297', '#979186'][r]!);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 15; i++) if (seat(i * 7 + r * 31) > 0.5) this.fanOf(f, w * (0.245 + i * 0.0365), h * (0.3 + r * 0.075), h * 0.0068, i + r * 15, up ? time : i, up && seat(i + r * 9) > 0.9);
    this.block(w * 0.215, h * 0.13, w * 0.57, h * 0.028, INK); this.block(w * 0.22, h * 0.134, w * 0.56, h * 0.02, f.kit.primary);
    for (const x of [0.23, 0.77]) this.block(w * x, h * 0.15, w * 0.006, h * 0.3, '#5b6270');
    // Césped gastado y la valla con el cartel del club.
    for (let i = 0; i < 8; i++) this.block(i * w / 8, h * 0.5, w / 8 + 1, h * 0.5, i % 2 ? '#5f9350' : '#699d58');
    for (let i = 0; i < 9; i++) this.block(w * seat(i + 70), h * (0.62 + seat(i + 80) * 0.34), w * (0.04 + seat(i) * 0.06), h * 0.018, '#a48f5c');
    this.block(0, h * 0.5, w, h * 0.07, '#f1ece0'); this.block(0, h * 0.5, w, h * 0.008, INK); this.block(0, h * 0.566, w, h * 0.008, INK);
    for (let i = 0; i < 3; i++) this.text(i === 1 ? 'CIUDAD DEPORTIVA' : f.crest.toUpperCase(), w * (i * 2 + 1) / 6, h * 0.538, h * 0.036, INK, w * 0.3);
    const u = this.unit(0.36);
    // El DT del primer equipo, a un lado; tu gente, al otro.
    this.person({ look: { skin: 1, hair: 1, hairColor: 3 }, suit: '#27354f', me: false }, w * 0.075, h * 0.73, u, time, up ? { gesture: 'aplaude' } : {});
    const skin = f.team[0]!.look.skin;
    this.person({ look: { skin, hair: 5, hairColor: 0 }, suit: '#c98a3a', me: false }, w * 0.9, h * 0.72, u * 0.95, time, { gesture: up ? 'saludo' : 'aplaude' }, 0, true, false);
    this.person({ look: { skin, hair: 2, hairColor: 1 }, suit: '#4f7a5a', me: false }, w * 0.965, h * 0.74, u * 0.95, time + 1, { gesture: 'aplaude' }, 0, true, false);
    this.lift(f, w / 2, h * 0.73, u, t, time);
    if (up) this.confetti(this.colors, t);
  }

  private street(f: TitleFrame, t: number, time: number): void {
    const { w, h } = this;
    this.sky('#f39a5a', '#ffd9a0', h * 0.45);
    // Bloques de pisos con vecinos en los balcones.
    for (let i = 0; i < 6; i++) {
      const [x, bw] = [i * w / 6, w / 6 - 5];
      const top = h * (0.08 + seat(i + 3) * 0.1);
      this.block(x, top, bw, h * 0.6 - top, ['#a8583f', '#c98a5b', '#8d6a74'][i % 3]!);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
        const [bx, by] = [x + bw * (0.14 + c * 0.44), top + h * (0.04 + r * 0.14)];
        this.block(bx, by, bw * 0.28, h * 0.075, seat(i * 9 + r * 3 + c) > 0.5 ? '#ffe29a' : '#3a3340');
        if (seat(i * 5 + r + c * 7) > 0.45) this.fanOf(f, bx + bw * 0.14, by + h * 0.085, h * 0.0075, i + r * 7 + c, time);
        this.block(bx - 3, by + h * 0.06, bw * 0.28 + 6, h * 0.032, seat(i + r * 2 + c) > 0.6 ? f.kit.primary : '#4b4350');
      }
    }
    // Valla y pista de cemento.
    this.block(0, h * 0.52, w, h * 0.48, '#8f8a86'); this.block(0, h * 0.52, w, h * 0.09, '#6f6a70');
    for (let i = 0; i < w / 16; i++) this.block(i * 16, h * 0.42, 2, h * 0.19, 'rgba(30,30,40,.4)');
    this.block(0, h * 0.42, w, 3, '#3a3a46');
    this.text('CAMPEONES', w * 0.17, h * 0.565, h * 0.055, f.kit.primary, w * 0.26); this.text(f.crest.toUpperCase(), w * 0.83, h * 0.565, h * 0.05, '#f3ecd9', w * 0.28);
    this.ctx.strokeStyle = 'rgba(255,255,255,.5)'; this.ctx.lineWidth = 3; this.ctx.beginPath(); this.ctx.ellipse(w / 2, h * 0.76, w * 0.24, h * 0.1, 0, 0, 7); this.ctx.stroke();
    // Banderines de lado a lado.
    for (let i = 0; i < 26; i++) { const k = i / 25; const y = h * (0.2 + Math.sin(k * Math.PI) * 0.06); this.block(k * w, y + Math.sin(time * 3 + i) * 2, w * 0.018, h * 0.035, [f.kit.primary, '#fff7dc', f.kit.secondary][i % 3]!); }
    this.lift(f, w / 2, h * 0.74, this.unit(0.38), t, time);
    if (f.holder !== 'nadie') this.confetti(this.colors, t);
  }

  private lockers(f: TitleFrame, time: number): void {
    const { w, h } = this;
    this.block(0, 0, w, h, '#2b3442'); this.block(0, h * 0.66, w, h * 0.34, '#4a5566');
    for (let i = 0; i < 14; i++) this.block(i * w / 14, h * 0.66, 2, h * 0.34, '#3b4555');
    const n = 9;
    for (let i = 0; i < n; i++) {
      const [x, cw] = [w * 0.03 + i * w * 0.94 / n, w * 0.94 / n - 8];
      this.block(x, h * 0.14, cw, h * 0.46, INK); this.block(x + 3, h * 0.15, cw - 6, h * 0.44, i % 2 ? '#3d4a5e' : '#435168');
      this.block(x + cw * 0.22, h * 0.24, cw * 0.56, h * 0.17, f.kit.primary); this.text(String(f.team[i % f.team.length]!.jersey), x + cw / 2, h * 0.325, h * 0.07, f.kit.text, cw * 0.5);
    }
    this.block(0, h * 0.6, w, h * 0.035, '#8a5a34'); this.block(0, h * 0.635, w, h * 0.03, '#5c3b22');
    const u = this.unit(0.4);
    for (let i = 2; i < 8; i++) { const s = i % 2 ? 1 : -1; this.mate(f, i, w / 2 + s * w * (0.02 + (i >> 1) * 0.125), h * (0.7 - (i % 3) * 0.015), u * 0.92, time, this.dance(i), s > 0); }
    this.block(w * 0.5 - u * 6, h * 0.74 - u * 5, u * 12, u * 1.4, '#c98f55'); this.block(w * 0.5 - u * 5, h * 0.74 - u * 3.6, u * 1.2, u * 4, '#7a4d2b'); this.block(w * 0.5 + u * 3.8, h * 0.74 - u * 3.6, u * 1.2, u * 4, '#7a4d2b');
    this.trophy(f.title, w * 0.5, h * 0.74 - u * 5, u * 0.62, time);
    this.mate(f, 0, w * 0.5 - u * 11, h * 0.75, u * 1.05, time, { gesture: 'anima' }); this.mate(f, 1, w * 0.5 + u * 11, h * 0.75, u * 1.05, time, { gesture: f.talking ? 'saludo' : 'saltos' }, true);
    // Agua por los aires desde dos botellas.
    for (let i = 0; i < 46; i++) {
      const s = i % 2 ? 1 : -1;
      const k = (seat(i) + time * 0.9) % 1;
      this.ctx.globalAlpha = 1 - k * 0.7;
      this.block(w / 2 - s * w * 0.34 + s * k * w * (0.14 + seat(i + 40) * 0.26), h * (0.42 - Math.sin(k * 2.6) * (0.16 + seat(i + 9) * 0.18) + k * k * 0.3), 5, 5, i % 3 ? '#d8f1ff' : '#8fd2f5');
    }
    this.ctx.globalAlpha = 1;
  }

  private bus(f: TitleFrame, time: number): void {
    const { w, h } = this;
    const evening = NIGHT.includes(f.title);
    this.sky(evening ? '#1a1c46' : '#6fbdec', evening ? '#e0785a' : '#e4f5fb', h * 0.6);
    // La calle pasa despacio por detrás.
    const bw = w * 0.17;
    const move = time * w * 0.03;
    for (let i = -1; i < 8; i++) {
      const id = i + Math.floor(move / bw);
      const x = i * bw - (move % bw);
      const top = h * (0.08 + seat(id + 11) * 0.16);
      this.block(x, top, bw - 4, h * 0.62 - top, ['#b06a4a', '#c9a071', '#7f7f98', '#a65a62'][((id % 4) + 4) % 4]!);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) this.block(x + bw * (0.12 + c * 0.28), top + h * (0.04 + r * 0.115), bw * 0.16, h * 0.065, seat(id * 13 + r * 3 + c) > (evening ? 0.35 : 0.75) ? '#ffe29a' : '#39404f');
      if (seat(id + 60) > 0.4) this.block(x + bw * 0.1, top + h * 0.12, bw * 0.72, h * 0.03, f.kit.primary);
    }
    this.block(0, h * 0.6, w, h * 0.4, '#4a4d57');
    const u = this.unit(0.32);
    const jolt = Math.sin(time * 9) * 1.5;
    const deck = h * 0.51 + jolt;
    // Arriba, el equipo; el pretil del autobús les tapa las piernas.
    for (let i = 2; i < 9; i++) { const k = i - 2; this.mate(f, i, w * (0.2 + (k + (k > 2 ? 1.6 : 0)) * 0.082), deck, u * 0.95, time, this.dance(i), k > 2); }
    const hop = Math.abs(Math.sin(time * 4)) * u;
    this.mate(f, 0, w * 0.5, deck - hop, u * 1.08, time, { gesture: 'tabla' }); this.trophy(f.title, w * 0.5, deck - hop - u * 22, u * 0.66, time);
    this.block(w * 0.12, h * 0.42 + jolt, w * 0.76, h * 0.32, INK); this.block(w * 0.125, h * 0.428 + jolt, w * 0.75, h * 0.3, f.kit.primary); this.block(w * 0.125, h * 0.428 + jolt, w * 0.75, h * 0.025, f.kit.secondary);
    this.text('¡CAMPEONES!', w * 0.5, h * 0.51 + jolt, h * 0.085, f.kit.text, w * 0.6);
    for (let i = 0; i < 7; i++) { this.block(w * (0.15 + i * 0.1), h * 0.57 + jolt, w * 0.085, h * 0.075, INK); this.block(w * (0.153 + i * 0.1), h * 0.576 + jolt, w * 0.079, h * 0.063, '#9fd3ea'); }
    for (const x of [0.26, 0.74]) { this.ctx.fillStyle = INK; this.ctx.beginPath(); this.ctx.arc(w * x, h * 0.74, h * 0.05, 0, 7); this.ctx.fill(); this.ctx.fillStyle = '#8b93a2'; this.ctx.beginPath(); this.ctx.arc(w * x, h * 0.74, h * 0.022, 0, 7); this.ctx.fill(); }
    // La gente, delante y a los lados.
    const s = h * 0.0125;
    for (let r = 0; r < 2; r++) for (let i = 0; i * s * 9 < w + 40; i++) this.fanOf(f, i * s * 9 + (r ? s * 4.5 : 0), h * (0.83 + r * 0.06), s, i + r * 40, time, seat(i + r * 40) > 0.86);
    this.confetti(this.colors, time);
  }

  private plane(f: TitleFrame, t: number, time: number): void {
    const { ctx, w, h } = this;
    this.sky('#f0a15e', '#ffe6bd', h * 0.62);
    this.block(0, h * 0.6, w, h * 0.4, '#6d7480'); for (let i = 0; i < 6; i++) this.block(i * w / 6 + w * 0.03, h * 0.74, w * 0.1, 4, '#e9dc9a');
    // Fuselaje, con la puerta abierta y la escalerilla.
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(w * 0.36, h * 0.33, w * 0.56, h * 0.215, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4f6f8'; ctx.beginPath(); ctx.ellipse(w * 0.36, h * 0.33, w * 0.555, h * 0.205, 0, 0, 7); ctx.fill();
    this.block(0, h * 0.37, w * 0.86, h * 0.035, f.kit.primary); this.block(0, h * 0.405, w * 0.83, h * 0.012, f.kit.secondary);
    for (let i = 0; i < 8; i++) { this.block(w * (0.05 + i * 0.062), h * 0.27, w * 0.026, h * 0.055, INK); this.block(w * (0.053 + i * 0.062), h * 0.276, w * 0.02, h * 0.043, '#8fc7e6'); }
    this.text(f.crest.toUpperCase(), w * 0.27, h * 0.215, h * 0.055, f.kit.primary === '#ffffff' ? INK : f.kit.primary, w * 0.4);
    this.block(w * 0.6, h * 0.2, w * 0.1, h * 0.27, INK); this.block(w * 0.605, h * 0.21, w * 0.09, h * 0.26, '#38404e');
    for (let i = 0; i < 8; i++) this.block(w * (0.6 + i * 0.03), h * (0.47 + i * 0.034), w * 0.1, h * 0.3 - i * h * 0.034, i % 2 ? '#c3cad4' : '#aeb7c3');
    const u = this.unit(0.32);
    const down = ease(t / 2.2);
    for (const [k, i] of [4, 3, 2, 1].entries()) this.mate(f, i, w * (0.64 + Math.max(0, down * 0.2 - 0.05 * k)), h * (0.47 + Math.max(0, down * 0.227 - 0.057 * k)), u * 0.9, time, down < 1 ? {} : this.dance(i));
    const [x, y] = [w * (0.66 + down * 0.24), h * (0.49 + down * 0.27)];
    this.mate(f, 0, x, y, u * 1.08, time, { gesture: 'tabla' }); this.trophy(f.title, x, y - u * 22, u * 0.66, time);
    const s = h * 0.0125;
    for (let i = 0; i < 15; i++) this.fanOf(f, w * 0.02 + i * w * 0.042, h * 0.79 + (i % 2) * h * 0.03, s, i + 5, time, i % 5 === 1);
    this.confetti(this.colors, time);
  }

  /** Un aficionado de cintura para arriba, con los brazos en alto y a veces bandera. */
  private fanOf(f: TitleFrame, x: number, y: number, u: number, i: number, time: number, flag = false): void {
    const bob = Math.abs(Math.sin(time * 6 + i * 1.7)) * u * 1.4;
    const skin = SKINS[i % 6]!;
    const shirt = seat(i + 21) > 0.3 ? f.kit.primary : f.kit.secondary;
    const b = (dx: number, dy: number, w: number, h: number, c: string) => this.block(x + dx * u, y - bob + dy * u, w * u, h * u, c);
    if (flag) { const sway = Math.sin(time * 4 + i) * 1.4; b(3, -19, 0.7, 14, '#d9c39a'); b(3.7, -19 + sway * 0.3, 9, 3, f.kit.primary); b(3.7, -16 + sway * 0.3, 9, 3, f.kit.secondary); }
    b(-4.4, -8, 1.8, 6, skin); b(2.6, -8, 1.8, 6, skin); b(-3.4, -0.4, 6.8, 9, INK); b(-3, 0, 6, 9, shirt);
    b(-2.6, -5.6, 5.2, 5.4, INK); b(-2.2, -5.2, 4.4, 4.8, skin); b(-2.2, -5.4, 4.4, 1.7, ['#1d1512', '#6d4526', '#dcb75e', '#3b2417'][i & 3]!); b(-0.9, -2, 1.8, 1, '#7a2a2a');
  }
  private streamers(t: number): void {
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; const k = ease(t / 0.9); for (let j = 0; j < 9; j++) this.block(this.w * (s > 0 ? 0.12 : 0.88) + s * j * this.w * 0.04 * k, this.h * (0.66 - Math.sin(j / 9 * Math.PI) * (0.2 + seat(i) * 0.35) * k + Math.max(0, t - 1) * 0.12 * (1 + seat(i + 4))), 7, 4, this.tones[i % 4 > 1 ? 1 : 0]!); }
  }
  private fireworks(t: number): void {
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.55 + i * 0.21) % 1;
      const [x, y] = [this.w * (0.12 + seat(i + Math.floor(t * 0.55 + i * 0.21) * 5) * 0.76), this.h * (0.05 + seat(i + 30) * 0.12)];
      this.ctx.globalAlpha = 1 - k;
      for (let a = 0; a < 14; a++) this.block(x + Math.cos(a * 0.449) * k * this.h * 0.15, y + Math.sin(a * 0.449) * k * this.h * 0.15 + k * k * 12, 4, 4, [GOLD, '#ff6b4a', '#8fe0ff', PALE][i & 3]!);
    }
    this.ctx.globalAlpha = 1;
  }

  /** `y` es la base. Siluetas propias inspiradas en cada torneo. */
  private trophy(id: TitleId, x: number, y: number, u: number, time: number): void { drawTrophy(this.ctx, id, x, y, u, time, this.tones); }
}
