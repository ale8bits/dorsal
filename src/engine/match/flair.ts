import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import type { Movement } from './ai.ts';
import { dribbleRead, played } from './flow.ts';
import { credit } from './roles.ts';
import { dirOf, dist, has, isKeeper, rnd, topSpeed } from './geometry.ts';

const D = BALANCE_CONFIG.match.dribble;
const FX = BALANCE_CONFIG.skills.fx;

/**
 * Con qué fuerza se la adelanta: la justa para volver a tenerla en el pie `long` segundos después, corra lo que corra
 * quien la toca y esté como esté el césped.
 */
function longTouch(s: MatchState, p: MatchPlayer): number {
  const c = BALANCE_CONFIG.match.player;
  const T = D.long;
  const top = topSpeed(p);
  const now = Math.min(top, Math.hypot(p.vel.x, p.vel.y));
  const rise = (top - now) / (c.acceleration * (0.75 + p.skill.dribbling / 300));
  const run = top * T - (top - now) * rise / 2;
  const roll = BALANCE_CONFIG.match.surfaces[s.pitch.surface].rollDecel;
  return (run + c.controlRadius - dist(p.pos, s.ball)) / T + roll * T / 2 + D.longDrag * top;
}

/** Finta que deja atrás al rival, o toque largo para ganarle la carrera. Cuesta energía y puede salir mal. */
export function dribbleMove(s: MatchState, p: MatchPlayer, move: Vec2, long: boolean): void {
  if (p.actionLock > 0 || p.touchLock > 0 || isKeeper(p)) return;
  const angle = Math.hypot(move.x, move.y) > 0.2 ? Math.atan2(move.y, move.x) : p.facing;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  p.energy = Math.max(0, p.energy - D.energy * (has(s, p, 'elastica') ? 0.5 : 1));
  p.facing = angle;
  if (long) {
    const v = longTouch(s, p);
    s.ballOwnerId = null;
    s.lastTouchId = p.id;
    s.pass = null;
    s.shot = null;
    Object.assign(s.ball, { vx: cos * v, vy: sin * v, vz: 0, curl: 0 });
    p.touchLock = 0.25;
    return;
  }
  const v = topSpeed(p) * D.burst;
  p.action = 'regate';
  p.actionLock = 0.32;
  p.touchLock = D.cooldown;
  p.vel = { x: cos * v, y: sin * v };
  s.ownerImmune = Math.max(s.ownerImmune, 0.35 + (has(s, p, 'ruleta') ? FX.ruletaImmune : 0));
  const rival = s.players.filter((o) => o.side !== p.side && !isKeeper(o) && o.action !== 'suelo' && dist(o.pos, p.pos) < D.range)
    .sort((a, b) => dist(a.pos, p.pos) - dist(b.pos, p.pos))[0];
  if (!rival) return;
  const chance = clamp(D.base + (p.skill.dribbling - rival.skill.tackling) / D.skillScale - (p.energy < 30 ? 0.12 : 0) + (has(s, p, 'ruleta') ? FX.ruleta : 0) - dribbleRead(s, p), 0.2, 0.94);
  if (rnd(s) < chance) {
    p.rating += 0.08;
    credit(p, 'beat');
    played(s, p, 'regate');
    const floored = rnd(s) < D.floorChance + (has(s, p, 'elastica') ? FX.elasticaFloor : 0);
    rival.action = floored ? 'suelo' : 'entrada';
    rival.actionLock = floored ? 1 : 0.45;
    rival.touchLock = floored ? 1.1 : 0.7;
    return;
  }
  p.rating -= 0.04;
  p.touchLock = 0.5;
  s.ownerImmune = 0;
  s.ballOwnerId = null;
  s.lastTouchId = rival.id;
  s.lastPasser = null;
  const back = Math.atan2(rival.pos.y - p.pos.y, rival.pos.x - p.pos.x);
  Object.assign(s.ball, { vx: Math.cos(back) * 4, vy: Math.sin(back) * 4, vz: 0, curl: 0 });
}

/** Gol de tu socio y tuyo: quién lo celebra al lado de quien marcó. */
export function duoOf(s: MatchState, goal: MatchState['events'][number]): string | null {
  const { partner, userId } = s;
  if (!partner || !userId || !goal.assistId) return null;
  return (goal.playerId === userId && goal.assistId === partner.id) || (goal.playerId === partner.id && goal.assistId === userId) ? goal.assistId : null;
}
/** Tras un gol: el goleador corre al córner, los suyos lo rodean y el rival vuelve a su campo. */
export function celebration(s: MatchState, p: MatchPlayer): Movement {
  const goal = s.events.findLast((e) => e.type === 'gol');
  const { length: L, width: W } = s.pitch;
  if (!goal || goal.side !== p.side) return { target: { x: -dirOf(p.side) * L * (isKeeper(p) ? 0.46 : 0.14), y: p.pos.y * 0.9 }, sprint: false };
  if (isKeeper(p)) return { target: p.pos, sprint: false };
  const star = s.players.find((o) => o.id === goal.playerId && o.side === p.side)
    ?? s.players.find((o) => o.side === p.side && !isKeeper(o))!;
  // El goleador trota hacia el córner: así los demás lo alcanzan.
  if (p.id === star.id) return { target: { x: dirOf(p.side) * (L / 2 - 5), y: (star.pos.y < 0 ? -1 : 1) * (duoOf(s, goal) ? Math.max(14, Math.abs(star.pos.y)) : W / 2 - 5) }, sprint: false };
  // Gol a medias con tu socio: los dos corren juntos y los demás llegan después.
  const pair = duoOf(s, goal);
  if (pair && p.id === pair) return { target: { x: star.pos.x - dirOf(p.side) * 2, y: star.pos.y + 0.1 }, sprint: dist(p.pos, star.pos) > 3 };
  const a = s.players.indexOf(p) * 2.4;
  return { target: { x: star.pos.x + Math.cos(a) * 1.7, y: star.pos.y + Math.sin(a) * 1.4 }, sprint: true };
}
/** El socio copia la celebración de quien marcó. */
export function shareDance(s: MatchState, p: MatchPlayer): void {
  const goal = s.events.findLast((e) => e.type === 'gol');
  const star = goal && duoOf(s, goal) === p.id ? s.players.find((o) => o.id === goal.playerId) : undefined;
  if (star) { p.celebration = star.celebration ??= 'brazos'; p.facing = star.facing; }
}
/** ¿Está ya saltando con los demás? */
export function isCelebrating(s: MatchState, p: MatchPlayer): boolean {
  const goal = s.events.findLast((e) => e.type === 'gol');
  if (!goal || goal.side !== p.side) return false;
  const star = s.players.find((o) => o.id === goal.playerId);
  return isKeeper(p) || p.id === goal.playerId ? Math.hypot(p.vel.x, p.vel.y) < 3 : star !== undefined && dist(star.pos, p.pos) < 3.2;
}
