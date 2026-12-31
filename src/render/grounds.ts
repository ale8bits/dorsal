import type { MatchVisuals } from '../types/index.ts';
import type { Camera } from './camera.ts';
import { noise } from './pitch.ts';

type Ctx = CanvasRenderingContext2D;
type Ground = NonNullable<MatchVisuals['ground']>;
type Box = (x: number, z: number, w: number, h: number, color: string) => void;

const SKINS = ['#f1c9a5', '#d9a06f', '#a86a43', '#6f4429'];
const COATS = ['#c3332f', '#2f6fb5', '#f2c230', '#3f8f4e', '#7a3b8f', '#e9e4d2', '#39424f'];

/** Lo que rodea a un campo pequeño: patio de colegio, parque, solar de tierra o polideportivo municipal. */
export function drawGround(ctx: Ctx, cam: Camera, ground: Exclude<Ground, 'calle'>, L: number, y0: number, v: MatchVisuals, cheer: number, time: number): void {
  const k = cam.scaleAt(y0);
  const dark = v.light === 'noche';
  const box: Box = (x, z, w, h, color) => {
    const p = cam.project(x, y0, z);
    if (p.x > cam.width || p.x + w * k < 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(p.x), Math.floor(p.y - h * k), Math.ceil(w * k) + 1, Math.ceil(h * k) + 1);
  };
  const from = -L - 22;
  const width = 2 * L + 44;
  const night = (day: string, late: string) => (dark ? late : day);

  if (ground === 'colegio') school(box, from, width, dark);
  else if (ground === 'parque') park(box, from, width, dark);
  else if (ground === 'solar') lot(box, from, width, dark);
  else municipal(ctx, cam, box, from, width, y0, k, dark);

  // Familias y curiosos: pocos, y cada uno a lo suyo.
  const seats = ground === 'poli' ? 0.7 : 0;
  for (let i = 0; i * 3.4 < width; i++) {
    if (noise(i * 7 + ground.length) < 0.45) continue;
    const x = from + i * 3.4 + noise(i) * 2;
    const z = seats * Math.floor(noise(i + 3) * 3) + (cheer > 0.4 ? Math.abs(Math.sin(time * 8 + i)) * 0.25 * cheer : 0);
    const coat = COATS[Math.floor(noise(i + 11) * COATS.length)]!;
    box(x, z, 0.62, 0.8, '#2b303a'); box(x - 0.06, z + 0.75, 0.74, 0.8, coat); box(x + 0.06, z + 1.5, 0.5, 0.5, SKINS[i % 4]!); box(x + 0.06, z + 1.86, 0.5, 0.18, i % 3 ? '#2a1d16' : '#8a5a2c');
    if (cheer > 0.4) { box(x - 0.2, z + 1.4, 0.16, 0.6, coat); box(x + 0.68, z + 1.4, 0.16, 0.6, coat); }
  }
  if (ground === 'solar' || ground === 'colegio') fence(ctx, cam, from, width, y0, k, ground === 'solar' ? 3.4 : 2.6, night('rgba(70,80,92,.75)', 'rgba(130,145,165,.5)'));
  else if (ground === 'parque') { box(from, 0, width, 0.75, night('#2f6b35', '#16351f')); box(from, 0.62, width, 0.16, night('#4c8f45', '#234a2a')); }
  else { box(from, 0.85, width, 0.12, '#e9eef2'); for (let i = 0; i * 3 < width; i++) box(from + i * 3, 0, 0.12, 0.9, '#c9d2da'); }
}

/** Valla de alambre con sus postes. */
function fence(ctx: Ctx, cam: Camera, from: number, width: number, y0: number, k: number, high: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.6, k * 0.035);
  ctx.beginPath();
  for (let x = from; x < from + width; x += 0.7) {
    const a = cam.project(x, y0, 0), b = cam.project(x + high * 0.55, y0, high), c = cam.project(x - high * 0.55, y0, high);
    if (Math.max(a.x, b.x) < 0 || Math.min(a.x, c.x) > cam.width) continue;
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y);
  }
  ctx.stroke();
  ctx.lineWidth = Math.max(1.5, k * 0.13);
  ctx.beginPath();
  for (let x = from; x < from + width; x += 5) { const a = cam.project(x, y0, 0), b = cam.project(x, y0, high); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
  const [l, r] = [cam.project(from, y0, high), cam.project(from + width, y0, high)];
  ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y);
  ctx.stroke();
}

function tree(box: Box, x: number, h: number, dark: boolean, i: number): void {
  const leaf = dark ? ['#1d3f2a', '#17331f', '#25502f'] : ['#3f8f45', '#2f7538', '#5aa84f'];
  box(x - 0.25, 0, 0.5, h * 0.5, dark ? '#2f2219' : '#6d4a2c');
  box(x - 1.7, h * 0.4, 3.4, h * 0.34, leaf[1]!); box(x - 1.35, h * 0.62, 2.7, h * 0.26, leaf[0]!); box(x - 0.8, h * 0.82, 1.6, h * 0.18, leaf[i % 3]!); box(x - 1.3, h * 0.66, 0.8, h * 0.1, leaf[2]!);
}

function school(box: Box, from: number, width: number, dark: boolean): void {
  const [brick, trim, off] = dark ? ['#5a3128', '#8a7a62', '#232b3a'] : ['#c06a4c', '#f0e2c4', '#8fc3dc'];
  box(from, 0, width, 9.4, brick!);
  for (const z of [0, 3.05, 6.1, 9.2]) box(from, z, width, 0.28, trim!);
  for (let i = 0; i * 3.2 < width; i++) for (let j = 0; j < 3; j++) {
    const x = from + 0.8 + i * 3.2, z = 0.95 + j * 3.05;
    box(x - 0.12, z - 0.12, 2.04, 1.84, trim!); box(x, z, 1.8, 1.6, dark && noise(i * 5 + j) > 0.6 ? '#ffe08a' : off!); box(x + 0.82, z, 0.14, 1.6, trim!);
    if (j === 1 && i % 4 === 0) { box(x, z, 0.7, 0.55, '#f2c230'); box(x + 1, z + 0.2, 0.6, 0.5, '#e8622c'); }
  }
  // Entrada con reloj, y las canastas del patio.
  box(-5, 0, 10, 11.4, trim!); box(-4.6, 0, 9.2, 11, brick!); box(-1.6, 0, 3.2, 3, '#4a3527'); box(-1.4, 0, 1.3, 2.8, '#7a5a3c'); box(0.1, 0, 1.3, 2.8, '#7a5a3c');
  box(-1.1, 7.7, 2.2, 2.2, trim!); box(-0.85, 7.95, 1.7, 1.7, '#fffdf2'); box(-0.07, 8.8, 0.16, 0.65, '#22262e'); box(-0.07, 8.74, 0.55, 0.16, '#22262e');
  for (const x of [-24, 19]) { box(x, 0, 0.28, 3.6, '#39424f'); box(x - 0.9, 3.1, 2.1, 1.5, '#fffdf2'); box(x - 0.35, 3.4, 1, 0.7, '#c3332f'); box(x - 0.2, 3.5, 0.7, 0.5, '#fffdf2'); box(x - 0.35, 2.95, 1, 0.14, '#e8622c'); }
}

function park(box: Box, from: number, width: number, dark: boolean): void {
  for (let i = 0; i * 4 < width; i++) box(from + i * 4 - 1, 0, 6, 4.5 + noise(i + 60) * 3.4, dark ? '#13291c' : ['#5f9f6a', '#6fae74'][i % 2]!);
  for (let i = 0; i * 5.2 < width; i++) tree(box, from + i * 5.2 + noise(i) * 2.4, 5.2 + noise(i + 5) * 3, dark, i);
  for (let i = 0; i * 17 < width; i++) {
    const x = from + 6 + i * 17;
    box(x, 0, 0.18, 4.3, '#2b303a'); box(x - 0.3, 4.2, 0.8, 0.7, dark ? '#ffe9a6' : '#fff6dd');
    box(x + 3, 0.75, 3.2, 0.24, '#a8713f'); box(x + 3, 1.3, 3.2, 0.24, '#a8713f'); box(x + 3.2, 0, 0.2, 1.5, '#2b303a'); box(x + 5.8, 0, 0.2, 1.5, '#2b303a');
  }
  // Los columpios.
  for (const x of [-14, 27]) { for (const d of [0, 4.6]) box(x + d, 0, 0.22, 3.9, '#c3332f'); box(x, 3.8, 4.8, 0.22, '#c3332f'); for (const d of [1.2, 3]) { box(x + d, 1, 0.07, 2.8, '#39424f'); box(x + d + 0.75, 1, 0.07, 2.8, '#39424f'); box(x + d - 0.05, 0.9, 0.95, 0.16, '#f2c230'); } }
}

function lot(box: Box, from: number, width: number, dark: boolean): void {
  for (let i = 0; i * 9 < width; i++) {
    const x = from + i * 9, h = 6 + noise(i + 20) * 6;
    box(x, 0, 6.4, h, dark ? ['#2a3346', '#342f42', '#2b3a40'][i % 3]! : ['#a9b7c0', '#c2b39c', '#9fb0a6'][i % 3]!);
    for (let a = 0; a < 3; a++) for (let b = 0; b * 2 + 3.6 < h; b++) box(x + 0.7 + a * 1.9, 2.6 + b * 2, 1.1, 1.1, dark && noise(i * 9 + a + b * 3) > 0.55 ? '#ffe08a' : dark ? '#1b2130' : '#66788a');
  }
  // Un edificio a medio hacer y su grúa.
  for (let z = 0; z < 4; z++) { box(8, z * 2.6, 13, 0.4, '#8d8a84'); for (let c = 0; c < 5; c++) box(8 + c * 3.1, z * 2.6, 0.5, 2.6, '#a5a19a'); }
  box(25, 0, 0.6, 15, '#e0a526'); box(12, 14.4, 20, 0.5, '#e0a526'); box(14, 11, 0.12, 3.5, '#39424f'); box(13.4, 10.2, 1.4, 0.9, '#8c5a34'); box(29.4, 13.2, 2, 1.3, '#6b6f76');
  // Tapia con pintadas, matorral y neumáticos.
  box(from, 0, width, 1.9, dark ? '#4a4540' : '#b9a78c'); box(from, 1.8, width, 0.22, dark ? '#38342f' : '#93836b');
  ['#e8622c', '#2f8f8b', '#7a3b8f', '#f2c230'].forEach((c, i) => { const x = -30 + i * 17; box(x, 0.4, 4.6, 1.1, c); box(x + 0.5, 0.7, 1, 0.5, '#fff6dd'); box(x + 1.9, 0.6, 0.6, 0.7, '#22262e'); box(x + 3, 0.7, 1, 0.5, '#fff6dd'); });
  for (let i = 0; i * 6 < width; i++) { const x = from + i * 6 + noise(i) * 3; if (i % 3) { box(x, 0, 1.6, 0.5 + noise(i) * 0.4, '#7f8a3e'); box(x + 0.4, 0.4, 0.7, 0.5, '#98a24c'); } else { box(x, 0, 1.2, 0.45, '#22262e'); box(x + 0.1, 0.45, 1.1, 0.45, '#343a44'); } }
}

function municipal(ctx: Ctx, cam: Camera, box: Box, from: number, width: number, y0: number, k: number, dark: boolean): void {
  for (let i = 0; i * 15 < width; i++) { const x = from + i * 15; box(x, 0, 13.6, 7.4, dark ? '#26303f' : ['#8fa3b3', '#b5a58d'][i % 2]!); box(x, 7.2, 13.6, 0.5, '#4a5663'); for (let j = 0; j < 5; j++) box(x + 0.8 + j * 2.6, 5, 1.7, 1, dark ? '#ffe08a' : '#d8ebf4'); }
  for (let i = 0; i * 7 < width; i++) tree(box, from + 3 + i * 7, 4.6, dark, i);
  // Tres escalones de cemento y la caseta de vestuarios.
  for (const z of [2, 1, 0]) { box(from, 0, width, 0.7 * (z + 1), ['#b4b9bd', '#a3a9ae', '#92999f'][z]!); box(from, 0.7 * (z + 1) - 0.1, width, 0.1, '#d5dadd'); }
  box(-8, 0, 16, 4.6, dark ? '#59636d' : '#f1efe6'); box(-8.4, 4.4, 16.8, 0.6, '#2f6fb5'); box(-6.6, 0, 1.7, 2.7, '#2f6fb5'); box(4.9, 0, 1.7, 2.7, '#2f6fb5');
  const sign = cam.project(0, y0, 3.55);
  ctx.fillStyle = dark ? '#f1efe6' : '#22405f';
  ctx.font = `800 ${k * 1.05}px Bahnschrift, Arial, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CAMPO MUNICIPAL', sign.x, sign.y, k * 13);
  for (const x of [-26, 26]) { box(x, 0, 0.4, 12, '#6b7681'); box(x - 1.5, 11.6, 3.4, 1.3, '#39424f'); for (let j = 0; j < 3; j++) box(x - 1.25 + j * 1.05, 11.85, 0.8, 0.8, dark ? '#fffbe0' : '#dfe6ea'); }
}
