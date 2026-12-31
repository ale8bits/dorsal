import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchState } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { byId, dirOf } from './geometry.ts';

const T = BALANCE_CONFIG.match.added;

/** Minutos que añade el árbitro a esta parte: por lo que se ha parado el juego. */
export function addedMinutes(s: MatchState): number {
  const from = (s.half - 1) * 45;
  let lost = T.base[s.half - 1]!;
  for (const e of s.events) if (s.half === 2 ? e.minute > from : e.minute <= 45) lost += T.cost[e.type as keyof typeof T.cost] ?? 0;
  return clamp(Math.round(lost), 1, T.max);
}

const limit = (s: MatchState): number => s.halfSeconds * (1 + (s.added ?? 0) / 45);

/** ¿Hay una jugada a medias? Un tiro, un saque por hacer o un equipo atacando. */
function playing(s: MatchState): boolean {
  if (s.shot || s.takerId) return true;
  const side = byId(s, s.ballOwnerId)?.side ?? s.pass?.side ?? byId(s, s.lastTouchId)?.side;
  if (!side) return false;
  const deep = s.ball.x * dirOf(side) / (s.pitch.length / 2);
  // Pasado un buen rato, solo se espera por una ocasión clara.
  return deep > (s.clock > limit(s) + T.patience ? T.clear : T.attack) && s.clock < limit(s) + T.patience * 2;
}

/** Parado el juego y cumplido el tiempo, solo se deja sacar lo que puede acabar en gol. */
function worthTaking(s: MatchState): boolean {
  const sp = s.setPiece;
  if (!sp || sp.type === 'corner' || sp.type === 'penalti') return sp !== null;
  return sp.type === 'falta' && sp.at.x * dirOf(sp.side) / (s.pitch.length / 2) > T.attack;
}

/** Al cumplirse los 45 se anuncia el añadido; el final espera a que acabe la jugada. */
export function halfIsOver(s: MatchState): boolean {
  if (s.clock < s.halfSeconds) return false;
  if (s.added == null) s.added = addedMinutes(s);
  if (s.clock < limit(s)) return false;
  return s.phase === 'en-juego' ? !playing(s) : s.phase === 'balon-parado' ? !worthTaking(s) : s.phase === 'gol';
}

export function endHalf(s: MatchState): void {
  s.phase = s.half === 1 ? 'descanso' : 'final';
  s.phaseTimer = 2;
  s.setPiece = s.penalty = s.takerId = s.goalKick = s.cornerAim = s.forcedKick = null;
  s.staged = false;
  // Se acabó la jugada: nadie se queda a medio paso ni a media entrada.
  for (const p of s.players) { p.vel = { x: 0, y: 0 }; if (p.action !== 'suelo') { p.action = 'libre'; p.actionLock = 0; } }
}
