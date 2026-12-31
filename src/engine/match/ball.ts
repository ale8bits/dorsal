import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { BallEvent, BallState, PitchSpec, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';

const M = BALANCE_CONFIG.match;

/**
 * Núcleo físico del balón LIBRE: un paso fijo. Puro y sin azar.
 * Incluye gravedad, arrastre, efecto, bote, rodadura, muros, líneas, postes y gol.
 * Los cuerpos y la posesión se resuelven en `touch.ts`.
 * Simplificación: el balón es un punto, y los muros no tienen altura límite.
 */
export function stepBall(ball: BallState, pitch: PitchSpec, dt: number): { ball: BallState; events: BallEvent[] } {
  const surface = M.surfaces[pitch.surface];
  const events: BallEvent[] = [];
  const b = { ...ball };

  const speed = Math.hypot(b.vx, b.vy, b.vz);
  if (speed > M.maxBallSpeed) {
    const k = M.maxBallSpeed / speed;
    b.vx *= k; b.vy *= k; b.vz *= k;
  }

  const airborne = b.z > 0 || b.vz > 0;
  if (airborne) {
    // Implícito: estable con cualquier velocidad, nunca invierte el sentido.
    const drag = 1 / (1 + M.airDrag * Math.min(speed, M.maxBallSpeed) * dt);
    b.vx *= drag; b.vy *= drag; b.vz *= drag;
    // El efecto GIRA la velocidad horizontal: curva la trayectoria sin regalar energía.
    const angle = clamp(b.curl, -M.maxCurl, M.maxCurl) * dt;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    [b.vx, b.vy] = [b.vx * cos - b.vy * sin, b.vx * sin + b.vy * cos];
    b.vz -= M.gravity * (b.dip ?? 1) * dt;
  } else {
    const ground = Math.hypot(b.vx, b.vy);
    const k = ground > 0 ? Math.max(0, ground - surface.rollDecel * dt) / ground : 0;
    b.vx *= k; b.vy *= k;
  }
  b.curl *= Math.exp(-M.curlDecayPerSecond * dt);

  const from = { x: b.x, y: b.y, z: b.z };
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.z += b.vz * dt;

  if (b.z <= 0) {
    b.z = 0;
    if (b.vz < -M.settleSpeed) {
      b.vz *= -surface.bounce;
      b.vx *= surface.bounceGrip;
      b.vy *= surface.bounceGrip;
      delete b.soft;
      delete b.dip;
      events.push({ type: 'rebote', against: 'suelo' });
    } else {
      b.vz = 0;
    }
  }

  const halfL = pitch.length / 2;
  const halfW = pitch.width / 2;
  // Fracción del paso en que cruza cada línea (Infinity = no cruza): manda la primera,
  // y al interpolar el cruce un disparo rápido no atraviesa la portería sin contar.
  const tx = Math.abs(b.x) > halfL ? crossing(from.x, b.x, Math.sign(b.x) * halfL) : Infinity;
  const ty = Math.abs(b.y) > halfW ? crossing(from.y, b.y, Math.sign(b.y) * halfW) : Infinity;

  if (tx <= ty && tx !== Infinity) {
    const y = from.y + (b.y - from.y) * tx;
    const z = Math.max(0, from.z + (b.z - from.z) * tx);
    if (hitsFrame(Math.abs(y), z, pitch)) {
      const inside = Math.sign(b.x) * (halfL - 0.02);
      b.x = inside; b.y = y; b.z = z;
      b.vx *= -M.postBounce;
      b.vy = b.vy * M.postBounce + Math.sign(y) * (Math.abs(y) > pitch.goalWidth / 2 ? 2 : -2);
      if (z > pitch.goalHeight - M.postRadius) b.vz = Math.abs(b.vz) * M.postBounce;
      events.push({ type: 'rebote', against: 'poste' });
      return { ball: b, events };
    }
    if (Math.abs(y) < pitch.goalWidth / 2 && z < pitch.goalHeight) {
      events.push({ type: 'gol', scoringSide: b.x > 0 ? 'local' : 'visitante' });
      return { ball: b, events };
    }
  }
  if (tx === Infinity && ty === Infinity) return { ball: b, events };

  if (pitch.boundary === 'lineas') {
    const t = Math.min(tx, ty);
    events.push({
      type: 'fuera',
      line: tx <= ty ? 'fondo' : 'banda',
      at: { x: from.x + (b.x - from.x) * t, y: from.y + (b.y - from.y) * t },
    });
    return { ball: b, events };
  }

  if (tx !== Infinity) {
    b.x = Math.sign(b.x) * halfL;
    b.vx *= -M.wallBounce;
  }
  if (ty !== Infinity) {
    b.y = Math.sign(b.y) * halfW;
    b.vy *= -M.wallBounce;
  }
  events.push({ type: 'rebote', against: 'muro' });
  return { ball: b, events };
}

/** ¿Cruza la línea tocando un poste o el larguero? */
function hitsFrame(absY: number, z: number, pitch: PitchSpec): boolean {
  const half = pitch.goalWidth / 2;
  if (half === 0) return false;
  const post = Math.abs(absY - half) < M.postRadius && z < pitch.goalHeight + M.postRadius;
  const bar = Math.abs(z - pitch.goalHeight) < M.postRadius && absY < half + M.postRadius;
  return post || bar;
}

function crossing(from: number, to: number, line: number): number {
  return to === from ? 0 : clamp((line - from) / (to - from), 0, 1);
}

/** Velocidad con la que un balón llega a `to` a la altura `z` en `time` segundos: se prueba y se corrige. */
export function aimBall(pitch: PitchSpec, from: Vec2, to: Vec2, z: number, time: number): Pick<BallState, 'vx' | 'vy' | 'vz'> {
  const v = { vx: (to.x - from.x) / time, vy: (to.y - from.y) / time, vz: z > 0 ? z / time + M.gravity * time / 2 : 0 };
  for (let turn = 0; turn < 8; turn++) {
    let b: BallState = { x: from.x, y: from.y, z: 0, ...v, curl: 0 };
    for (let t = 0; t < time; t += M.fixedDt) b = stepBall(b, pitch, M.fixedDt).ball;
    v.vx += (to.x - b.x) / time;
    v.vy += (to.y - b.y) / time;
    if (z > 0) v.vz = Math.max(2, v.vz + (z - b.z) / time);
  }
  return v;
}
