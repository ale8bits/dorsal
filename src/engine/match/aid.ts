import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { airMove } from './aerial.ts';
import { dist, interceptPoint, isKeeper } from './geometry.ts';

const M = BALANCE_CONFIG.match;

/**
 * Ayuda para recibir: si el balón viene hacia ti, tu carrera se corrige hacia donde vas a encontrarlo.
 * A por tu pase vas solo; con un balón suelto, si tiras hacia el lado contrario, mandas tú.
 */
export function assisted(s: MatchState, p: MatchPlayer, stick: Vec2): Vec2 {
  const A = M.assist;
  if (s.ballOwnerId || isKeeper(p) || s.shot || s.still?.includes(p.id)) return stick;
  const mine = s.pass?.toId === p.id || Boolean(p.heading);
  // En fuera de juego no te empuja a tocarla.
  if (s.pass?.offside.includes(p.id) || (!mine && dist(p.pos, s.ball) > A.looseRange)) return stick;
  const push = Math.hypot(stick.x, stick.y);
  if (mine) {
    // Tu pase se va a buscar solo: el pulgar suele seguir donde apuntó. Pasado un momento, matiza el rumbo.
    const meet = interceptPoint(s, p, 0, p.heading ? (airMove(s, p) === 'volea' ? 1.3 : 2.4) : undefined);
    const gap = dist(meet, p.pos);
    if (gap < 0.15) return { x: 0, y: 0 };
    const way = { x: (meet.x - p.pos.x) / gap, y: (meet.y - p.pos.y) / gap };
    const k = push < 0.15 || p.heading || s.pass!.age < A.auto ? 1 : A.receiver;
    const x = stick.x * (1 - k) + way.x * k;
    const y = stick.y * (1 - k) + way.y * k;
    const size = Math.hypot(x, y) || 1;
    return { x: x / size, y: y / size };
  }
  if (push < 0.15) return stick;
  // De todos los sitios donde alcanzas el balón, el que mejor encaja con hacia dónde corres.
  let to: Vec2 | null = null;
  let agree = -1;
  for (const from of [0, 0.3, 0.6, 0.9, 1.2, 1.5]) {
    const meet = interceptPoint(s, p, from);
    const gap = dist(meet, p.pos);
    if (meet.t >= 3 || gap < 0.15) continue;
    const way = { x: (meet.x - p.pos.x) / gap, y: (meet.y - p.pos.y) / gap };
    const fit = (stick.x * way.x + stick.y * way.y) / push;
    if (!to || fit > agree + 0.05) { to = way; agree = fit; }
  }
  if (!to || agree < -0.2) return stick;
  const k = A.loose * Math.min(1, (agree + 0.2) / 0.6);
  const x = stick.x / push * (1 - k) + to.x * k;
  const y = stick.y / push * (1 - k) + to.y * k;
  const size = Math.hypot(x, y) || 1;
  return { x: x / size * push, y: y / size * push };
}
