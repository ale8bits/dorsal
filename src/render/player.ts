import { shapeOf } from './pose.ts';
import type { KitColors, MatchPlayer } from '../types/index.ts';

type Ctx = CanvasRenderingContext2D;
export const SKINS = ['#f6d3b3', '#e8b48a', '#c98a5b', '#a5683d', '#7c4a2a', '#54311f'] as const;
export const HAIRS = ['#1d1512', '#3b2417', '#6d4526', '#a8752f', '#dcb75e', '#b8402a'] as const;
const INK = '#14161b';
/** Luz de arriba a la izquierda: sombra y brillo encima de cualquier color. */
const SHADE = 'rgba(10,12,30,.2)';
const LIGHT = 'rgba(255,255,255,.2)';
/** Botas de quien no lleva las suyas. */
const BOOTS = ['#23272f', '#f2f2ee', '#ff5a3c', '#3cb8ff', '#23272f', '#b7e03a', '#e83e8c'] as const;
/** Por debajo de este tamaño, los detalles finos no se ven: no se dibujan. */
const FINE = 1.35;

const labels = new Map<string, HTMLCanvasElement>();
/** Dorsal ya pintado: escribir texto con contorno 22 veces por fotograma es lo más caro del muñeco. */
function number(label: string, fill: string): HTMLCanvasElement {
  const key = label + fill;
  let made = labels.get(key);
  if (made) return made;
  if (labels.size > 160) labels.clear();
  made = document.createElement('canvas');
  made.width = 128; made.height = 80;
  const c = made.getContext('2d')!;
  c.font = '800 64px Bahnschrift, Arial, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.lineWidth = 13;
  c.strokeStyle = fill === '#ffffff' ? 'rgba(10,12,16,.75)' : 'rgba(255,255,255,.8)';
  c.strokeText(label, 64, 42);
  c.fillStyle = fill;
  c.fillText(label, 64, 42);
  labels.set(key, made);
  return made;
}

export interface Pose {
  /** Fase de carrera en radianes. */
  stride: number;
  speed: number;
  time: number;
  /** Cuerpo tendido en el aire o en el suelo: giro en pantalla, cuánto se ve de largo y altura sobre el césped, en píxeles del muñeco. */
  lean?: { angle: number; long: number; up: number };
}

/**
 * Futbolista de bloques. `u` = tamaño de un "píxel" del sprite; el origen son los pies.
 * Capas: sombra, piernas, botas, pantalón, torso, brazos, cabeza, pelo, dorsal, brazalete.
 */
export function drawPlayer(ctx: Ctx, px: number, py: number, u: number, p: MatchPlayer, kit: KitColors, pose: Pose, captain: boolean): void {
  const flip = Math.cos(p.facing) < 0 ? -1 : 1;
  const away = Math.sin(p.facing) < -0.35; // de espaldas a cámara
  const run = Math.min(1, pose.speed / 7);
  const shape = shapeOf(p, pose.time, run);
  const lying = shape?.lie || !shape && (p.action === 'suelo' || p.action === 'barrida' || (p.action === 'estirada' && p.actionLock > 0));
  const swing = Math.sin(pose.stride) * run;
  const bob = Math.abs(Math.cos(pose.stride)) * run * 0.9 + Math.sin(pose.time * 2.4 + p.jersey) * 0.18 * (1 - run) + (shape?.rise ?? 0);
  const tired = shape?.headDown || (p.energy < 25 && run < 0.4) ? 1 : 0;
  const skin = SKINS[p.look.skin % 6]!;
  const hair = HAIRS[p.look.hairColor % 6]!;
  const fine = u * Math.abs(ctx.getTransform().a) > FINE;
  const keeper = p.position === 'POR';
  /** De traje: pantalón y manga largos. */
  const suit = p.id === 'civil';
  const cloth = suit ? kit.secondary : skin;
  const boots = p.look.bootColor ?? (p.id === 'user' ? '#ffd23f' : p.referee || !p.jersey ? '#23272f' : BOOTS[(p.jersey * 5 + p.look.hair) % BOOTS.length]!);

  ctx.save();
  ctx.translate(px, py);
  ctx.fillStyle = 'rgba(8,16,12,.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0, u * (lying ? 9 : pose.lean ? 5.4 + Math.abs(Math.sin(pose.lean.angle)) * 5 : 5.4), u * 1.9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (pose.lean) { ctx.translate(0, -pose.lean.up * u); ctx.rotate(pose.lean.angle); ctx.scale(1, pose.lean.long); }
  ctx.scale(flip, 1);
  if (lying) {
    ctx.translate(-u * 6, -u * (p.action === 'estirada' ? p.save === 'alto' ? 11 : 4 : 1.5));
    ctx.rotate(1.25);
  } else if (p.action === 'regate') {
    // Amago: el cuerpo cae a un lado y sale por el otro.
    ctx.translate(0, -u * 0.5);
    ctx.transform(1, 0, Math.sin(p.actionLock * 19) * 0.34, 1, 0, 0);
  } else {
    ctx.translate(0, -bob * u);
    ctx.transform(1, 0, -run * 0.13 + (shape?.headDown ? -0.1 : 0), 1, 0, 0); // se inclina al correr
    if (shape?.turn !== undefined) ctx.scale(Math.abs(shape.turn) < 0.25 ? 0.25 : shape.turn, 1);
    if (shape?.tilt) ctx.rotate(shape.tilt);
    if (shape?.flip) { ctx.translate(0, -u * 10); ctx.rotate(shape.flip); ctx.translate(0, u * 10); }
  }
  const r = (x: number, y: number, w: number, h: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(x * u, y * u, w * u, h * u); };
  /** Bloque con contorno. */
  const box = (x: number, y: number, w: number, h: number, color: string) => { r(x - 0.5, y - 0.5, w + 1, h + 1, INK); r(x, y, w, h, color); };

  // Extremidades con rodilla y codo: cada tramo gira sobre el anterior.
  const kicking = (p.action === 'tiro' || p.action === 'pase') && p.actionLock > 0;
  const hit = kicking ? 1 - Math.min(1, p.actionLock / 0.22) : 0;
  const limb = (x: number, y: number, a: number, bend: number, parts: () => void, end: () => void, length: number) => {
    ctx.save();
    ctx.translate(x * u, y * u);
    ctx.rotate(a);
    parts();
    ctx.translate(0, length * u);
    ctx.rotate(bend);
    end();
    ctx.restore();
  };
  const leg = (x: number, phase: number, strikes: boolean) => {
    const slide = p.action === 'barrida';
    const set = shape?.legs;
    const back = strikes ? 1 : 0;
    const thigh = set ? set[back]! : slide ? -0.35 : strikes && kicking ? 0.85 - hit * 2.3 : -Math.sin(phase) * run * 0.95;
    const knee = set ? set[back + 2]! : slide ? 0 : strikes && kicking ? 0.9 * (1 - hit) : Math.max(0, Math.cos(phase)) * run * 1.25 + 0.05;
    limb(x + 1.1, -7.6, thigh, knee,
      () => { box(-1.1, 0, 2.2, 3.4, cloth); r(-1.3, 0, 2.6, 1.3, kit.secondary); r(-1.1, 1.3, 0.7, 2.1, SHADE); },
      () => {
        box(-1.1, 0, 2.2, 3, kit.secondary); if (!suit) r(-1.1, 0.3, 2.2, 0.6, kit.primary); r(-1.1, 0, 0.7, 3, SHADE);
        box(-1.2, 2.9, 3.4, 1.3, boots); r(-1.2, 3.8, 3.4, 0.4, LIGHT);
        if (fine) { r(0.2, 3, 0.5, 0.7, '#ffffffb0'); r(-1.2, 2.9, 0.8, 0.9, SHADE); }
      }, 3.3);
  };
  leg(-2.7, pose.stride + Math.PI, false);
  leg(0.5, pose.stride, true);

  /** Copa de cristal y oro en la mano; el brazo está girado, así que se dibuja del revés. */
  const cup = () => { box(-1.1, 2.6, 2.2, 0.9, '#2b2f38'); box(-0.4, 3.4, 0.8, 1.3, '#c9962c'); box(-1.7, 4.6, 3.4, 3.2, '#f2c23a'); r(-1.3, 4.8, 0.8, 2.7, '#ffe9a6'); box(-2.6, 5.6, 0.7, 1.6, '#c9962c'); box(1.9, 5.6, 0.7, 1.6, '#c9962c'); };
  const arm = (x: number, k: number, front: boolean) => {
    const set = shape?.arms?.[front ? 1 : 0];
    const up = p.action === 'estirada';
    const ready = p.position === 'POR' && run < 0.3 && !up;
    const a = set !== undefined ? set : up ? Math.PI + (front ? 0.35 : -0.35) + Math.sin(pose.time * 9) * 0.2 : p.action === 'protege' ? (front ? -0.9 : 0.9) : ready ? (front ? -0.75 : 0.75) : kicking ? (front ? 0.9 : -0.9) : -k * 0.95;
    limb(x + 0.9, -14.2, a, set !== undefined ? shape!.elbows?.[front ? 1 : 0] ?? 0 : up || ready ? 0 : -0.55 * run - 0.1,
      () => { box(-0.9, 0, 1.8, 2.9, kit.primary); if (!suit) r(-0.9, 2.2, 1.8, 0.7, kit.secondary); r(-0.9, 0, 0.6, 2.9, SHADE); },
      () => { if (front && p.prop?.kind === 'trofeo') cup(); if (front && p.prop && (p.prop.kind === 'amarilla' || p.prop.kind === 'roja')) box(-1.3, 2.2, 2.6, 3.8, p.prop.kind === 'roja' ? '#ff3b30' : '#ffd400'); if (keeper) { box(-0.8, 0, 1.6, 1.4, skin); box(-1, 1.2, 2, 1.7, '#f4f4ee'); r(-1, 1.2, 2, 0.5, kit.secondary); } else { box(-0.8, 0, 1.6, 2.7, skin); if (suit) r(-0.8, 0, 1.6, 1.7, kit.primary); r(-0.8, 0, 0.5, 2.7, SHADE); } }, 2.7);
  };
  arm(-4.9, swing, false);
  box(-3, -9.2, 6, 2.6, kit.secondary); // pantalón
  if (!suit) r(-3, -8.8, 0.6, 2.2, kit.primary); r(-0.3, -7.9, 0.5, 1.3, SHADE); r(1.9, -8.8, 1.1, 2.2, LIGHT);
  box(-3.3, -14.6, 6.6, 5.8, kit.primary);
  if (kit.pattern === 'rayas') for (const x of [-2.2, 0.1, 2.3]) r(x, -14.6, 1.1, 5.8, kit.secondary);
  else if (kit.pattern === 'franja') r(-1.2, -14.6, 2.4, 5.8, kit.secondary);
  else if (kit.pattern === 'mitades') r(0, -14.6, 3.3, 5.8, kit.secondary);
  // Pliegues, luz en el hombro y ribete: el torso deja de ser un bloque plano.
  r(-3.3, -14.6, 1.2, 5.8, SHADE); r(-3.3, -9.7, 6.6, 0.9, SHADE); r(1.2, -14.6, 2.1, 0.7, LIGHT); r(2.7, -14, 0.6, 4.2, LIGHT);
  r(-1.7, -14.6, 3.4, 1.1, kit.secondary); r(-1.3, -14.6, 2.6, 0.8, away ? kit.secondary : skin); // cuello
  if (fine && !away && p.jersey) { r(1.75, -13.4, 1.1, 1.2, INK); r(1.95, -13.2, 0.7, 0.8, '#ffd23f'); }
  // Dorsal 0: alguien de calle, con camisa y sin número.
  const label = p.jersey ? String(p.jersey) : '';
  if (label) {
    ctx.save();
    ctx.scale(flip, 1); // el dorsal nunca sale espejado
    const h = u * (away ? 6.25 : 4.25);
    ctx.drawImage(number(label, kit.text), -h * 0.8, u * (away ? -11.6 : -11.1) - h / 2, h * 1.6, h);
    ctx.restore();
  }

  if (shape?.grip) football(ctx, shape.grip[0] * u, shape.grip[1] * u, u * 2.15);
  arm(3.2, -swing, true);
  if (captain) r(3.2 - swing * 0.6, -13.6, 1.8, 1, '#ffd23f');

  const mood = p.action === 'celebra' ? 'alegre' : p.mood?.kind === 'protesta' || p.mood?.kind === 'cesped' || p.gesture === 'anima' || p.gesture === 'encara' || p.gesture === 'empuja' ? 'grita' : tired ? 'cansado' : 'normal';
  head(r, box, p.look.hair, skin, hair, away, tired, Math.sin(pose.time * 1.1 + p.jersey * 2) > 0.992, fine, mood, p.id !== 'user' && !p.shaved && !p.referee && (p.jersey * 7 + p.look.skin * 3 + p.look.hairColor) % 4 === 0, swing);
  if (p.prop?.kind === 'tabla') board(ctx, u, flip, p.prop.out, p.prop.in);
  if (shape?.heart) for (const [x, y, w, h] of [[-2, -29, 1.7, 2], [0.3, -29, 1.7, 2], [-2, -28, 4, 1.6], [-1.2, -26.6, 2.4, 1], [-0.5, -25.8, 1, 0.8]] as const) r(x, y, w, h, '#ff4d6d');
  ctx.restore();
}

/** El balón cuando va en las manos: es parte del muñeco, así los brazos lo rodean. */
function football(ctx: Ctx, x: number, y: number, r: number): void {
  const disc = (dx: number, dy: number, size: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, size * r, 0, 6.3); ctx.fill(); };
  disc(0, 0, 1.22, INK); disc(0, 0, 1, '#fbfbf5'); disc(-0.15, -0.1, 0.3, '#262a33'); disc(0.65, 0.4, 0.22, '#262a33'); disc(-0.5, 0.65, 0.2, '#262a33'); disc(0.35, -0.72, 0.18, '#262a33');
}

/** Tabla luminosa de los cambios: en rojo quien sale, en verde quien entra. */
function board(ctx: Ctx, u: number, flip: number, out: number, enter: number): void {
  ctx.save();
  ctx.scale(flip, 1);
  const block = (x: number, y: number, w: number, h: number, color: string) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x * u, y * u, w * u, h * u, u * 0.8); ctx.fill(); };
  block(-11.6, -33, 23.2, 11.4, INK); block(-11, -32.4, 22, 10.2, '#2b303a'); block(-10.2, -31.6, 9.8, 8.6, '#0a0c10'); block(0.4, -31.6, 9.8, 8.6, '#0a0c10');
  ctx.font = `800 ${u * 7.4}px Bahnschrift, Arial, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff4136'; ctx.fillText(String(out), -5.3 * u, -27 * u);
  ctx.fillStyle = '#3dff6e'; ctx.fillText(String(enter), 5.3 * u, -27 * u);
  ctx.restore();
}

type Block = (x: number, y: number, w: number, h: number, c: string) => void;
function head(r: Block, box: Block, style: number, skin: string, hair: string, away: boolean, tired: number, blink: boolean, fine: boolean, mood: 'alegre' | 'grita' | 'cansado' | 'normal', beard: boolean, swing: number): void {
  const y = -22.4 + tired;
  box(-3.2, y, 6.4, 6.8, skin);
  r(-3.2, y, 1, 6.8, SHADE); r(-3.2, y + 6.1, 6.4, 0.7, SHADE);
  if (!away) {
    r(-2.1, y + 3.1, 1, 1.6, SHADE); // oreja
    if (beard) { r(-1.6, y + 4.7, 4.8, 2.1, hair); r(-2.2, y + 3.8, 0.9, 3, hair); }
    if (blink) { r(0, y + 4, 1, 0.5, INK); r(2.1, y + 4, 1, 0.5, INK); }
    else {
      if (fine) { r(-0.5, y + 2.9, 1.7, 1.8, '#fbfbf5'); r(1.7, y + 2.9, 1.5, 1.8, '#fbfbf5'); }
      r(0.2, y + 3, 0.9, 1.6, INK); r(2.3, y + 3, 0.9, 1.6, INK);
    }
    if (fine) { const cross = mood === 'grita' ? 0.4 : 0; r(-0.6, y + 2 + cross, 1.8, 0.55, hair); r(1.8, y + 2 + cross, 1.4, 0.55, hair); r(1.3, y + 4.3, 0.7, 0.6, SHADE); }
    if (mood === 'alegre') { r(0.2, y + 5, 2.5, 1.2, INK); r(0.4, y + 5.05, 2.1, 0.55, '#fbfbf5'); }
    else if (mood === 'grita') { r(0.6, y + 4.9, 1.8, 1.4, INK); r(0.9, y + 5.7, 1.2, 0.5, '#c0392b'); }
    else r(0.6, y + 5.4, 1.9, 0.6, mood === 'cansado' ? '#8c2f2f' : 'rgba(60,20,15,.6)');
  } else r(-1.4, y + 5.6, 2.8, 1.2, SHADE);
  if (style === 0) { r(-3.2, y, 6.4, 1.3, 'rgba(20,22,27,.28)'); if (fine) r(-0.6, y + 0.3, 2.6, 0.5, LIGHT); return; } // rapado
  const shine = (x: number, at: number, w: number) => r(x, at, w, 0.6, LIGHT);
  const top = (h: number) => { r(-3.7, y - 1.2, 7.4, h, INK); r(-3.2, y - 0.8, 6.4, h - 0.5, hair); shine(-1.2, y - 0.6, 3.6); };
  if (away) { r(-3.2, y, 6.4, 4.4, hair); r(-3.2, y + 3.6, 6.4, 0.8, SHADE); }
  else if (style !== 3) r(-3.2, y, 1.1, 2.6, hair); // sien
  if (style === 1) { top(2.4); if (!away) { r(0.4, y + 1.2, 1.1, 0.7, hair); r(2.1, y + 1.2, 1.1, 0.5, hair); } }
  else if (style === 2) { top(2.6); r(-3.2, y + 1, 1.6, 2.8, hair); }
  else if (style === 3) { r(-3.2, y, 6.4, 1.4, 'rgba(20,22,27,.3)'); r(-1.5, y - 3, 3, 3.4, INK); r(-1.1, y - 2.6, 2.2, 3.8, hair); shine(-0.8, y - 2.3, 1.2); }
  else if (style === 4) { r(-4.3, y - 2.6, 8.6, 5, INK); r(-3.9, y - 2.2, 7.8, 4.2, hair); r(-3.9, y - 2.2, 1.4, 4.2, SHADE); shine(-1, y - 1.8, 3.4); if (fine) { r(0.6, y - 0.8, 0.9, 0.8, LIGHT); r(-1.8, y - 0.2, 0.9, 0.8, SHADE); } if (!away) r(-2.4, y + 1.6, 5.6, 1, skin); }
  else if (style === 5) { const wave = Math.abs(swing) * 0.8; top(2.4); r(-4.2 - wave, y + 0.6, 1.9 + wave, 6.2 - wave, hair); r(-4.2 - wave, y + 0.6, 0.7, 6.2 - wave, SHADE); }
  else { top(3); r(-3.7, y + 1.4, 7.4, 1, '#f4f4ee'); r(-4.6 - Math.abs(swing), y + 1.6, 1.2 + Math.abs(swing), 0.7, '#f4f4ee'); }
}
