import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchInput, MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { dirOf, dist, goalOf, isKeeper } from './geometry.ts';
import { loft, pass, receiverFor, shoot } from './kicks.ts';

const M = BALANCE_CONFIG.match;
const I = M.intent;
export type Kick = Extract<MatchInput['command'], { type: 'pase' | 'tiro' | 'elevado' }>;

const apart = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** ¿Hay un compañero justo en la línea a la que apuntas? */
function mateAhead(s: MatchState, p: MatchPlayer, angle: number, within: number): boolean {
  return s.players.some((m) => m.side === p.side && m !== p && !m.sentOff && !isKeeper(m) && dist(m.pos, p.pos) > 3 && dist(m.pos, p.pos) < within
    && apart(Math.atan2(m.pos.y - p.pos.y, m.pos.x - p.pos.x), angle) < I.mate);
}

/**
 * Los tres botones tiran y pasan: manda a dónde apuntas. B sale rasa, A fuerte y C por alto.
 * Sin tocar la palanca, o en una jugada a balón parado, cada uno hace lo suyo de siempre.
 */
export function kickIntent(s: MatchState, p: MatchPlayer, aim: Vec2, button: Kick['type']): 'tira' | 'pasa' | null {
  if (s.forcedKick || s.restart || s.takerId === p.id || s.cornerAim || isKeeper(p) || Math.hypot(aim.x, aim.y) < 0.3) return null;
  const goal = goalOf(s, p.side);
  const d = dist(p.pos, goal);
  const angle = Math.atan2(aim.y, aim.x);
  const half = s.pitch.goalWidth / 2;
  const posts = [-half, half].map((y) => Math.atan2(y - p.pos.y, goal.x - p.pos.x));
  // Apuntar «a portería» es apuntar entre los postes, con un margen.
  const off = Math.max(0, apart(angle, Math.atan2(-p.pos.y, goal.x - p.pos.x)) - apart(posts[0]!, posts[1]!) / 2);
  if (button === 'pase') return d < I.near && off < I.mouth && !mateAhead(s, p, angle, d - 2) ? 'tira' : null;
  if (button === 'elevado') return d < I.lob && off < I.mouth ? 'tira' : off > I.side && mateAhead(s, p, angle, 45) ? 'pasa' : null;
  // Cerca, arriba y abajo eligen palo: solo es pase si apuntas claramente hacia atrás.
  const back = Math.cos(angle) * dirOf(p.side) < -0.4;
  return (back || (d > I.far && off > I.mouth)) && mateAhead(s, p, angle, 42) ? 'pasa' : null;
}

/** Toque corto de A: sale al momento y sin fuerza. A portería si la tienes a mano; si no, al compañero que mejor te venga. */
function tapBall(s: MatchState, p: MatchPlayer, aim: Vec2, corner: number | undefined): void {
  const T = I.tap;
  const goal = goalOf(s, p.side);
  const d = dist(p.pos, goal);
  const angle = Math.hypot(aim.x, aim.y) < 0.3 ? p.facing : Math.atan2(aim.y, aim.x);
  const wide = apart(angle, Math.atan2(-p.pos.y, goal.x - p.pos.x)) > T.open;
  const mate = receiverFor(s, p, aim, 'raso');
  const shot = !isKeeper(p) && d < T.range && !(wide && mateAhead(s, p, angle, 42)) && Math.cos(angle) * dirOf(p.side) > -0.4;
  if (shot) shoot(s, p, T.power, corner, 0, false, false, T.height);
  else pass(s, p, mate, 'raso');
}

export function kickBall(s: MatchState, p: MatchPlayer, aim: Vec2, c: Kick): void {
  const intent = kickIntent(s, p, aim, c.type);
  const goal = goalOf(s, p.side);
  const corner = Math.abs(aim.y) > 0.2 ? Math.sign(aim.y) * (s.pitch.goalWidth / 2 - 0.7) : undefined;
  if (c.type === 'tiro' && c.tap) tapBall(s, p, aim, corner);
  else if (c.type === 'pase') {
    // Rasa y colocada: a ras de hierba, con menos fuerza que la A.
    if (intent === 'tira') shoot(s, p, clamp(0.3 + c.power * 0.5, 0.3, 0.8), corner, 0, false, false, 0.35);
    else pass(s, p, receiverFor(s, p, aim, c.kind, c.power), c.kind, undefined, c.kind === 'raso' || c.kind === 'filtrado' ? c.power : 0);
  } else if (c.type === 'elevado') {
    if (intent === 'pasa') { const kind = dist(p.pos, goal) < 42 ? 'centro' : 'cambio-banda'; pass(s, p, receiverFor(s, p, aim, kind, c.power), kind, undefined, c.power); }
    else if (intent === 'tira') shoot(s, p, (c.power ?? 0) > M.passPower.tap ? c.power! : 0.5, corner, 0, false, true);
    else loft(s, p, aim, c.power);
  } else if (intent === 'pasa') pass(s, p, receiverFor(s, p, aim, 'raso', Math.max(0.45, c.power)), 'raso', undefined, Math.max(0.45, c.power));
  else if (dist(p.pos, goal) < M.shot.human.range) shoot(s, p, clamp(c.power, 0.1, 1), corner, c.curl);
  else pass(s, p, null, 'cambio-banda');
}
