import { extraPress, wantsAhead } from './help.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import { BONDS } from '../../config/bonds.ts';
import type { MatchPlayer, MatchState, Side, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { bySkill, dirOf, dist, expectedGoals, goalOf, has, interceptPoint, isKeeper, isMate, isOffside, laneRisk, offsideLine, nearestRival, planOf, rival, rnd } from './geometry.ts';
import { dribbleMove } from './flair.ts';
import { isControlled } from './duel.ts';
import { wallMate } from './flow.ts';
import { firm, meeting } from './lead.ts';
import { shadowOf } from './plot.ts';
import { diveTo } from './dive.ts';
import { pass, shoot } from './kicks.ts';

const M = BALANCE_CONFIG.match;
const G = M.goalkeeper;

export interface Movement { target: Vec2; sprint: boolean }

/** Quién va al balón: como mucho `pressers` por equipo, y con balón suelto también el receptor. */
export function chooseChasers(s: MatchState): Set<string> {
  // Tu jugador lo mueves tú: el equipo no cuenta con él para ir al balón, así nunca se queda nadie esperando.
  const chasers = new Set<string>();
  const owner = s.players.find((p) => p.id === s.ballOwnerId);
  for (const side of ['local', 'visitante'] as const) {
    if (owner?.side === side) continue;
    const field = s.players.filter((p) => p.side === side && !isKeeper(p) && !p.sentOff && !isControlled(s, p.id));
    if (owner) {
      const extra = extraPress(s, side);
      const count = planOf(s, side).pressers + extra;
      // El primero siempre aprieta; los demás solo si el balón está cerca de su zona.
      field.map((p) => ({ p, d: dist(p.pos, s.ball) })).sort((a, b) => a.d - b.d).slice(0, count)
        .forEach(({ p, d }, i) => { if (i === 0 || d < (extra ? 28 : 9)) chasers.add(p.id); });
    } else {
      if (s.pass?.side === side && s.pass.toId) { chasers.add(s.pass.toId); continue; }
      // El rival tarda en leer el pase; así un buen pase rápido sirve de algo.
      if (s.pass && s.pass.side !== side && s.pass.age < M.pass.readSeconds) continue;
      const first = field.map((p) => ({ p, t: interceptPoint(s, p).t + dist(p.pos, s.ball) * 0.001 })).sort((a, b) => a.t - b.t)[0];
      if (first && chasers.size < 4) chasers.add(first.p.id);
    }
  }
  return chasers;
}

/** Última línea defensiva (sin portero) en el sentido de ataque de `side`. */
function defensiveLine(s: MatchState, side: Side): number {
  const d = dirOf(side);
  let deepest = 0;
  for (const o of s.players) if (o.side !== side && !isKeeper(o)) deepest = Math.max(deepest, o.pos.x * d);
  return deepest;
}

/** Sitio que pide la formación con el balón donde está, en coordenadas del campo. */
export function homePosition(s: MatchState, p: MatchPlayer, attacking: boolean): Vec2 {
  const { length: L, width: W } = s.pitch;
  const d = dirOf(p.side);
  const m = planOf(s, p.side);
  return {
    x: (p.slot.x * L * 0.3 + s.ball.x * d * 0.55 + (m.lineHeight - 0.48) * L * 0.22 + (attacking ? L * 0.13 : -L * 0.03)) * d,
    y: (p.slot.y * W * (attacking ? 0.43 : 0.33) + s.ball.y * d * (attacking ? 0.16 : 0.3)) * d,
  };
}
export const attackingSide = (s: MatchState): Side | undefined => s.players.find((o) => o.id === s.ballOwnerId)?.side ?? s.pass?.side ?? byTouch(s);

/** Si te has ido de tu zona al defender, el compañero de campo más cercano a ese hueco se corre hacia él. */
function coverFor(s: MatchState, p: MatchPlayer): Vec2 | null {
  if (s.humans) return null;
  const user = s.players.find((o) => o.id === s.controlledPlayerId);
  if (!user || user.side !== p.side || isKeeper(user) || user.id === p.id) return null;
  const hole = homePosition(s, user, false);
  if (dist(user.pos, hole) < M.user.coverFrom) return null;
  const helper = s.players.filter((o) => o.side === p.side && !isKeeper(o) && o.id !== user.id)
    .map((o) => ({ o, d: dist(homePosition(s, o, false), hole) })).sort((a, b) => a.d - b.d)[0];
  return helper?.o.id === p.id ? hole : null;
}

export function offBallMovement(s: MatchState, p: MatchPlayer, chasers: Set<string>): Movement {
  if (isKeeper(p)) return keeperMovement(s, p);
  const owner = s.players.find((o) => o.id === s.ballOwnerId);
  const { length: L, width: W } = s.pitch;
  const d = dirOf(p.side);
  const attacking = (owner?.side ?? s.pass?.side ?? byTouch(s)) === p.side;

  if (chasers.has(p.id) && s.phase === 'en-juego') {
    p.intent = 'presion';
    if (!owner) return { target: interceptPoint(s, p), sprint: true };
    // Presiona por el lado de su portería, no por detrás.
    const own = goalOf(s, rival(p.side));
    const gap = dist(p.pos, owner.pos);
    const lead = clamp(gap / 9, 0, 0.7);
    const a = Math.atan2(own.y - owner.pos.y, own.x - owner.pos.x);
    return {
      target: { x: owner.pos.x + owner.vel.x * lead + Math.cos(a) * 0.7, y: owner.pos.y + owner.vel.y * lead + Math.sin(a) * 0.7 },
      sprint: gap > 2.5,
    };
  }

  const shadow = shadowOf(s, p, attacking);
  if (shadow) { p.intent = 'marca'; return { target: shadow, sprint: dist(p.pos, shadow) > 2 }; }

  const m = planOf(s, p.side);
  const bx = s.ball.x * d;
  const by = s.ball.y * d;
  const home = homePosition(s, p, attacking);
  let tx = home.x * d;
  let ty = home.y * d;
  let sprint = false;
  p.intent = 'zona';

  if (attacking) {
    const line = defensiveLine(s, p.side);
    const forward = p.slot.x > 0.3;
    // Ola lenta y distinta para cada jugador: alterna apoyo al pie y ruptura al espacio.
    const wave = Math.sin(s.tick / 95 + p.slot.y * 5 + p.jersey);
    if (forward) {
      p.intent = wave > 0.1 ? 'ruptura' : 'apoyo';
      tx = p.intent === 'ruptura' ? Math.max(tx, line - 0.5) : Math.min(tx, line - 6);
      sprint = p.intent === 'ruptura' && bx > -L * 0.1;
      if (Math.abs(p.slot.y) > 0.5 && bx > L * 0.22) ty *= 0.62; // el extremo ataca el segundo palo
    } else if (Math.abs(p.slot.y) > 0.7 && by * p.slot.y > 0 && bx > -5 && m.risk > 0.25) {
      p.intent = 'apoyo';
      tx = Math.max(tx, bx - 6 + m.risk * 8); // sube el lateral de ese lado
    } else if (owner && dist(p.pos, owner.pos) < (owner.id === s.controlledPlayerId ? 22 : 16)) {
      p.intent = 'apoyo';
      const crowd = nearestRival(s, p.side, p.pos);
      if (crowd < 3) ty += wave * 6;
    }
    // Un cuerpo cercano no debe tapar al que conduce.
    tx = Math.min(tx, L / 2 - 4);
    // Aguanta en la línea; solo rompe cuando el pase ya ha salido.
    if (s.offside && s.pitch.boundary === 'lineas' && !s.restart) tx = Math.min(tx, offsideLine(s, p.side) - 0.2);
  } else {
    const hole = coverFor(s, p);
    if (hole) { tx += (hole.x * d - tx) * M.user.coverShare; ty += (hole.y * d - ty) * M.user.coverShare; }
    // Marca: se acerca al atacante más peligroso de su zona sin abandonarla.
    let mark: MatchPlayer | null = null;
    let best = 13;
    for (const o of s.players) {
      if (o.side === p.side || isKeeper(o) || o.id === s.ballOwnerId) continue;
      const gap = Math.hypot(o.pos.x * d - tx, o.pos.y * d - ty);
      if (gap < best) { best = gap; mark = o; }
    }
    if (mark) {
      p.intent = 'marca';
      const K = M.marking;
      const back = p.slot.x < -0.4;
      const k = back ? K.back + (bx < -L / 2 + K.nearFrom ? K.near : 0) : K.other;
      tx += (mark.pos.x * d - K.gap - tx) * k;
      ty += (mark.pos.y * d * 0.94 - ty) * k;
    }
    if (p.slot.x < -0.4 && tx > bx && bx > -L / 2 + 14) { p.intent = 'cobertura'; tx = bx - 3; }
    sprint = p.pos.x * d > tx + 9;
  }
  tx = clamp(tx, -L / 2 + 5, L / 2 - 3);
  ty = clamp(ty, -W / 2 + 1.5, W / 2 - 1.5);
  return { target: { x: tx * d, y: ty * d }, sprint };
}

const byTouch = (s: MatchState): Side | undefined => s.players.find((p) => p.id === s.lastTouchId)?.side;

export function keeperMovement(s: MatchState, p: MatchPlayer): Movement {
  const d = dirOf(p.side);
  const gx = -d * s.pitch.length / 2;
  const half = s.pitch.goalWidth / 2;
  const b = s.ball;
  p.intent = 'portero';
  const owner = s.players.find((o) => o.id === s.ballOwnerId);
  const far = Math.abs(b.x - gx);

  // Falta o penalti a puerta: espera en la línea.
  if (s.forcedKick === 'tiro' && owner && owner.side !== p.side) return { target: { x: gx + d * 0.7, y: clamp(-b.y * 0.06, -1, 1) }, sprint: false };
  const dive = s.shot?.side !== p.side ? s.shot?.dive : undefined;
  if (dive) {
    // Penalti: se lanza a donde eligió, sin mirar el balón. Una vez.
    if (p.action !== 'estirada') {
      if (dive.y) diveTo(p, dive.y, dive.high ? 2 : 0, 0.34);
      else Object.assign(p, { save: dive.high ? 'punos' : 'bloca', action: 'estirada', actionLock: 1 });
    }
    return { target: p.pos, sprint: false };
  }
  if (s.shot && s.shot.side !== p.side && b.vx * d < -1) {
    // Tiro: tras el tiempo de reacción se lanza a donde cruzará el balón.
    s.shot.reaction += M.tickDt;
    if (s.shot.reaction < bySkill(M.goalkeeper.reactionSeconds, p.skill.goalkeeping) * (has(s, p, 'reflejos') ? BALANCE_CONFIG.skills.fx.reflejos[0]! : 1)) return { target: p.pos, sprint: false };
    const t = Math.abs((p.pos.x - b.x) / (b.vx || 1));
    const y = clamp(b.y + b.vy * t, -half - 1, half + 1);
    if (Math.abs(y - p.pos.y) > G.dive.from && t < G.dive.air && b.z + b.vz * t < s.pitch.goalHeight + 1) diveTo(p, y, b.z + b.vz * t - M.gravity * t * t / 2, t);
    else if (Math.abs(y - p.pos.y) > 0.9 && t < 0.3) { if (p.action !== 'estirada') p.save = 'pie'; p.action = 'estirada'; p.actionLock = Math.max(p.actionLock, 0.15); }
    return { target: { x: p.pos.x, y }, sprint: true };
  }
  const looseNear = !owner && far < 17 && Math.abs(b.y) < 20;
  if (looseNear) {
    const mine = interceptPoint(s, p).t;
    const theirs = Math.min(...s.players.filter((o) => o.side !== p.side).map((o) => interceptPoint(s, o).t), 9);
    if (mine < theirs) return { target: interceptPoint(s, p), sprint: true };
  }
  const oneOnOne = owner && owner.side !== p.side && far < 20
    && !s.players.some((o) => o.side === p.side && !isKeeper(o) && (o.pos.x - b.x) * d < 0 && Math.abs(o.pos.y - b.y * 0.7) < 6);
  const out = oneOnOne ? clamp(far * 0.5, 2, 8) : clamp(far * 0.09, 0.8, 6);
  const a = Math.atan2(b.y, b.x - gx);
  const y = clamp(Math.sin(a) * out + Math.sign(b.y) * (far < 18 ? 0.35 : 0), -half + 0.4, half - 0.4); // cubre el primer palo
  return { target: { x: gx + d * Math.max(0.6, Math.abs(Math.cos(a)) * out), y }, sprint: Boolean(oneOnOne) || Math.abs(y - p.pos.y) > 1.5 };
}

/** Decisión con balón. Devuelve hacia dónde conducir si no se desprende de él. */
export function onBallDecision(s: MatchState, p: MatchPlayer): Movement {
  const d = dirOf(p.side);
  const goal = goalOf(s, p.side);
  const { length: L, width: W } = s.pitch;
  const pressure = nearestRival(s, p.side, p.pos);
  const drive = driveTarget(s, p);
  // Hasta que no está en el pie no sale: ni a la primera ni aunque se la pidan.
  if ((p.settle ?? 0) > 0 && s.takerId !== p.id) return drive;
  const runner = wallMate(s, p);
  const back = runner && meeting(s, p, runner);
  if (back) { pass(s, p, runner, 'filtrado', back.at, 0, back.arrive); return drive; }
  p.think -= M.tickDt;
  if (p.think > 0 && (s.forcedKick === null || s.takerId === p.id)) return drive;
  p.think = 0.25 + rnd(s) * 0.3;

  const toGoal = dist(p.pos, goal);
  if (s.forcedKick === 'tiro') { shoot(s, p, 0.55 + rnd(s) * 0.3); return drive; }
  if (s.forcedKick === 'centro') { pass(s, p, null, 'centro', { x: goal.x - d * (6 + rnd(s) * 5), y: (rnd(s) - 0.5) * 10 }); return drive; }

  const m = planOf(s, p.side);
  const xg = expectedGoals(s, p.side, p.pos);
  const blocked = laneRisk(s, p.side, p.pos, goal);
  const mate = isMate(s, p);
  const shotScore = isKeeper(p) || toGoal > 30 ? -1 : xg * 3.4 * (1 - blocked * 0.45) + (toGoal < 13 ? 0.35 : toGoal < 25 && pressure > 1.5 ? 0.2 : 0) + p.skill.finishing / 400 + (mate && toGoal < 25 ? M.mates.shoot : 0);
  // Cuanto mejor la tiene él, menos te busca a ti.
  const looks = mate ? clamp(1 - xg * M.mates.selfish, 0, 1) : 1;

  // Centro desde la banda.
  const wide = Math.abs(p.pos.y) > W * 0.27 && p.pos.x * d > L * 0.29;
  if (wide && rnd(s) < 0.4) {
    const inBox = s.players.filter((o) => o.side === p.side && o.pos.x * d > L * 0.33 && Math.abs(o.pos.y) < 13 && o.id !== p.id);
    if (inBox.length > 0) { pass(s, p, inBox[Math.floor(rnd(s) * inBox.length)]!, 'centro'); return drive; }
  }

  // Devolverla siempre a quien te la dio es jugar contra una pared.
  const giver = s.lastPasser?.toId === p.id && s.callForBall <= 0 ? s.lastPasser.fromId : null;
  let bestMate: MatchPlayer | null = null;
  let bestPass = -Infinity;
  let through = false;
  for (const o of s.players) {
    if (o.side !== p.side || o.id === p.id || o.sentOff) continue;
    const gap = dist(p.pos, o.pos);
    if (gap < 4 || gap > 38) continue;
    if (isKeeper(o) && (pressure > 3 || p.pos.x * d > -L * 0.2)) continue;
    const progress = (o.pos.x - p.pos.x) * d;
    const run = o.intent === 'ruptura' && o.vel.x * d > 2;
    const aim = { x: o.pos.x + (run ? d * 5 : 0), y: o.pos.y };
    const lane = laneRisk(s, p.side, p.pos, aim);
    const open = clamp(nearestRival(s, p.side, aim) / 8, 0, 1);
    const near = expectedGoals(s, p.side, o.pos);
    // Libre de verdad: sin nadie encima ni en medio. Si te la van a cortar, mejor otro.
    const loose = open > 0.45 && lane < 0.35;
    const stolen = o.id === s.userId && !loose && firm(s, p, o) === null;
    const score = progress / 24 * (0.55 + m.risk) + open * 0.95 - lane * (1.9 - m.risk * 0.5) + near * 1.6
      - gap / 130 + (run ? 0.18 + m.through + (mate ? M.mates.through : 0) : 0) + (gap > 24 ? m.long - (gap > 27 ? clamp(1 - open * 1.6, 0, 1) * M.receive.ai.longShot : 0) : 0) + (Math.abs(o.pos.y) > W * 0.27 ? m.wide : 0) + (o.id === s.userId ? looks * ((p.id === s.friendId ? BALANCE_CONFIG.memory.friend.passBonus : 0) + (p.id === s.partner?.id ? BONDS.partner.pass[s.partner.level - 1] ?? 0 : 0) + (M.user.base + s.userTrust / 100 * M.user.trust) * (loose ? 1 : M.user.covered) + (loose ? M.user.free : 0) + (s.callForBall > 0 ? M.user.call * (1 - lane * 0.7) : 0)) : 0) + rnd(s) * 0.22 - (!s.restart && isOffside(s, o) ? M.offside.passPenalty : 0) - (stolen ? M.user.cut : 0) - (o.id === giver ? M.receive.ai.giveBack : 0);
    if (score > bestPass) { bestPass = score; bestMate = o; through = run && lane < 0.5; }
  }
  const space = clamp((nearestAhead(s, p, d) - 2) / 9, 0, 1);
  const dribble = 0.4 + space * 0.9 + (p.skill.dribbling - 70) / 220 - clamp(1 - pressure / 3, 0, 1) * 0.45 - (isKeeper(p) ? 1 : 0) + m.carry + (mate ? M.mates.carry * space : 0);

  // Las figuras encaran cuando las aprietan.
  if ((has(s, p, 'ruleta') || has(s, p, 'elastica')) && !isControlled(s, p.id) && pressure < 2.2 && p.pos.x * d > -5 && rnd(s) < 0.4 + (mate ? M.mates.dribble : 0)) { dribbleMove(s, p, { x: drive.target.x - p.pos.x, y: drive.target.y - p.pos.y }, false); if (s.ballOwnerId !== p.id) return drive; }

  if (shotScore > 0.42 + rnd(s) * 0.35 && shotScore > bestPass * 0.8) {
    shoot(s, p, clamp(0.35 + toGoal / 40 + rnd(s) * 0.2, 0.3, 1), undefined, (rnd(s) - 0.5) * 0.7);
  } else if (bestMate && bestPass > dribble) {
    const far = dist(p.pos, bestMate.pos) > 27;
    // Al hueco solo si se llega; si no, al pie.
    const gap = through || wantsAhead(s, bestMate) ? meeting(s, p, bestMate) : null;
    if (gap) pass(s, p, bestMate, 'filtrado', gap.at, 0, gap.arrive); else pass(s, p, bestMate, far ? 'cambio-banda' : 'raso', undefined, 0, far || bestMate.id !== s.userId ? undefined : firm(s, p, bestMate) ?? undefined);
  } else if (isKeeper(p) || (pressure < 1.6 && p.pos.x * d < -L * 0.33)) {
    pass(s, p, null, 'cambio-banda', { x: p.pos.x + d * 45, y: p.pos.y * 0.5 + (rnd(s) - 0.5) * 30 }); // despeje
  }
  return drive;
}

function nearestAhead(s: MatchState, p: MatchPlayer, d: number): number {
  let best = 20;
  for (const o of s.players) {
    if (o.side === p.side || (o.pos.x - p.pos.x) * d < -1) continue;
    best = Math.min(best, dist(o.pos, p.pos));
  }
  return best;
}

/** Conduce hacia portería esquivando: prueba siete direcciones y toma la más libre. */
function driveTarget(s: MatchState, p: MatchPlayer): Movement {
  const goal = goalOf(s, p.side);
  const base = Math.atan2(goal.y - p.pos.y * 0.9, goal.x - p.pos.x);
  let best = base;
  let bestScore = -Infinity;
  for (let i = -3; i <= 3; i++) {
    const a = base + i * 0.42;
    const at = { x: p.pos.x + Math.cos(a) * 5, y: p.pos.y + Math.sin(a) * 5 };
    const wall = Math.abs(at.y) > s.pitch.width / 2 - 1 || Math.abs(at.x) > s.pitch.length / 2 - 1 ? 6 : 0;
    const score = Math.min(8, nearestRival(s, p.side, at)) - Math.abs(i) * 0.75 - wall;
    if (score > bestScore) { bestScore = score; best = a; }
  }
  const ahead = nearestRival(s, p.side, { x: p.pos.x + Math.cos(best) * 4, y: p.pos.y + Math.sin(best) * 4 });
  return { target: { x: p.pos.x + Math.cos(best) * 6, y: p.pos.y + Math.sin(best) * 6 }, sprint: ahead > 6 && !isKeeper(p) };
}
