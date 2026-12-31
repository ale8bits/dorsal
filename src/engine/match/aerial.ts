import { BALANCE_CONFIG } from '../../config/balance.ts';
import { MATCHDAY } from '../../config/matchday.ts';
import type { AirMove, MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { dirOf, dist, goalOf, interceptPoint, isKeeper, nearestRival, rnd } from './geometry.ts';

const M = BALANCE_CONFIG.match;
const A = MATCHDAY.acrobatics;

/**
 * Cómo se remata el balón que viene por el aire. Tirando de la palanca hacia tu campo, de chilena;
 * si estás solo y da tiempo a que baje, de volea; si no, de cabeza.
 */
export function airMove(s: MatchState, p: MatchPlayer): AirMove {
  const d = dist(p.pos, goalOf(s, p.side));
  if (!p.heading || isKeeper(p)) return 'cabezazo';
  if (p.heading.aim.x * dirOf(p.side) < -A.back && d < A.chilena.range) return 'chilena';
  if (d > A.volea.range) return 'cabezazo';
  if (s.ball.z <= A.high) return 'volea';
  const meet = interceptPoint(s, p, 0, A.high - 0.2);
  return meet.t < 2.9 && nearestRival(s, p.side, meet) > A.volea.space && nearestRival(s, p.side, p.pos) > A.volea.space ? 'volea' : 'cabezazo';
}
/** Quien va a rematar de volea deja que el balón baje. */
export const letsDrop = (s: MatchState, p: MatchPlayer): boolean => s.ball.z > A.high && airMove(s, p) === 'volea';

/** La máquina: de espaldas a portería y con clase, a veces se atreve. */
export function aiMove(s: MatchState, p: MatchPlayer): AirMove {
  const away = Math.cos(p.facing) * dirOf(p.side) < -0.2;
  if (away && p.skill.finishing >= A.chilena.from && dist(p.pos, goalOf(s, p.side)) < A.chilena.range && rnd(s) < A.chilena.ai) return 'chilena';
  return s.ball.z <= A.high ? 'volea' : 'cabezazo';
}
/** El golpeo en sí: desde aquí, la animación solo acaba. */
export function follow(p: MatchPlayer, move: AirMove): void {
  p.action = move;
  p.actionLock = move === 'cabezazo' ? 0.4 : A[move].hit;
  p.touchLock = Math.max(p.touchLock, move === 'chilena' ? A.chilena.hit : 0.5);
}

/** Remate pedido con el balón suelto: se recuerda hacia dónde apuntas y se arma justo antes de llegar el balón. */
export function prepareStrike(s: MatchState, p: MatchPlayer, stick: Vec2, charge: number): void {
  const h = p.heading!;
  // Mientras mantienes el botón, la barra sube y la orden no caduca.
  if (charge > 0) { h.power = Math.max(0.3, charge); h.left = M.heading.seconds; }
  if ((h.left -= M.tickDt) <= 0 || s.ballOwnerId) { p.heading = null; return; }
  if (Math.hypot(stick.x, stick.y) > 0.2) h.aim = { ...stick };
  const b = s.ball;
  if (p.actionLock > 0 || b.z >= 3.4) return;
  const move = airMove(s, p);
  const lead = move === 'cabezazo' ? 0.16 : A[move].lead;
  if (dist(p.pos, b) >= Math.hypot(b.vx, b.vy) * lead + 0.8) return;
  if (move === 'volea' ? b.z < 0.35 || b.z > 2.5 : b.z <= M.player.footHeight) return;
  p.action = move;
  p.actionLock = move === 'cabezazo' ? 0.4 : A[move].time;
}
