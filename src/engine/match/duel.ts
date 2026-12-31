import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchInput, MatchPlayer, MatchState, Side, Vec2 } from '../../types/index.ts';
import { dirOf, dist, interceptPoint, isKeeper, topSpeed } from './geometry.ts';

/** ¿Lo mueve una persona ahora mismo? */
export const isControlled = (s: MatchState, id: string): boolean => id === s.controlledPlayerId || id === s.secondPlayerId;
/** ¿Lo movería una persona si le llega el balón? */
export const isHuman = (s: MatchState, p: MatchPlayer): boolean => isControlled(s, p.id) || s.humans?.includes(p.side) === true;

const { switching: W, tickDt: DT } = BALANCE_CONFIG.match;
type Order = Pick<MatchInput, 'move' | 'command'>;

/** Dónde hace falta un defensor: en el corte si el balón va suelto; si lo lleva un rival, entre él y tu portería. */
export function duty(s: MatchState, p: MatchPlayer): Vec2 & { t: number } {
  const owner = s.players.find((o) => o.id === s.ballOwnerId);
  const back = -dirOf(p.side);
  const reach = (at: Vec2) => ({ ...at, t: dist(p.pos, at) / topSpeed(p) });
  const cover = (o: MatchPlayer) => reach({ x: o.pos.x + o.vel.x * 0.4 + back * 1.6, y: (o.pos.y + o.vel.y * 0.4) * 0.97 });
  if (owner) return cover(owner);
  const cut = interceptPoint(s, p);
  const target = s.pass && s.pass.side !== p.side ? s.players.find((o) => o.id === s.pass!.toId) : undefined;
  if (!target || cut.t < 1.2) return cut;
  // Si el pase no se puede cortar, vale quien llegue a encimar al que lo recibe.
  const mark = cover(target);
  return mark.t + 0.3 < cut.t ? { ...mark, t: mark.t + 0.3 } : cut;
}
/** Metros que te ha sacado el balón hacia tu portería. */
const behind = (s: MatchState, p: MatchPlayer): number => (p.pos.x - s.ball.x) * dirOf(p.side);
/** Segundos hasta ser útil; ir por detrás de la jugada cuenta como llegar tarde. */
const lateness = (s: MatchState, p: MatchPlayer): number => duty(s, p).t + (s.ballOwnerId && behind(s, p) > 1 ? W.late : 0);
const fieldOf = (s: MatchState, side: Side): MatchPlayer[] => s.players.filter((p) => p.side === side && !p.sentOff && !isKeeper(p));

/** A quién pasas con el botón: el más cercano al balón o, si ya lo llevas, el siguiente. */
export function nextOf(s: MatchState, side: Side, current: string | null): string | null {
  if (s.ballOwnerId && s.players.find((p) => p.id === s.ballOwnerId)?.side === side) return null;
  return fieldOf(s, side).filter((p) => p.id !== current).sort((a, b) => dist(a.pos, s.ball) - dist(b.pos, s.ball))[0]?.id ?? null;
}

/** Tu pase es de quien de verdad llega: si se desvía o no iba a nadie, pasa al compañero que antes lo alcanza. */
export function handOver(s: MatchState): void {
  const pass = s.pass;
  const passer = pass && s.players.find((p) => p.id === pass.fromId);
  if (!pass || !passer || s.ballOwnerId || pass.age < 0.12 || !isHuman(s, passer)) return;
  const { side } = pass;
  const rank = fieldOf(s, side).filter((p) => p.id !== pass.fromId && !pass.offside.includes(p.id)).map((p) => ({ p, t: interceptPoint(s, p).t })).sort((a, b) => a.t - b.t);
  const best = rank[0];
  if (!best || best.t >= 3) return;
  const now = rank.find((r) => r.p.id === pass.toId)?.t ?? Infinity;
  if (best.t + BALANCE_CONFIG.match.assist.handover < now) pass.toId = best.p.id;
}

function pick(s: MatchState, side: Side, current: string | null, order?: Order): string | null {
  const memory = (s.switched ??= {});
  const about = s.ballOwnerId ?? (s.pass ? `pase-${s.pass.toId}` : 'suelto');
  const m = (memory[side] ??= { left: 0, since: W.dwell, glide: 0, behind: 0, about });
  const fresh = m.about !== about;
  m.about = about;
  m.left = Math.max(0, m.left - DT);
  m.glide = Math.max(0, m.glide - DT);
  m.since += DT;

  const team = s.players.filter((p) => p.side === side && !p.sentOff);
  const owner = team.find((p) => p.id === s.ballOwnerId);
  const by = owner?.id ?? (s.pass?.side === side ? team.find((p) => p.id === s.pass?.toId)?.id : null);
  // Con el balón, o con él en camino, mandas en quien lo tiene.
  if (by) { Object.assign(m, { left: 0, glide: 0, behind: 0, since: W.dwell }); return by; }
  const field = fieldOf(s, side);
  const now = field.find((p) => p.id === current);
  if (order?.command?.type === 'cambiar' && now) {
    Object.assign(m, { left: W.hold, since: 0, glide: 0, behind: 0 });
    return nextOf(s, side, now.id) ?? now.id;
  }
  // Lo que elegiste vale mientras la jugada sea la misma.
  if (fresh && m.left < W.hold - 0.5) m.left = 0;
  const mode = s.switching ?? 'auto';
  const free = !s.ballOwnerId && (!s.pass || s.ball.z > 1.2);
  if (now && (m.left > 0 || mode === 'manual' || (mode === 'sueltos' && !free))) return now.id;

  const rank = field.map((p) => ({ p, t: lateness(s, p) })).sort((a, b) => a.t - b.t);
  const best = rank[0];
  if (!best) return null;
  if (!now) return best.p.id;
  const rivalNear = s.ballOwnerId !== null && dist(now.pos, s.ball) < W.duel;
  m.behind = s.ballOwnerId && behind(s, now) > 1.5 ? m.behind + DT : 0;
  // En pleno duelo no se te quita al jugador, salvo que ya te hayan superado.
  if (best.p.id === now.id || (now.actionLock > 0 && now.actionLock < W.stuck) || (rivalNear && now.actionLock <= 0 && m.behind < W.beatenAfter)) return now.id;
  const gain = rank.find((r) => r.p.id === now.id)!.t + now.actionLock - best.t;
  const ready = m.since >= W.dwell || ((fresh || free) && m.since >= W.quick);
  if (!ready || gain < (fresh || free || m.behind >= W.beatenAfter ? W.event : W.gain)) return now.id;
  Object.assign(m, { since: 0, glide: W.glide, behind: 0 });
  return best.p.id;
}
/** Partido rápido: llevas al mejor situado, o al que elijas. En la carrera no se usa: ahí solo eres tú. */
export function autoSwitch(s: MatchState, first?: Order, second?: Order): void {
  if (!s.humans) return;
  const [one, two] = s.humans;
  if (one) s.controlledPlayerId = pick(s, one, s.controlledPlayerId, first);
  if (two) s.secondPlayerId = pick(s, two, s.secondPlayerId ?? null, second);
}
