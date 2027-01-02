import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { BallEvent, MatchPlayer, MatchState, Side, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { byId, dirOf, dist, rival, rnd, emote } from './geometry.ts';
import { book, maybeBrawl } from './brawl.ts';
import { creditGoal, minuteOf } from './kicks.ts';
import { whistle } from './referee.ts';
import { shotEnded } from './track.ts';
import { MATCHDAY } from '../../config/matchday.ts';

const M = BALANCE_CONFIG.match;
type SetPieceType = NonNullable<MatchState['setPiece']>['type'];

function stop(s: MatchState, type: SetPieceType, side: Side, at: Vec2): void {
  s.phase = 'balon-parado';
  const { linger, fadeOut, black, fadeIn, hold } = M.setPiece;
  s.phaseTimer = linger[type] + fadeOut + black + fadeIn + hold;
  s.staged = false;
  s.rueId = null;
  s.setPiece = { type, side, at };
  s.ballOwnerId = null;
  s.shot = s.pass = s.lastPasser = null;
  Object.assign(s.ball, { x: at.x, y: at.y, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 });
}

export function handleBallEvent(s: MatchState, event: BallEvent): void {
  if (event.type === 'gol') {
    creditGoal(s, event.scoringSide);
    s.phase = 'gol';
    s.phaseTimer = BALANCE_CONFIG.match.goalSeconds;
    s.kickoffSide = rival(event.scoringSide);
    s.ballOwnerId = null;
    return;
  }
  if (event.type === 'rebote') {
    if (event.against === 'poste') shotEnded(s, 'poste');
    if (event.against === 'poste') s.events.push({ minute: minuteOf(s), type: 'poste', side: s.shot?.side ?? 'local', playerId: s.shot?.shooterId ?? null });
    return;
  }
  const last = byId(s, s.lastTouchId)?.side ?? 'local';
  const { length: L, width: W } = s.pitch;
  if (event.line === 'banda') {
    stop(s, 'banda', rival(last), { x: clamp(event.at.x, -L / 2 + 1, L / 2 - 1), y: Math.sign(event.at.y) * (W / 2 - 0.2) });
    return;
  }
  const defending: Side = event.at.x > 0 ? 'visitante' : 'local';
  if (last === defending) {
    s.teams[rival(defending)].stats.corners++;
    stop(s, 'corner', rival(defending), { x: Math.sign(event.at.x) * (L / 2 - 0.3), y: Math.sign(event.at.y) * (W / 2 - 0.3) });
  } else {
    const missed = s.shot && byId(s, s.shot.shooterId);
    const clear = (s.shot?.xg ?? 0) >= MATCHDAY.rue.xg && !s.humans;
    if (missed) rue(s, missed, clear);
    stop(s, 'puerta', defending, { x: Math.sign(event.at.x) * (L / 2 - 5.5), y: Math.sign(event.at.y) * 5 });
    // La que había que meter: antes de sacar, se ve la cara de quien la falló.
    if (missed && clear) { s.rueId = missed.id; s.phaseTimer += MATCHDAY.rue.linger; }
  }
}

/** Rabia al fallar: cada quien a su manera; si era clara, también les duele a los de cerca. */
function rue(s: MatchState, p: MatchPlayer, clear: boolean): void {
  if (!clear) { emote(p, 'lamento', 2); return; }
  p.action = 'libre';
  p.actionLock = 0;
  emote(p, (['lamento', 'cesped', 'rodillas'] as const)[(p.jersey + s.events.length) % 3]!, MATCHDAY.rue.seconds);
  for (const o of s.players) if (o.side === p.side && o !== p && dist(o.pos, p.pos) < 14) emote(o, 'lamento', 2);
}

/** Se lesiona: se queda en el suelo y sale en la parada. Tu jugador aguanta cojeando y se recupera tras el partido. */
export function hurt(s: MatchState, p: MatchPlayer): void {
  if (p.hurt) return;
  s.events.push({ minute: minuteOf(s), type: 'lesion', side: p.side, playerId: p.id });
  p.hurt = true;
  p.energy = Math.min(p.energy, 22);
  p.action = 'suelo';
  p.actionLock = 2.6;
}

export type Card = 'amarilla' | 'roja' | null;
/** Qué se lleva quien hace la falta, según quién pite. */
export function cardFor(s: MatchState, slide: boolean, side?: Side): Card {
  const t = M.tackle;
  const k = whistle(s).cards * (side ? s.captain?.mood[side].cards ?? 1 : 1);
  const roll = rnd(s);
  return roll < t.redOnFoul * (slide ? 3 : 1) * k ? 'roja' : roll < (slide ? t.slideYellow : t.yellowOnFoul) * k ? 'amarilla' : null;
}
/** ¿Está dentro del área que ataca? */
export function inBox(s: MatchState, on: MatchPlayer): boolean {
  const { x, y } = on.pos;
  const deep = s.pitch.length / 2 - x * dirOf(on.side);
  return s.pitch.boundary === 'lineas' ? deep < 16.5 && Math.abs(y) < 20.2 : deep < 6 && Math.abs(y) < 6;
}
/** Sin tarjeta, a veces el árbitro para y avisa: si fue fuerte, si repite o porque hoy le da por ahí. A cada uno, una vez. */
function scolds(s: MatchState, by: MatchPlayer, slide: boolean): boolean {
  if (s.pitch.boundary !== 'lineas' || by.yellow || s.events.some((e) => e.warn && e.playerId === by.id)) return false;
  const again = s.events.some((e) => e.type === 'falta' && e.playerId === by.id);
  return again || (s.seed + s.events.length * 7 + by.jersey) % (slide ? 2 : 5) === 0;
}
export function awardFoul(s: MatchState, by: MatchPlayer, on: MatchPlayer, slide: boolean, card = cardFor(s, slide, by.side)): void {
  s.teams[by.side].stats.fouls++;
  by.rating -= 0.12;
  emote(by, 'protesta', 2.2);
  on.action = 'suelo';
  on.actionLock = 0.9;
  s.events.push({ minute: minuteOf(s), type: 'falta', side: by.side, playerId: by.id, ...(!card && scolds(s, by, slide) ? { warn: true as const } : {}) });
  if (card) book(s, by, card === 'roja');
  if (slide && rnd(s) < BALANCE_CONFIG.discipline.slideInjuryChance) hurt(s, on);
  maybeBrawl(s, by, on);
  if (inBox(s, on)) stop(s, 'penalti', on.side, { x: dirOf(on.side) * (s.pitch.length / 2 - Math.min(11, s.pitch.length * 0.16)), y: 0 });
  else stopForFoul(s, on.side, on.pos);
}
export function stopForFoul(s: MatchState, side: Side, at: Vec2): void {
  const { length: L, width: W } = s.pitch;
  stop(s, 'falta', side, { x: clamp(at.x, -L / 2 + 1, L / 2 - 1), y: clamp(at.y, -W / 2 + 1, W / 2 - 1) });
}

export function awardOffside(s: MatchState, p: MatchPlayer): void {
  const i = s.pass?.offside.indexOf(p.id) ?? -1;
  const seen = i >= 0 && s.pass?.line !== undefined ? { offside: { line: s.pass.line, by: s.pass.ahead?.[i] ?? 0, ago: s.pass.age, ...(s.pass.still ? { still: s.pass.still } : {}) } } : {};
  s.events.push({ minute: minuteOf(s), type: 'fuera-de-juego', side: p.side, playerId: p.id, ...seen });
  const { length: L, width: W } = s.pitch;
  stop(s, 'falta', rival(p.side), { x: clamp(p.pos.x, -L / 2 + 6, L / 2 - 6), y: clamp(p.pos.y, -W / 2 + 1, W / 2 - 1) });
}
