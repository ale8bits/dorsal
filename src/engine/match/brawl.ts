import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { dist, emote, isKeeper, rnd } from './geometry.ts';
import { minuteOf } from './kicks.ts';
import { whistle } from './referee.ts';

const R = BALANCE_CONFIG.match.brawl;

/** Tarjeta: con la segunda amarilla, a la calle. */
export function book(s: MatchState, p: MatchPlayer, red: boolean): void {
  if (p.sentOff) return;
  const minute = minuteOf(s);
  const second = !red && p.yellow;
  if (red || second) {
    p.sentOff = true;
    p.rating -= 1.5;
    s.events.push({ minute, type: 'roja', side: p.side, playerId: p.id, ...(second ? { second: true } : {}) });
  } else {
    p.yellow = true;
    p.rating -= 0.25;
    s.events.push({ minute, type: 'amarilla', side: p.side, playerId: p.id });
  }
}

/** Lo caliente que está el partido: probabilidad de que esta falta acabe en bronca. */
export function tension(s: MatchState): number {
  if (s.pitch.boundary !== 'lineas' || s.events.some((e) => e.type === 'rina')) return 0;
  const fouls = s.teams.local.stats.fouls + s.teams.visitante.stats.fouls;
  const cards = s.events.filter((e) => e.type === 'amarilla' || e.type === 'roja').length;
  const gap = Math.abs(s.teams.local.goals - s.teams.visitante.goals);
  const late = minuteOf(s) >= R.late && gap <= 1 ? (gap === 0 ? R.tied : R.close) : 0;
  const heat = s.spicy ? R.spicy + Math.max(0, fouls + cards - R.fouls) * R.perFoul : 0;
  return clamp((late * (s.spicy ? 1.5 : 1) + heat) * whistle(s).heat, 0, R.most);
}

/** Bronca tras una falta: los dos del choque se encaran y se meten los que están cerca. Se paga con tarjetas. */
export function maybeBrawl(s: MatchState, by: MatchPlayer, on: MatchPlayer): void {
  const chance = tension(s);
  if (chance <= 0 || rnd(s) >= chance || isKeeper(on) || isKeeper(by) || on.hurt) return;
  const near = (side: MatchPlayer['side']) => s.players.filter((p) => p.side === side && p !== by && p !== on && !p.sentOff && !isKeeper(p))
    .sort((a, b) => dist(a.pos, on.pos) - dist(b.pos, on.pos)).slice(0, 2);
  const helpers = [...near(by.side), ...near(on.side)];
  s.events.push({ minute: minuteOf(s), type: 'rina', side: by.side, playerId: by.id, against: on.id, others: helpers.map((p) => p.id) });
  // Quien pegó la patada se lleva la peor parte; quien la recibe, por contestar.
  if (rnd(s) < R.red) book(s, by, true); else if (rnd(s) < R.yellowBy) book(s, by, false);
  if (rnd(s) < R.redBack) book(s, on, true); else if (rnd(s) < R.yellowOn) book(s, on, false);
  for (const p of helpers) if (!p.yellow && rnd(s) < R.yellowOther) book(s, p, false);
  for (const p of [by, on, ...helpers]) { p.rating -= 0.1; p.energy = Math.max(5, p.energy - R.energy); if (!p.sentOff) emote(p, 'protesta', 3); }
}
