import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState, Side, SkillId, Vec2, Mood, SaveKind } from '../../types/index.ts';
import { clamp } from '../core/math.ts';

const M = BALANCE_CONFIG.match;

export const dirOf = (side: Side): 1 | -1 => (side === 'local' ? 1 : -1);
export const rival = (side: Side): Side => (side === 'local' ? 'visitante' : 'local');
export const dist = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);
export const goalOf = (s: MatchState, attacking: Side): Vec2 => ({ x: dirOf(attacking) * s.pitch.length / 2, y: 0 });
/** Compañero tuyo en la carrera, donde solo llevas a uno. */
export const isMate = (s: MatchState, p: MatchPlayer): boolean =>
  !s.humans && s.userId != null && s.controlledPlayerId === s.userId && p.id !== s.userId && s.players.some((o) => o.id === s.userId && o.side === p.side);

export const isKeeper = (p: MatchPlayer): boolean => p.position === 'POR';
export const byId = (s: MatchState, id: string | null): MatchPlayer | undefined =>
  id === null ? undefined : s.players.find((p) => p.id === id);
/** ¿Lleva esta jugada? */
export const has = (s: MatchState, p: MatchPlayer, id: SkillId): boolean => (p.id === s.userId && s.perks?.includes(id) === true) || p.gifts?.includes(id) === true;
/** Mentalidad del momento corregida por la identidad del equipo. */
export function planOf(s: MatchState, side: Side) {
  const m = M.mentalities[s.teams[side].mentality];
  const x = BALANCE_CONFIG.styles[s.teams[side].style ?? 'equilibrio'];
  const t = s.teams[side].tweak ?? {};
  return { lineHeight: clamp(m.lineHeight + x.line + (t.line ?? 0), 0.05, 0.95), risk: clamp(m.risk + x.risk + (t.risk ?? 0), 0.05, 1), pressers: Math.max(1, m.pressers + x.pressers + (t.pressers ?? 0)), through: x.through + (t.through ?? 0), long: x.long + (t.long ?? 0), carry: x.carry + (t.carry ?? 0), wide: (x.wide ?? 0) + (t.wide ?? 0) };
}
/** Interpola [valor a 50, valor a 99]. */
export const bySkill = ([lo, hi]: readonly [number, number], skill: number): number =>
  lo + (hi - lo) * clamp((skill - 50) / 49, 0, 1);

/** Azar del partido: el estado del generador ES `rngStep`, así que se guarda con la partida. */
export function rnd(s: MatchState): number {
  s.rngStep = (s.rngStep + 0x6d2b79f5) | 0;
  const a = s.rngStep;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
/** Campana aproximada, media 0 y desviación ~1. */
export const bell = (s: MatchState): number => (rnd(s) + rnd(s) + rnd(s) - 1.5) * 2;

export function topSpeed(p: MatchPlayer): number {
  const c = M.player;
  return (c.minSpeed + c.speedRange * p.skill.pace / 99) * (c.tiredSpeed + (1 - c.tiredSpeed) * clamp(p.energy / 60, 0, 1));
}

export function nearestRival(s: MatchState, side: Side, at: Vec2): number {
  let best = Infinity;
  for (const p of s.players) if (p.side !== side) best = Math.min(best, dist(p.pos, at));
  return best;
}

/** 0 = línea limpia, 1 = hay un rival encima. */
export function laneRisk(s: MatchState, side: Side, from: Vec2, to: Vec2): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len2 = dx * dx + dy * dy || 1;
  let worst = 0;
  for (const o of s.players) {
    if (o.side === side) continue;
    const t = ((o.pos.x - from.x) * dx + (o.pos.y - from.y) * dy) / len2;
    if (t < 0.05 || t > 1.05) continue;
    const gap = Math.hypot(o.pos.x - from.x - dx * t, o.pos.y - from.y - dy * t);
    worst = Math.max(worst, 1 - gap / (M.pass.interceptRadius + t * 2.4));
  }
  return clamp(worst, 0, 1);
}

/** Línea del fuera de juego en el sentido de ataque de `side`: penúltimo rival, balón o medio campo. */
export function offsideLine(s: MatchState, side: Side): number {
  const d = dirOf(side);
  const deep = s.players.filter((o) => o.side !== side && !o.sentOff).map((o) => o.pos.x * d).sort((a, b) => b - a);
  return Math.max(deep[1] ?? 0, s.ball.x * d, 0);
}
export const isOffside = (s: MatchState, p: MatchPlayer): boolean =>
  s.offside === true && s.pitch.boundary === 'lineas' && p.pos.x * dirOf(p.side) > offsideLine(s, p.side) + M.offside.margin;

/** Probabilidad aproximada de gol: distancia, ángulo y presión. */
export function expectedGoals(s: MatchState, side: Side, from: Vec2): number {
  const goal = goalOf(s, side);
  const d = dist(from, goal);
  const half = s.pitch.goalWidth / 2;
  const angle = Math.abs(Math.atan2(half - from.y, Math.abs(goal.x - from.x)) - Math.atan2(-half - from.y, Math.abs(goal.x - from.x)));
  const pressure = clamp(1 - nearestRival(s, side, from) / 4, 0, 1);
  return clamp(0.85 * Math.exp(-d / 13) * clamp(angle / M.goalAngle, 0.08, 1.15) * (1 - 0.35 * pressure), 0.005, 0.85);
}

/** Dónde puede alcanzar el balón suelto; si no llega, el punto final. */
/** `from`: no antes de esos segundos. `high`: a qué altura llega ya a tocarlo. */
export function interceptPoint(s: MatchState, p: MatchPlayer, from = 0, high = 1.8): Vec2 & { t: number } {
  const b = s.ball;
  const speed = Math.hypot(b.vx, b.vy);
  const decel = b.z > 0.3 ? speed * speed * M.airDrag : M.surfaces[s.pitch.surface].rollDecel;
  const v = topSpeed(p);
  let x = b.x;
  let y = b.y;
  for (let t = from; t <= 3; t += 0.15) {
    const travel = speed > 0 ? Math.max(0, Math.min(speed * t - decel * t * t / 2, speed * speed / (2 * decel || 1))) : 0;
    x = b.x + (speed > 0 ? b.vx / speed : 0) * travel;
    y = b.y + (speed > 0 ? b.vy / speed : 0) * travel;
    const z = b.z + b.vz * t - M.gravity * (b.dip ?? 1) * t * t / 2;
    if (z < high && Math.hypot(x - p.pos.x, y - p.pos.y) <= v * t + 0.8) return { x, y, t };
  }
  return { x, y, t: 3 };
}

/** Gesto visible durante unos segundos. */
export function emote(p: MatchPlayer | undefined, kind: Mood, left: number): void { if (p) p.mood = { kind, left }; }
/** Qué parada pide un balón que llega a `side` metros del portero y a `z` de alto. */
export function saveKind(side: number, z: number): SaveKind {
  if (Math.abs(side) < 0.75) return z > 1.7 ? 'punos' : 'bloca';
  return z < 0.45 && Math.abs(side) < 1.4 ? 'pie' : z > 1.1 ? 'alto' : 'raso';
}
