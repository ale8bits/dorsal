import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { dirOf } from './geometry.ts';

const M = BALANCE_CONFIG.match;
const D = M.goalkeeper.dive;

export const diving = (p: MatchPlayer): boolean => p.dive != null && p.action === 'estirada';
/** Ya cayó: desde el suelo solo tapa lo que le pasa pegado. */
export const landed = (p: MatchPlayer): boolean => diving(p) && p.dive!.t > p.dive!.air + 0.1;

/** Se lanza: a partir de aquí vuela hacia ese lado, cae y se levanta. No se puede corregir en el aire. */
export function startDive(p: MatchPlayer, side: number, speed: number, high: boolean, air: number = D.air): void {
  p.dive = { t: 0, side, lift: high ? D.lift[1]! : D.lift[0]!, air };
  p.save = high ? 'alto' : 'raso';
  p.action = 'estirada';
  p.actionLock = air + D.down + D.up;
  p.vel = { x: dirOf(p.side) * D.forward, y: side * speed };
}
/** Estirada para llegar a `y` dentro de `t` segundos: las manos van por delante del cuerpo. */
export function diveTo(p: MatchPlayer, y: number, z: number, t: number): void {
  const gap = y - p.pos.y;
  startDive(p, Math.sign(gap) || 1, clamp((Math.abs(gap) - D.arms) / Math.max(0.1, t), D.speed[0]!, D.speed[1]!), z > D.high, clamp(t + 0.08, D.air * 0.7, D.air * 1.3));
}

/** Un paso de la estirada. Falso si no está tirado. */
export function stepDive(s: MatchState, p: MatchPlayer): boolean {
  const d = p.dive;
  if (!d) return false;
  const total = d.air + D.down + D.up;
  // Cualquier recolocación (saque, repetición, ejercicio nuevo) le cambia la acción: ahí acaba.
  if (p.action !== 'estirada' || (d.t += M.tickDt) >= total) {
    p.dive = null;
    if (p.action === 'estirada') { p.action = 'libre'; p.actionLock = 0; }
    return false;
  }
  p.actionLock = total - d.t;
  if (d.t > d.air) { const k = Math.max(0, 1 - D.drag * M.tickDt); p.vel.x *= k; p.vel.y *= k; }
  if (d.t > d.air + D.down) p.vel = { x: 0, y: 0 };
  const way = dirOf(p.side);
  p.pos.x = way * Math.max((p.pos.x + p.vel.x * M.tickDt) * way, -s.pitch.length / 2 + M.goalkeeper.line);
  p.pos.y += p.vel.y * M.tickDt;
  p.facing = way === 1 ? 0 : Math.PI;
  return true;
}
/** Metros que alarga el brazo hacia ese lado. */
export const armOf = (p: MatchPlayer, dy: number): number => (diving(p) && !landed(p) && Math.sign(dy) === p.dive!.side ? D.arms : 0);
/** Altura a la que lleva el cuerpo. */
export function diveHeight(d: NonNullable<MatchPlayer['dive']>): number {
  return d.t < d.air ? d.lift * Math.sin(Math.PI * clamp(d.t / d.air, 0, 1)) : 0;
}
