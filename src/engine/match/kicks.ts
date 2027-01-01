import { BALANCE_CONFIG } from '../../config/balance.ts';
import { MATCHDAY } from '../../config/matchday.ts';
import type { AirMove, MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { follow } from './aerial.ts';
import { shotEnded, trackOf } from './track.ts';
import { stepBall } from './ball.ts';
import { isControlled } from './duel.ts';
import { passSent, shotEdge } from './flow.ts';
import { clamp } from '../core/math.ts';
import { bell, bySkill, byId, dirOf, dist, expectedGoals, goalOf, has, isKeeper, isMate, isOffside, laneRisk, offsideLine, nearestRival, rival, rnd, emote } from './geometry.ts';

const M = BALANCE_CONFIG.match;
const FX = BALANCE_CONFIG.skills.fx;
const A = MATCHDAY.acrobatics;
export type PassKind = 'raso' | 'filtrado' | 'seguridad' | 'cambio-banda' | 'centro';

function release(s: MatchState, p: MatchPlayer, vx: number, vy: number, vz: number, curl = 0): void {
  Object.assign(s.ball, { vx, vy, vz, curl });
  delete s.ball.soft;
  delete s.ball.dip;
  // Con la mano si va por abajo; de volea si va por alto.
  const thrown = p.hands && vz <= 0;
  s.handOff = p.hands ? { side: p.side, left: M.handOff } : null;
  if (p.hands) { p.hands = false; s.ball.z = thrown ? 1.5 : 0.7; if (thrown) p.save = 'mano'; else delete p.save; }
  if (vz > 0) s.ball.z = Math.max(s.ball.z, 0.05);
  if (p.mood?.kind === 'banda') { p.mood = { kind: 'lanza', left: 0.36 }; s.ball.z = 1.5; }
  s.ballOwnerId = null;
  s.lastTouchId = p.id;
  s.ownerImmune = 0;
  s.forcedKick = null;
  s.restart = false;
  s.barredId = s.takerId === p.id ? p.id : null;
  s.takerId = null;
  s.cornerAim = s.goalKick = null;
  for (const w of s.players) if (s.wall?.includes(w.id)) w.actionLock = 0;
  s.wall = [];
  p.touchLock = 0.4;
  p.action = 'pase';
  p.actionLock = thrown ? 0.36 : 0.22;
  p.facing = Math.atan2(vy, vx);
}

/** Tiempo de vuelo con arrastre para recorrer `d` metros a `v`. */
const flightTime = (d: number, v: number): number => (Math.exp(M.airDrag * d) - 1) / (M.airDrag * v);

const F = M.passing;
const P = M.passPower;
/** Tramo de la barra que vale para un compañero a `d` metros. */
export function passWindow(d: number, high = false): [from: number, to: number] {
  const R = high ? M.loftPower : P;
  const need = clamp((d - R.near) / R.span, 0, 1);
  return [Math.max(0, need - P.under), Math.min(1, need + P.over)];
}
/** Cuánto te has quedado corto (negativo) o pasado; 0 dentro del margen o con un toque corto. */
function misjudged(power: number, d: number): number {
  const [from, to] = passWindow(d);
  return power <= P.tap || (power >= from && power <= to) ? 0 : power < from ? power - from : power - to;
}
/** `power`: solo en los pases que mide una persona. `soft`: con qué velocidad debe llegar, si ya está calculado. */
export function pass(s: MatchState, p: MatchPlayer, to: MatchPlayer | null, asked: PassKind, aim?: Vec2, power = 0, soft?: number): void {
  const off = to && asked === 'raso' ? misjudged(power, dist(p.pos, to.pos)) : 0;
  const kind = asked;
  const lofted = kind === 'centro' || kind === 'cambio-banda';
  const charged = power > P.tap;
  const R = lofted ? M.loftPower : P;
  const blind = charged ? R.near + R.span * power : 14;
  // Más barra es siempre un balón más rápido, esté cerca o lejos el compañero.
  const push = charged && !lofted && kind !== 'filtrado' ? P.speed[0] + P.speed[1] * power : 0;
  const beyond = s.restart ? [] : s.players.filter((o) => o.side === p.side && o.id !== p.id && isOffside(s, o));
  const offside = beyond.map((o) => o.id);
  const line = beyond.length ? offsideLine(s, p.side) : 0;
  const seen = beyond.length ? { line: line * dirOf(p.side), ahead: beyond.map((o) => o.pos.x * dirOf(p.side) - line), still: {
    last: s.players.find((o) => o.side !== p.side && Math.abs(o.pos.x * dirOf(p.side) - line) < 1e-6)?.id ?? null, ball: { x: s.ball.x, y: s.ball.y },
    spots: s.players.map((o) => ({ id: o.id, x: o.pos.x, y: o.pos.y, facing: o.facing })),
  } } : {};
  const from = p.pos;
  const dir = dirOf(p.side);
  const raw = aim ?? to?.pos ?? { x: from.x + Math.cos(p.facing) * blind, y: from.y + Math.sin(p.facing) * blind };
  const travel = dist(from, raw) / (lofted ? F.airPace : Math.max(F.pace, push * 0.9));
  const target = { ...raw };
  if (to && !aim) {
    target.x += to.vel.x * travel * 0.85;
    target.y += to.vel.y * travel * 0.85;
    if (kind === 'filtrado') target.x += dir * (charged ? M.through.lead[0]! + M.through.lead[1]! * power : 6);
    else if (!lofted && power >= P.through && to.vel.x * dir > 2) target.x += dir * P.lead;
  }
  target.x = clamp(target.x, -s.pitch.length / 2 + 1.5, s.pitch.length / 2 - 1.5);
  target.y = clamp(target.y, -s.pitch.width / 2 + 1, s.pitch.width / 2 - 1);

  const d = Math.max(2, dist(from, target));
  const skill = (p.skill.passing * 0.7 + p.skill.vision * 0.3) / 100;
  const pressure = clamp(1 - nearestRival(s, p.side, from) / 3, 0, 1);
  const crafted = (kind === 'centro' && has(s, p, 'rabona')) || (kind === 'filtrado' && has(s, p, 'pase-magico')) || (isKeeper(p) && has(s, p, 'saque'));
  const error = bell(s) * (0.012 + (1.05 - skill) * F.skillError) * (crafted ? FX.pass : 1 + pressure * 0.7) * (p.energy < 30 ? 1.35 : 1) * (isControlled(s, p.id) ? P.steady : 1);
  const angle = Math.atan2(target.y - from.y, target.x - from.x) + error;

  if (lofted) {
    const v = clamp(F.air[0] + d * F.air[1], F.air[2], F.air[3]) * (charged ? 0.88 + 0.3 * power : 1);
    const t = flightTime(d, v) + 0.05;
    const arrive = kind === 'centro' ? 1.3 : 0.2;
    release(s, p, Math.cos(angle) * v, Math.sin(angle) * v, arrive / t + M.gravity * t / 2 * 1.06);
    if (to || charged) s.ball.soft = true;
  } else {
    const decel = M.surfaces[s.pitch.surface].rollDecel;
    const arrive = soft ?? (kind === 'filtrado' ? F.arriveThrough : off < 0 ? Math.max(P.slowest, F.arrive + off * P.slower) : F.arrive);
    const v = clamp(Math.max(push, Math.sqrt(arrive * arrive + 2 * decel * d)) * (1 + bell(s) * 0.05 * (charged || soft ? 0.4 : 1)) * (kind === 'filtrado' && charged ? M.through.pace[0]! + M.through.pace[1]! * power : 1), soft ? soft : F.min, F.max);
    release(s, p, Math.cos(angle) * v, Math.sin(angle) * v, 0);
  }
  s.pass = { kind, fromId: p.id, toId: to?.id ?? null, side: p.side, age: 0, offside, ...seen };
  passSent(s, p, kind);
  s.shot = null;
  s.teams[p.side].stats.passes++;
  const mine = trackOf(s, p);
  if (mine) mine.passes++;
}

/** `height`: metros a los que se apunta; sin ella, la da la fuerza. power 0–1. `aimY` en metros respecto al centro de la portería; sin él, busca el palo lejano al portero. */
/** Falta directa: cuánto tiene que caer el balón para salvar a quien tapa el camino y bajar a portería. Fuerte y sin buen pie, no siempre da. */
function overWall(s: MatchState, p: MatchPlayer, angle: number, d: number, v: number, tz: number, power: number): number {
  const W = M.wall;
  const t = flightTime(d, v);
  let need = 1;
  for (const o of s.players) {
    if (o.side === p.side || isKeeper(o)) continue;
    const [dx, dy] = [o.pos.x - s.ball.x, o.pos.y - s.ball.y];
    const along = dx * Math.cos(angle) + dy * Math.sin(angle);
    if (along < 3 || along > d * W.until || Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle)) > W.corridor + Math.max(0, along - W.distance) * 0.4) continue;
    // Un paso antes: ahí ya lo alcanza un cuerpo, y el balón todavía sube.
    const at = flightTime(Math.min(along, d / 2) < along ? along + 0.8 : along - 0.8, v);
    need = Math.max(need, 2 * (W.clear - tz * at / t) / (at * (t - at)) / M.gravity);
  }
  if (need === 1) return 1;
  return clamp(need * (1 + bell(s) * W.miss * (0.6 + power * 0.8) * (1.25 - p.skill.setPieces / 100)), 1, W.maxDip);
}
export function shoot(s: MatchState, p: MatchPlayer, power: number, aimY?: number, curl = 0, header: AirMove | false = false, lob = false, height?: number): void {
  const air = header === 'volea' || header === 'chilena' ? A[header] : null;
  const human = isControlled(s, p.id) && !header;
  const H = M.shot.human;
  const goal = goalOf(s, p.side);
  const from = header ? { x: s.ball.x, y: s.ball.y } : p.pos;
  const d = Math.max(3, dist(from, goal));
  const corner = s.pitch.goalWidth / 2 - 0.55;
  const keeper = s.players.find((o) => o.side !== p.side && isKeeper(o));
  const away = keeper && keeper.pos.y > 0 ? -1 : 1;
  const y = aimY ?? away * corner * (0.55 + rnd(s) * 0.45);
  const pressure = clamp(1 - nearestRival(s, p.side, from) / 2.5, 0, 1);
  const skill = air ? p.skill.finishing * 0.7 + p.skill.dribbling * 0.3 - (header === 'chilena' ? A.chilena.skill : 0) : header ? p.skill.strength * 0.5 + p.skill.positioning * 0.5 + (has(s, p, 'cabezazo') ? FX.cabezazo : 0) : p.skill.finishing;
  const placed = !header && d > 16 && has(s, p, 'rosca');
  const dead = s.forcedKick === 'tiro' && has(s, p, 'lanzador');
  // Vaselina: toque corto con el portero fuera de su línea.
  const chip = lob || (!header && power < 0.4 && d < 32 && has(s, p, 'vaselina') && keeper !== undefined && Math.abs(goal.x - keeper.pos.x) > 2);
  const penalty = s.forcedKick === 'tiro' && d < 12.5 && Math.abs(from.y) < 1;
  const c = M.shot;
  const sigma = (c.baseError + d * c.distanceError * (1.45 - skill / 100) + pressure * c.pressureError * (1.2 - skill / 100))
    * (0.75 + power * 0.45) * (p.energy < 30 ? 1.25 : 1) * (placed ? FX.rosca : 1) * (dead ? FX.lanzador : 1) * (chip ? (has(s, p, 'vaselina') ? 0.45 : 0.9) : 1) * (penalty ? 0.6 : 1) * (air?.error ?? 1)
    * (human ? H.aim * (power >= H.sweet[0]! && power <= H.sweet[1]! ? H.sweetAim : 1) : isMate(s, p) ? M.mates.aim : 1);
  const edge = shotEdge(s, p, d, !header && !lob && s.forcedKick !== 'tiro' && s.takerId !== p.id);
  const ty = clamp(y, -corner, corner) + bell(s) * sigma * 0.75 * edge.aim;
  if (placed && !curl) curl = Math.sign(ty - from.y || 1) * Math.sign(goal.x) * FX.roscaCurl;
  const rise = height !== undefined ? height + bell(s) * sigma * 0.3 : (lob ? 1 : chip ? 0.35 + FX.vaselina : 0.35) + (lob ? 0.5 + power * 0.4 : power) + bell(s) * sigma * (lob || !human ? 0.55 : c.lift);
  // Lo que se va por encima del larguero se recorta: cuanto mejor pega, más la baja.
  const top = s.pitch.goalHeight - 0.25;
  const tz = Math.max(0.1, lob || rise < top ? rise : top + (rise - top) * (human ? bySkill(c.over, skill) : 1 - (1 - bySkill(c.over, skill)) * 0.15));
  // Falta directa: se golpea para que suba y baje, no a romper el balón.
  const wall = s.wall ?? [];
  const direct = !header && !penalty && (s.forcedKick === 'tiro' || s.takerId === p.id || (s.still?.length ?? 0) > 0);
  const fire = power > 0.8 && !header && has(s, p, 'misil') ? FX.misil : 1;
  const v = fire * (chip ? 11 + d * 0.28 + (lob ? (power - 0.5) * 5 : 0) : air ? air.pace[0] + power * air.pace[1] : header ? 13 + power * 4 : c.minSpeed + c.speedRange * (direct ? M.wall.pace : 1) * clamp(power * (0.75 + skill / 300), 0, 1));
  // El efecto desvía: se apunta hacia el lado contrario para que la curva cierre a portería.
  const angle = Math.atan2(ty - from.y, goal.x - from.x);
  const t = flightTime(d, v);
  const dip = direct ? overWall(s, p, angle, d, v, tz, power) : 1;
  release(s, p, Math.cos(angle - curl * t / 2) * v, Math.sin(angle - curl * t / 2) * v, (tz - s.ball.z) / t + M.gravity * dip * t / 2, curl);
  if (dip > 1) s.ball.dip = dip;
  // La barrera salta en su sitio: no sale corriendo a por el balón.
  for (const w of s.players) if (wall.includes(w.id)) { w.action = 'barrera'; w.actionLock = M.wall.jump; }

  const xg = expectedGoals(s, p.side, from) * (air?.xg ?? (header ? 0.7 : 1));
  if (header) follow(p, header);
  else p.action = 'tiro';
  s.shot = { shooterId: p.id, side: p.side, xg, ...(header ? { how: header } : {}), keeperActed: false, reaction: 0, tricky: (human ? H.keeper - (penalty ? 0 : clamp((t - H.seen[0]!) * H.seen[1]!, 0, H.seen[2]!)) : penalty || isControlled(s, p.id) ? 0 : -c.alert + (isMate(s, p) ? M.mates.keeper : 0)) + (!header && !lob && !penalty && d > c.far.from ? c.far.keeper * clamp((skill - c.far.skill) / (99 - c.far.skill), 0, 1) * (human ? 1 : 0.15) : 0) + (placed ? FX.roscaKeeper : 0) + edge.tricky };
  s.pass = null;
  const stats = s.teams[p.side].stats;
  stats.shots++;
  stats.xg += xg;
  if (Math.abs(ty) < s.pitch.goalWidth / 2 && tz < s.pitch.goalHeight) stats.shotsOnTarget++;
  s.events.push({ minute: minuteOf(s), type: 'tiro', side: p.side, playerId: p.id });
  trackOf(s, p)?.shots.push({ x: from.x, y: from.y, minute: minuteOf(s), result: 'fuera' });
}

export const minuteOf = (s: MatchState): number =>
  Math.min(s.half * 45, (s.half - 1) * 45 + Math.floor(s.clock / s.halfSeconds * 45) + 1);

/** El reloj como se lee en el marcador: 45+2 en el añadido. */
export const clockText = (s: MatchState): string => {
  const over = Math.floor((s.clock / s.halfSeconds - 1) * 45) + 1;
  return s.clock > s.halfSeconds ? `${s.half * 45}+${over}` : String(minuteOf(s));
};

/** Balón alto: con la portería de frente y cerca, vaselina; por fuera, centro; si no, cambio de juego. */
export function loftKind(s: MatchState, p: MatchPlayer, aim: Vec2): 'vaselina' | 'centro' | 'cambio-banda' {
  const goal = goalOf(s, p.side);
  const d = dist(p.pos, goal);
  const back = aim.x * dirOf(p.side) < -0.3;
  const central = Math.abs(p.pos.y) < s.pitch.width * 0.22;
  if (s.forcedKick === 'tiro' || (s.forcedKick === null && d < 30 && central && !back)) return 'vaselina';
  return s.forcedKick === 'centro' || (d < 42 && !back) ? 'centro' : 'cambio-banda';
}
/** `power`: con ella, cae a la distancia que marca la barra; un toque corto lo mide solo. */
export function loft(s: MatchState, p: MatchPlayer, aim: Vec2, power = 0): void {
  const kind = loftKind(s, p, aim);
  if (kind === 'vaselina') shoot(s, p, power > P.tap ? power : 0.5, Math.abs(aim.y) > 0.2 ? Math.sign(aim.y) * (s.pitch.goalWidth / 2 - 0.8) : undefined, 0, false, true);
  else pass(s, p, receiverFor(s, p, aim, kind, power), kind, undefined, power);
}

/** Quién va a rematar un córner dirigido a ese punto. */
export const cornerMate = (s: MatchState, p: MatchPlayer, at: Vec2): MatchPlayer | null =>
  s.players.filter((m) => m.side === p.side && m.id !== p.id && !m.sentOff && !isKeeper(m)).sort((a, b) => dist(a.pos, at) - dist(b.pos, at))[0] ?? null;
/** Tu córner, a donde apunta la mira: `elevado` bombeado, `pase` raso y `tiro` tenso y cerrado hacia la portería. */
export function takeCorner(s: MatchState, p: MatchPlayer, how: 'elevado' | 'pase' | 'tiro', power: number): void {
  const at = s.cornerAim!;
  pass(s, p, cornerMate(s, p, at), how === 'pase' ? 'raso' : 'centro', at, how === 'tiro' ? Math.max(0.6, power) : power);
  if (how !== 'tiro') return;
  // La rosca abre primero y se cierra sobre el punto elegido: se ensaya el vuelo y se corrige la salida.
  const from = { ...s.ball };
  const v = Math.hypot(from.vx, from.vy);
  const curl = Math.sign(p.pos.y || 1) * dirOf(p.side) * M.corner.curl;
  const towards = (x: number, y: number) => Math.atan2(y - from.y, x - from.x);
  const start = Math.atan2(from.vy, from.vx);
  const d = dist(from, at);
  let a = start;
  for (let round = 0; round < 4; round++) {
    let b = { ...from, vx: Math.cos(a) * v, vy: Math.sin(a) * v, curl };
    for (let i = 0; i < 240 && dist(b, from) < d; i++) b = stepBall(b, s.pitch, M.tickDt).ball;
    const off = start - towards(b.x, b.y);
    a += Math.atan2(Math.sin(off), Math.cos(off));
  }
  Object.assign(s.ball, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, curl });
}

/** Compañero en la dirección pedida; con potencia, el que está a esa distancia. El riesgo de la línea resta. */
export function receiverFor(s: MatchState, p: MatchPlayer, aim: Vec2, kind: PassKind, power = 0): MatchPlayer | null {
  const angle = Math.hypot(aim.x, aim.y) > 0.2 ? Math.atan2(aim.y, aim.x) : p.facing;
  let best: MatchPlayer | null = null;
  let bestScore = -Infinity;
  for (const m of s.players) {
    if (m.side !== p.side || m.id === p.id || m.sentOff) continue;
    const d = dist(p.pos, m.pos);
    if (d < 2 || d > (kind === 'centro' || kind === 'cambio-banda' ? 65 : 42)) continue;
    let off = Math.abs(Math.atan2(m.pos.y - p.pos.y, m.pos.x - p.pos.x) - angle);
    if (off > Math.PI) off = 2 * Math.PI - off;
    const high = kind === 'cambio-banda' || kind === 'centro';
    const measured = (kind === 'raso' || high) && power > P.tap;
    const ideal = measured ? (high ? M.loftPower.near + M.loftPower.span * power : P.near + P.span * power) : kind === 'cambio-banda' ? 38 : kind === 'centro' ? 28 : 15;
    const score = -Math.max(0, off - P.cone) * 2.4 - off * 0.3 - Math.abs(d - ideal) / 26 - laneRisk(s, p.side, p.pos, m.pos) * M.pass.blockedLanePenalty * 2
      - (isKeeper(m) ? 0.8 : 0) - (!s.restart && isOffside(s, m) ? M.offside.passPenalty : 0) - (measured && !high ? Math.abs(misjudged(power, d)) * 1.5 : 0);
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

export function creditGoal(s: MatchState, scoring: 'local' | 'visitante'): void {
  s.teams[scoring].goals++;
  const shooter = byId(s, s.shot?.side === scoring ? s.shot.shooterId : s.lastTouchId);
  const own = !shooter || shooter.side !== scoring;
  if (!own) shotEnded(s, 'gol');
  s.events.push({ minute: minuteOf(s), type: 'gol', side: scoring, playerId: own ? null : shooter.id, ...(!own && s.shot?.how ? { how: s.shot.how } : {}) });
  if (!own) {
    shooter.goals++;
    shooter.rating += 1.1;
    shooter.action = 'celebra';
    const lp = s.lastPasser;
    const helper = lp && lp.toId === shooter.id && s.clock - lp.clock < 8 ? byId(s, lp.fromId) : undefined;
    if (helper) { helper.assists++; helper.rating += 0.8; s.events.at(-1)!.assistId = helper.id; }
  }
  for (const p of s.players) {
    if (p.side === rival(scoring)) emote(p, isKeeper(p) ? 'abatido' : p.jersey % 3 ? 'lamento' : 'protesta', 3);
    if (p.side === rival(scoring)) p.rating -= isKeeper(p) ? 0.3 : p.slot.x < -0.4 ? 0.22 : 0.06;
    else p.rating += 0.08;
  }
}
