import { BALANCE_CONFIG } from '../../config/balance.ts';
import { MATCHDAY } from '../../config/matchday.ts';
import type { MatchPlayer, MatchState } from '../../types/index.ts';
import { removeSentOff } from './bench.ts';
import { book } from './brawl.ts';
import { byId, dirOf, dist, emote, isKeeper, nearestRival, rnd } from './geometry.ts';
import { minuteOf } from './kicks.ts';
import { whistle } from './referee.ts';
import { inBox, stopForFoul, type Card } from './rules.ts';

const A = MATCHDAY.advantage;

/** Hay falta, pero al equipo que la recibe le va mejor seguir: se deja jugar. Falso si hay que pitar ya. */
export function playOn(s: MatchState, by: MatchPlayer, on: MatchPlayer, slide: boolean, card: Card): boolean {
  if (card === 'roja' || s.pitch.boundary !== 'lineas' || s.still || s.advantage || inBox(s, on) || on.pos.x * dirOf(on.side) < A.from * s.pitch.length) return false;
  const stands = (A.chance + (on.skill.strength / 100 - 0.6) * A.strength) * (slide ? A.slide : 1) * whistle(s).advantage;
  if (rnd(s) >= stands) return false;
  // O sigue en pie con el balón, o le cae a un compañero solo.
  const mate = slide ? s.players.filter((p) => p.side === on.side && p !== on && !isKeeper(p) && dist(p.pos, on.pos) < A.mate && nearestRival(s, p.side, p.pos) > A.space && p.pos.x * dirOf(p.side) > on.pos.x * dirOf(on.side) - 4)
    .sort((a, b) => dist(a.pos, on.pos) - dist(b.pos, on.pos))[0] : undefined;
  if (slide && !mate) return false;
  const at = { x: on.pos.x, y: on.pos.y };
  if (mate) {
    const [dx, dy] = [mate.pos.x - s.ball.x, mate.pos.y - s.ball.y];
    const d = Math.hypot(dx, dy) || 1;
    on.action = 'suelo'; on.actionLock = on.touchLock = 0.9;
    s.ballOwnerId = null;
    s.lastTouchId = on.id;
    Object.assign(s.ball, { vx: dx / d * 11, vy: dy / d * 11, vz: 0, curl: 0 });
    s.pass = { fromId: on.id, toId: mate.id, side: on.side, age: 0, offside: [] };
    s.teams[on.side].stats.passes++;
  } else {
    on.vel.x *= A.slow; on.vel.y *= A.slow;
    emote(on, 'tropieza', 0.5);
    s.ownerImmune = Math.max(s.ownerImmune, A.immune);
  }
  by.actionLock = Math.max(by.actionLock, A.lock);
  by.touchLock = Math.max(by.touchLock, A.lock + 0.2);
  by.rating -= 0.12;
  s.teams[by.side].stats.fouls++;
  s.advantage = { side: on.side, byId: by.id, at, left: A.seconds, card };
  s.events.push({ minute: minuteOf(s), type: 'ventaja', side: on.side, playerId: on.id });
  return true;
}

/** Cada paso: si la ventaja no llega a nada, se vuelve a la falta; si llega, la tarjeta espera a la próxima parada. */
export function watchAdvantage(s: MatchState): void {
  const a = s.advantage;
  if (a) {
    const lost = s.phase === 'en-juego' ? s.players.some((p) => p.id === s.ballOwnerId && p.side !== a.side) : s.phase === 'balon-parado' && s.setPiece?.side !== a.side;
    a.left -= BALANCE_CONFIG.match.tickDt;
    if (lost) {
      s.advantage = null;
      const by = byId(s, a.byId);
      if (by) s.events.push({ minute: minuteOf(s), type: 'falta', side: by.side, playerId: by.id });
      stopForFoul(s, a.side, a.at);
      if (by && a.card) book(s, by, false);
    } else if (a.left <= 0 || s.phase !== 'en-juego' || s.shot?.side === a.side) {
      s.advantage = null;
      if (a.card) (s.owed ??= []).push(a.byId);
    }
  }
  if (s.owed?.length && s.phase !== 'en-juego') {
    for (const id of s.owed) { const p = byId(s, id); if (p) book(s, p, false); }
    s.owed = [];
    removeSentOff(s);
  }
}
