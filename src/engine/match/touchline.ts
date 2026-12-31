import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { Formation, MatchPlayer, MatchState, Mentality, PlayStyle, Position, Side, Tweak } from '../../types/index.ts';
import { FORMATIONS, lineOf } from './formations.ts';
import { isKeeper } from './geometry.ts';
import { minuteOf } from './kicks.ts';
import { substitute } from './setup.ts';

/** Órdenes del DT con el partido en marcha. Los cambios esperan a que el juego se pare. */
export function orderSub(s: MatchState, side: Side, outId: string, inId: string): string | null {
  const t = s.teams[side];
  const orders = (t.orders ??= []);
  if (!s.players.some((p) => p.id === outId && p.side === side && !p.sentOff)) return 'Ese jugador ya no está en el campo.';
  if (!t.bench.some((p) => p.id === inId)) return 'Ese jugador no está en el banquillo.';
  const at = orders.findIndex((o) => o.outId === outId || o.inId === inId);
  if (at >= 0) orders.splice(at, 1);
  if (t.substitutionsLeft - orders.length <= 0) return 'No te quedan cambios.';
  orders.push({ outId, inId });
  return null;
}
export function applyOrders(s: MatchState): void {
  for (const side of ['local', 'visitante'] as const) {
    const t = s.teams[side];
    if (!t.orders?.length) continue;
    for (const o of t.orders) substitute(s, side, o.outId, o.inId, minuteOf(s));
    t.orders = [];
  }
}
const gap = (p: MatchPlayer, at: Position): number => (p.position === at ? 0 : lineOf(p.position) === lineOf(at) ? 3 : 10);
/** Otro dibujo con los que están en el campo. Con uno menos, sobra un puesto de arriba. */
export function reshape(s: MatchState, side: Side, formation: Formation): void {
  const t = s.teams[side];
  if (t.formation === formation) return;
  t.formation = formation;
  const men = s.players.filter((p) => p.side === side && !p.sentOff && !isKeeper(p));
  const slots = FORMATIONS[formation].filter((x) => x.position !== 'POR').slice(0, men.length);
  const free = [...slots];
  for (const p of [...men].sort((a, b) => Math.min(...slots.map((x) => gap(b, x.position))) - Math.min(...slots.map((x) => gap(a, x.position))))) {
    const cost = (x: (typeof slots)[number]) => gap(p, x.position) + Math.hypot(p.slot.x - x.x, p.slot.y - x.y) * 2;
    const best = free.reduce((a, b) => (cost(b) < cost(a) ? b : a));
    free.splice(free.indexOf(best), 1);
    p.slot = { x: best.x, y: best.y };
    p.position = best.position;
  }
}
export function retune(s: MatchState, side: Side, o: { mentality?: Mentality; style?: PlayStyle; tweak?: Tweak }): void {
  const t = s.teams[side];
  if (o.mentality) { t.mentality = o.mentality; t.pressing = BALANCE_CONFIG.match.mentalities[o.mentality].pressing * 100; }
  if (o.style) t.style = o.style;
  if (o.tweak) t.tweak = o.tweak;
}
