import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchInput, MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { chooseChasers, keeperMovement, offBallMovement, onBallDecision, type Movement } from './ai.ts';
import { askHelp, stepHelp } from './help.ts';
import { stepBall } from './ball.ts';
import { aiSubstitutions, removeSentOff } from './bench.ts';
import { autoSwitch, isControlled, duty, handOver } from './duel.ts';
import { celebration, dribbleMove, isCelebrating, shareDance } from './flair.ts';
import { byId, dirOf, dist, emote, goalOf, has, interceptPoint, isKeeper, laneRisk, rnd, topSpeed, rival } from './geometry.ts';
import { cornerMate, loft, loftKind, minuteOf, pass, passWindow, receiverFor, shoot, takeCorner } from './kicks.ts';
import { kickBall, kickIntent } from './intent.ts';
import { endHalf, halfIsOver } from './time.ts';
import { handleBallEvent } from './rules.ts';
import { keepLine, stepPenalty, waiting } from './penalty.ts';
import { arrangeSetPiece, leaveBox, resumeSetPiece } from './setpieces.ts';
import { placeForKickoff, substitute } from './setup.ts';
import { watchAdvantage } from './advantage.ts';
import { prepareStrike } from './aerial.ts';
import { assisted } from './aid.ts';
import { stepFlow } from './flow.ts';
import { stepPlot } from './plot.ts';
import { trackStep } from './track.ts';
import { stepClean } from './roles.ts';
import { diveHeight, diveTo, diving, startDive, stepDive } from './dive.ts';
import { resolveLooseBall, tryTackle, ownBox } from './touch.ts';

const M = BALANCE_CONFIG.match;
const DT = M.tickDt;
export const NO_INPUT: MatchInput = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };

/**
 * Avanza un tick (1/60 s). MUTA `s` por rendimiento: quien quiera conservar el estado previo lo clona.
 * Determinista: el resultado depende solo de `s` y `input`.
 */
export function stepMatch(s: MatchState, input: MatchInput = NO_INPUT, second: MatchInput = NO_INPUT): void {
  if (s.phase === 'final') return;
  s.tick++;
  applyTeamCommands(s, input);

  if (s.phase !== 'en-juego') {
    s.phaseTimer -= DT;
    if (s.phase === 'balon-parado' && !s.staged && halfIsOver(s)) { endHalf(s); return; }
    if (s.phase === 'balon-parado' && !s.staged && s.phaseTimer <= M.setPiece.hold + M.setPiece.fadeIn + M.setPiece.black / 2) { aiSubstitutions(s); arrangeSetPiece(s); }
    if ((s.phase === 'balon-parado' && !s.staged) || s.phase === 'gol') movePlayers(s, NO_INPUT);
    if (s.phase === 'gol') rollIntoNet(s);
    if (s.phaseTimer <= 0) leavePhase(s);
    watchAdvantage(s);
    return;
  }

  if (stepPenalty(s, input, second)) return;
  for (const p of s.players) if (p.settle) p.settle = Math.max(0, p.settle - DT);
  s.clock += DT;
  s.ownerImmune = Math.max(0, s.ownerImmune - DT);
  s.callForBall = Math.max(0, s.callForBall - DT);
  stepHelp(s);
  stepFlow(s);
  stepPlot(s);
  // Tu despedida no espera más si el balón no sale nunca.
  if (s.coach?.farewell !== undefined && s.ballOwnerId !== s.userId && s.tick % 30 === 0 && minuteOf(s) >= s.coach.farewell + 5) aiSubstitutions(s);
  if (s.pass) s.pass.age += DT;
  handOver(s);
  autoSwitch(s, input, second);
  userCommand(s, input, s.controlledPlayerId);
  if (s.secondPlayerId) userCommand(s, second, s.secondPlayerId);
  movePlayers(s, input, second);
  keepLine(s);

  const owner = byId(s, s.ballOwnerId);
  if (owner) {
    s.teams[owner.side].stats.possessionSeconds += DT;
    dribbleBall(s, owner);
    aiTackles(s, owner);
  } else {
    for (let i = 0; i < M.ballSubsteps && s.phase === 'en-juego'; i++) {
      const next = stepBall(s.ball, s.pitch, M.fixedDt);
      s.ball = next.ball;
      for (const event of next.events) handleBallEvent(s, event);
    }
    if (s.phase === 'en-juego') resolveLooseBall(s);
  }
  if (s.takerId && s.takerId !== s.ballOwnerId) s.takerId = null;
  if (s.takerId && s.ownerImmune <= 0) playDeadBall(s);
  if (s.tick % 6 === 0) updatePassTarget(s, input);
  trackStep(s);
  stepClean(s);
  watchAdvantage(s);
  removeSentOff(s);
  if (s.phase === 'en-juego' && halfIsOver(s)) endHalf(s);
  if (s.phase !== 'en-juego') watchAdvantage(s);
}

/** Ejecuta sin gráficos hasta el final o hasta que `until` diga basta. */
export function runMatch(s: MatchState, until: (s: MatchState) => boolean = () => false): void {
  for (let guard = 0; s.phase !== 'final' && !until(s) && guard < 200_000; guard++) stepMatch(s);
}

function leavePhase(s: MatchState): void {
  if (s.phase === 'gol' && halfIsOver(s)) endHalf(s);
  else if (s.phase === 'gol') {
    aiSubstitutions(s);
    placeForKickoff(s);
    s.phase = 'saque-centro';
    s.phaseTimer = 0.9;
  } else if (s.phase === 'descanso') {
    s.half = 2;
    s.added = null;
    s.clock = 0;
    s.kickoffSide = s.captain?.first ? rival(s.captain.first) : 'visitante';
    for (const p of s.players) p.energy = clamp(p.energy + 8, 0, 100);
    aiSubstitutions(s);
    placeForKickoff(s);
    s.phase = 'saque-centro';
    s.phaseTimer = 0.9;
  } else if (s.phase === 'saque-centro') {
    s.phase = 'en-juego';
    s.takerId = s.ballOwnerId;
    s.ownerImmune = s.ballOwnerId && isControlled(s, s.ballOwnerId) ? M.wall.seconds : 1.2;
  } else if (s.phase === 'balon-parado') resumeSetPiece(s);
}

/** Si quien saca no se decide, la juega: nadie puede salir conduciendo ni parar el partido. */
function playDeadBall(s: MatchState): void {
  const p = byId(s, s.ballOwnerId);
  if (!p) return;
  if (s.cornerAim) takeCorner(s, p, 'elevado', 0);
  else if (s.forcedKick === 'tiro') shoot(s, p, 0.6);
  else if (s.goalKick) loft(s, p, { x: dirOf(p.side), y: 0 }, 0.6);
  else pass(s, p, receiverFor(s, p, { x: 0, y: 0 }, 'raso'), 'raso');
}

function rollIntoNet(s: MatchState): void {
  const b = s.ball;
  const back = s.pitch.length / 2 + 1.7;
  b.vx *= 1 - M.netDamping; b.vy *= 1 - M.netDamping;
  b.x = clamp(b.x + b.vx * DT, -back, back);
  b.y = clamp(b.y + b.vy * DT, -s.pitch.goalWidth / 2, s.pitch.goalWidth / 2);
  b.vz -= M.gravity * DT;
  b.z = Math.max(0, b.z + b.vz * DT);
}

function movePlayers(s: MatchState, first: MatchInput, second = NO_INPUT): void {
  const chasers = chooseChasers(s);
  const c = M.player;
  const held = waiting(s).map((p) => ({ p, at: { ...p.pos } }));
  for (const p of [...s.players]) {
    p.actionLock = Math.max(0, p.actionLock - DT);
    p.touchLock = Math.max(0, p.touchLock - DT);
    if (p.mood && (p.mood.left -= DT) <= 0) p.mood = null;
    if (stepDive(s, p)) continue;
    const owns = s.ballOwnerId === p.id;
    if (p.hands && (!owns || !ownBox(s, p))) p.hands = false;
    const controlled = isControlled(s, p.id) && s.phase === 'en-juego';
    const input = p.id === s.secondPlayerId ? second : first;
    if (p.heading) prepareStrike(s, p, controlled ? input.move : p.heading.aim, controlled ? input.shotCharge ?? 0 : 0);
    let move: Movement;
    let shield = false;
    if (s.rueId === p.id && s.phase === 'balon-parado') move = { target: { ...p.pos }, sprint: false };
    else if (held.some((h) => h.p === p)) move = { target: { ...p.pos }, sprint: false };
    else if (s.shot?.dive && isKeeper(p) && p.side !== s.shot.side) move = keeperMovement(s, p);
    else if (controlled && (!isKeeper(p) || owns || s.still || Math.hypot(input.move.x, input.move.y) > 0.15)) {
      const hunt = pressing(s, p, input);
      const way = hunt ?? assisted(s, p, input.move);
      move = { target: { x: p.pos.x + way.x * 5, y: p.pos.y + way.y * 5 }, sprint: (input.sprint || hunt !== null || ((s.pass?.toId === p.id || p.heading != null) && dist(p.pos, s.ball) > 2)) && p.energy > 4 };
      if (hunt && dist(p.pos, s.ball) < M.tackle.range && p.actionLock <= 0 && p.touchLock <= 0 && s.ballOwnerId && rnd(s) < M.tackle.pressRate * DT) { tryTackle(s, p, false); p.touchLock = Math.max(p.touchLock, 0.6); }
      shield = input.shield && owns;
      if (!owns && !hunt && s.humans && s.pass?.side !== p.side && (s.switched?.[p.side]?.glide ?? 0) > 0) move = { target: duty(s, p), sprint: p.energy > 4 };
      if (owns && (s.cornerAim || s.takerId === p.id || s.forcedKick === 'tiro')) move = { target: { ...p.pos }, sprint: false };
      if (owns && s.cornerAim) { move = { target: { ...p.pos }, sprint: false }; moveAim(s, p, s.cornerAim, input.move); }
      if (owns && s.takerId === p.id && !s.cornerAim) { move = { target: { ...p.pos }, sprint: false }; if (s.forcedKick !== 'tiro' && Math.hypot(input.move.x, input.move.y) > 0.2) p.facing = turn(p.facing, Math.atan2(input.move.y, input.move.x), DT * 6); }
    } else if (s.still?.includes(p.id) || (s.forcedKick === 'centro' && !owns && !isKeeper(p))) move = { target: { ...p.pos }, sprint: false };
    else if (owns && s.phase === 'en-juego') { move = onBallDecision(s, p); if (s.takerId === p.id) move = { target: { ...p.pos }, sprint: false }; }
    else move = s.phase === 'gol' ? celebration(s, p) : offBallMovement(s, p, chasers);

    // Con el balón ya abrazado no se sigue deslizando.
    const caught = p.hands === true && p.action === 'estirada';
    const still = p.actionLock > 0 && (p.action !== 'estirada' || caught) && p.action !== 'regate' && p.action !== 'cabezazo' && !((p.action === 'volea' || p.action === 'chilena') && p.heading);
    const dx = move.target.x - p.pos.x;
    const dy = move.target.y - p.pos.y;
    const gap = Math.hypot(dx, dy);
    let speed = topSpeed(p) * (move.sprint ? 1 : c.jog) * (s.ballOwnerId === p.id ? c.withBall + p.skill.dribbling / 1400 : 1) * (shield ? c.shield : 1);
    if (!controlled) speed = Math.min(speed, gap * 3.2);
    const want = still || gap < 0.12 ? { x: 0, y: 0 } : { x: dx / gap * speed, y: dy / gap * speed };
    // Inercia: cambiar de rumbo cuesta tiempo, menos si regateas bien.
    const accel = c.acceleration * (0.75 + p.skill.dribbling / 300) * DT;
    const ax = want.x - p.vel.x;
    const ay = want.y - p.vel.y;
    const need = Math.hypot(ax, ay);
    const k = need > accel ? accel / need : 1;
    p.vel.x += ax * k; p.vel.y += ay * k;
    p.pos.x = clamp(p.pos.x + p.vel.x * DT, -s.pitch.length / 2 - 1, s.pitch.length / 2 + 1);
    p.pos.y = clamp(p.pos.y + p.vel.y * DT, -s.pitch.width / 2 - 1, s.pitch.width / 2 + 1);

    const v = Math.hypot(p.vel.x, p.vel.y);
    if (v > 0.6 && !still) p.facing = turn(p.facing, Math.atan2(p.vel.y, p.vel.x), DT * 14);
    else if (!owns && !grounded(p)) p.facing = turn(p.facing, Math.atan2(s.ball.y - p.pos.y, s.ball.x - p.pos.x), DT * 7);
    if (p.actionLock <= 0) p.action = shield ? 'protege' : s.ballOwnerId === p.id ? (move.sprint ? 'sprint' : 'conduce') : move.sprint && v > 4 ? 'sprint' : 'libre';
    if (s.phase === 'gol' && isCelebrating(s, p)) { p.action = 'celebra'; shareDance(s, p); }
    // La energía se gasta por minuto de partido, no por segundo real.
    const pace = 90 / s.halfSeconds;
    const drain = (c.energyPerSecond + (move.sprint && v > 4 ? c.energySprintPerSecond : 0)) * (1.5 - p.skill.stamina / 130) * pace * (has(s, p, 'pulmon') ? BALANCE_CONFIG.skills.fx.pulmon : 1);
    p.energy = clamp(p.energy - drain * DT, 0, 100);
  }
  separate(s);
  for (const h of held) { h.p.pos = h.at; h.p.vel = { x: 0, y: 0 }; }
  for (const p of s.players) {
    if (s.goalKick && p.id !== s.ballOwnerId) leaveBox(s, p);
    // El portero no se mete en su propia portería, ni solo ni con el balón.
    if (isKeeper(p)) { const d = dirOf(p.side); p.pos.x = d * Math.max(p.pos.x * d, -s.pitch.length / 2 + M.goalkeeper.line); }
  }
}

/** La mira del córner: se mueve con la palanca por la zona de ataque y quien saca la mira. */
function moveAim(s: MatchState, p: MatchPlayer, at: Vec2, stick: Vec2): void {
  const C = M.corner;
  const d = dirOf(p.side);
  const L = s.pitch.length / 2;
  const deep = clamp(L - (at.x + stick.x * C.speed * DT) * d, 1.5, C.reach);
  at.x = d * (L - deep);
  at.y = clamp(at.y + stick.y * C.speed * DT, -s.pitch.width / 2 + 2, s.pitch.width / 2 - 2);
  p.facing = turn(p.facing, Math.atan2(at.y - p.pos.y, at.x - p.pos.x), DT * 6);
}

/** Presionar: a por quien la lleva, un paso por delante. La palanca solo matiza por qué lado. */
function pressing(s: MatchState, p: MatchPlayer, input: MatchInput): Vec2 | null {
  const owner = byId(s, s.ballOwnerId);
  if (!input.press || isKeeper(p) || owner?.side === p.side || s.pass?.side === p.side || s.still?.includes(p.id)) return null;
  const at = owner ? { x: s.ball.x + owner.vel.x * 0.25, y: s.ball.y + owner.vel.y * 0.25 } : interceptPoint(s, p);
  const gap = dist(at, p.pos);
  if (gap < 0.3) return { x: 0, y: 0 };
  const x = (at.x - p.pos.x) / gap + input.move.x * 0.45;
  const y = (at.y - p.pos.y) / gap + input.move.y * 0.45;
  const size = Math.hypot(x, y) || 1;
  return { x: x / size, y: y / size };
}

const grounded = (p: MatchPlayer): boolean => diving(p) || (p.action === 'barrida' || p.action === 'suelo') && p.actionLock > 0;

/** Los cuerpos no se atraviesan. */
function separate(s: MatchState): void {
  for (let i = 0; i < s.players.length; i++) {
    for (let j = i + 1; j < s.players.length; j++) {
      const a = s.players[i]!;
      const b = s.players[j]!;
      const dx = b.pos.x - a.pos.x;
      const dy = b.pos.y - a.pos.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.75 || d === 0) continue;
      const push = (0.75 - d) / 2 / d;
      a.pos.x -= dx * push; a.pos.y -= dy * push;
      b.pos.x += dx * push; b.pos.y += dy * push;
    }
  }
}

function turn(from: number, to: number, max: number): number {
  let diff = (to - from) % (2 * Math.PI);
  if (diff > Math.PI) diff -= 2 * Math.PI;
  if (diff < -Math.PI) diff += 2 * Math.PI;
  return from + clamp(diff, -max, max);
}

function dribbleBall(s: MatchState, owner: MatchPlayer): void {
  const b = s.ball;
  if (owner.hands) {
    // En las manos: contra el pecho, por el lado al que mira. Llega suave desde donde la atrapó.
    const k = clamp(DT * 16, 0, 1);
    const dive = diving(owner) ? owner.dive! : null;
    // Tirado, va donde las manos: por delante en el aire y contra el pecho al caer.
    const out = !dive ? 0.02 : dive.side * (dive.t < dive.air ? M.goalkeeper.dive.arms * 1.5 : owner.actionLock > M.goalkeeper.dive.up ? 0.7 : 0.1);
    b.x += (owner.pos.x + (Math.cos(owner.facing) < 0 ? -0.35 : 0.35) - b.x) * k;
    b.y += (owner.pos.y + out - b.y) * k;
    b.z += ((dive ? diveHeight(dive) + (owner.actionLock > M.goalkeeper.dive.up ? 0.35 : 0.8) : 1.15) - b.z) * k;
    b.x = clamp(b.x, -s.pitch.length / 2 + 0.3, s.pitch.length / 2 - 0.3);
    Object.assign(b, { vx: owner.vel.x, vy: owner.vel.y, vz: 0, curl: 0 });
    return;
  }
  const v = Math.hypot(owner.vel.x, owner.vel.y);
  // Al esprintar el toque es más largo y el balón queda más expuesto.
  const reach = 0.45 + v * 0.055 + (owner.action === 'sprint' ? 0.35 : 0);
  const a = owner.action === 'protege' ? owner.facing + 0.6 : owner.facing;
  const k = clamp(DT * 18, 0, 1);
  b.x += (owner.pos.x + Math.cos(a) * reach - b.x) * k;
  b.y += (owner.pos.y + Math.sin(a) * reach - b.y) * k;
  b.x = clamp(b.x, -s.pitch.length / 2 + 0.05, s.pitch.length / 2 - 0.05);
  b.y = clamp(b.y, -s.pitch.width / 2 + 0.05, s.pitch.width / 2 - 0.05);
  Object.assign(b, { z: 0, vx: owner.vel.x, vy: owner.vel.y, vz: 0, curl: 0 });
  if (s.pitch.boundary === 'lineas' && s.ownerImmune <= 0
    && (Math.abs(owner.pos.x) > s.pitch.length / 2 + 0.3 || Math.abs(owner.pos.y) > s.pitch.width / 2 + 0.3)) {
    const line = Math.abs(owner.pos.x) > s.pitch.length / 2 ? 'fondo' : 'banda';
    handleBallEvent(s, { type: 'fuera', line, at: { x: owner.pos.x, y: owner.pos.y } });
  }
}

function aiTackles(s: MatchState, owner: MatchPlayer): void {
  if (s.ownerImmune > 0) return;
  for (const p of s.players) {
    if (p.side === owner.side || isControlled(s, p.id) || p.actionLock > 0 || p.touchLock > 0 || isKeeper(p)) continue;
    if (dist(p.pos, owner.pos) < M.tackle.range && rnd(s) < M.tackle.aiRate * (Math.hypot(owner.vel.x, owner.vel.y) < M.tackle.still.speed ? M.tackle.still.rate : 1) * (s.bite?.side === p.side ? s.bite.rate : 1) * DT) {
      tryTackle(s, p, false);
      p.touchLock = Math.max(p.touchLock, M.tackle.retry);
      if (s.ballOwnerId !== owner.id) return;
    }
  }
}

/** Con el balón recién recibido, lo que pidas espera a que esté controlado y sale entonces. */
function settled(s: MatchState, p: MatchPlayer, input: MatchInput): Pick<MatchInput, 'command' | 'move'> {
  const c = input.command;
  if (s.ballOwnerId !== p.id || s.takerId === p.id) { p.order = null; return input; }
  const plays = c?.type === 'pase' || c?.type === 'tiro' || c?.type === 'elevado' || c?.type === 'regate';
  if ((p.settle ?? 0) > 0 || (!p.hands && dist(p.pos, s.ball) > M.receive.foot)) {
    if (!plays) return input;
    p.order = { command: c, move: { ...input.move } };
    return { command: null, move: input.move };
  }
  const waited = p.order;
  if (!waited || c) { if (plays) p.order = null; return input; }
  p.order = null;
  return { command: waited.command, move: Math.hypot(input.move.x, input.move.y) > 0.2 ? input.move : waited.move };
}

/** Tu estirada: el lado lo pones tú; si es el bueno, el salto se mide para llegar. Sin palanca, la esperas agachado. */
function userDive(s: MatchState, p: MatchPlayer, stick: number): void {
  const b = s.ball;
  const t = clamp((p.pos.x - b.x) / (b.vx || 1), 0, 1);
  const y = b.y + b.vy * t;
  const z = Math.max(0, b.z + b.vz * t - M.gravity * t * t / 2);
  if (Math.abs(stick) <= 0.3) Object.assign(p, { save: 'bloca', action: 'estirada', actionLock: 0.55 });
  else if (Math.sign(y - p.pos.y) === Math.sign(stick) && t > 0.05) diveTo(p, y, z, Math.min(t, M.goalkeeper.dive.air * 1.2));
  else startDive(p, Math.sign(stick), M.goalkeeper.dive.speed[1]!, z > M.goalkeeper.dive.high);
}

function userCommand(s: MatchState, input: MatchInput, id: string | null): void {
  const p = byId(s, id);
  if (!p) return;
  const { command: c, move } = settled(s, p, input);
  // A balón parado, un toque corto no saca: ahí se mide.
  if (!c || (c.type === 'tiro' && c.tap && (s.forcedKick || s.restart || s.cornerAim || s.takerId === p.id))) return;
  // En el suelo no se hace nada: primero, levantarse.
  if ((grounded(p) || waiting(s).includes(p)) && c.type !== 'mentalidad' && c.type !== 'sustitucion' && c.type !== 'cambiar') return;
  const owns = s.ballOwnerId === p.id;
  if (owns && s.cornerAim) {
    if (c.type === 'elevado' || c.type === 'pase' || c.type === 'tiro') takeCorner(s, p, c.type, c.power ?? 0);
    return;
  }
  if (c.type === 'cabezazo') {
    if (!s.ballOwnerId && !isKeeper(p)) p.heading = { left: M.heading.seconds, power: c.power, aim: { x: 0, y: 0 } };
    return;
  }
  if (isKeeper(p) && !owns && s.shot && s.shot.side !== p.side && c.type !== 'mentalidad' && c.type !== 'sustitucion') {
    // De portero, cualquier botón de acción es lanzarse.
    if (p.actionLock <= 0) userDive(s, p, input.move.y);
  } else if ((c.type === 'pase' || c.type === 'tiro' || c.type === 'elevado') && owns) kickBall(s, p, move, c);
  else if (c.type === 'regate' && owns && s.takerId !== p.id) dribbleMove(s, p, move, c.long);
  else if (c.type === 'cambiar' && !owns && !s.humans && !isKeeper(p)) askHelp(s, p);
  else if (c.type === 'pedir-balon' && !owns) {
    s.callForBall = 1.6;
    if (!p.heading) emote(p, 'pide', 0.8);
    // Quien la lleva te oye y decide ya.
    const owner = byId(s, s.ballOwnerId);
    if (owner && owner.side === p.side) owner.think = Math.min(owner.think, 0.12);
    // Presionando de lejos, primero se corre: la pierna sale al llegar.
  } else if (c.type === 'entrada' && input.press && dist(p.pos, s.ball) > M.tackle.range + 1.2) return;
  else if ((c.type === 'entrada' || c.type === 'barrida') && !owns && p.actionLock <= 0) tryTackle(s, p, c.type === 'barrida');
}

function applyTeamCommands(s: MatchState, input: MatchInput): void {
  const c = input.command;
  const side = s.players.find((p) => p.id === s.userId)?.side ?? s.teams.local.bench.some((p) => p.id === s.userId) ? 'local' : 'visitante';
  const mine = byId(s, s.controlledPlayerId)?.side ?? byId(s, s.userId)?.side ?? side;
  if (c?.type === 'mentalidad') s.teams[mine].mentality = c.value;
  else if (c?.type === 'sustitucion') substitute(s, mine, c.outId, c.inId, minuteOf(s));
}

function updatePassTarget(s: MatchState, input: MatchInput): void {
  const p = byId(s, s.controlledPlayerId);
  if (p && s.ballOwnerId === p.id && s.cornerAim) {
    const mate = cornerMate(s, p, s.cornerAim);
    s.passTarget = mate && { playerId: mate.id, risk: 0, sweet: [0, 1] };
    return;
  }
  const want = p ? kickIntent(s, p, input.move, input.loftCharge ? 'elevado' : 'pase') : null;
  const lofted = p && input.loftCharge ? loftKind(s, p, input.move) : null;
  // Si ese botón va a tirar, no se señala a nadie.
  const high = want === 'tira' && !input.throughCharge ? 'vaselina' : want === 'pasa' && lofted === 'vaselina' ? 'centro' : lofted;
  const to = p && s.ballOwnerId === p.id && high !== 'vaselina' ? receiverFor(s, p, input.move, high ?? (input.throughCharge ? 'filtrado' : 'raso'), high ? input.loftCharge : input.throughCharge || input.passCharge) : null;
  s.passTarget = p && to ? { playerId: to.id, risk: laneRisk(s, p.side, p.pos, to.pos), sweet: passWindow(dist(p.pos, to.pos), high !== null) } : null;
}
