import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchInput, MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { byId, dirOf, isKeeper, rival, rnd } from './geometry.ts';
import { shoot } from './kicks.ts';

const P = BALANCE_CONFIG.match.penalty;
const DT = BALANCE_CONFIG.match.tickDt;

/** Quién lo lleva: la primera persona, la segunda o la máquina. */
function hands(s: MatchState, p: MatchPlayer): 0 | 1 | null {
  if (s.controlledPlayerId === p.id || s.humans?.[0] === p.side) return 0;
  return s.secondPlayerId === p.id || s.humans?.[1] === p.side ? 1 : null;
}

/** Tirador y portero, cada uno en su sitio: a partir de aquí solo apuntan. */
export function beginPenalty(s: MatchState, taker: MatchPlayer): void {
  const keeper = s.players.find((p) => p.side === rival(taker.side) && isKeeper(p) && !p.sentOff);
  s.penalty = null;
  if (!keeper) return;
  // La máquina ya lo tiene pensado; una persona parte del centro.
  const guess = () => { const r = rnd(s); return r < P.middle ? 0 : (r < P.middle + (1 - P.middle) / 2 ? -1 : 1) * (0.6 + rnd(s) * 0.4); };
  const [kicks, dives] = [hands(s, taker), hands(s, keeper)];
  s.penalty = {
    stage: 'apunta', timer: 0, wait: P.wait[0]! + rnd(s) * (P.wait[1]! - P.wait[0]!), takerId: taker.id, keeperId: keeper.id, spot: { x: s.ball.x, y: s.ball.y },
    aim: kicks === null ? guess() : 0, dive: dives === null ? Math.sign(guess()) : 0, power: kicks === null ? 0.45 + rnd(s) * 0.45 : 0.6, style: 'fuerte',
  };
  if (dives === 0) s.controlledPlayerId = keeper.id;
  else if (dives === 1) s.secondPlayerId = keeper.id;
  // El lamento o la fiesta del tiro anterior no llegan a este.
  for (const p of s.players) { p.mood = null; delete p.save; }
  onLine(s, keeper);
  keeper.pos.y = 0;
  taker.pos = { x: s.ball.x - dirOf(taker.side) * P.back, y: s.ball.y };
  taker.facing = dirOf(taker.side) === 1 ? 0 : Math.PI;
}

/** El portero espera y se lanza sobre su línea: con la palanca elige lado, pero no sale. */
export function keepLine(s: MatchState): void {
  const keeper = s.penalty && byId(s, s.penalty.keeperId);
  if (keeper) onLine(s, keeper);
}
export function onLine(s: MatchState, keeper: MatchPlayer): void {
  keeper.pos.x = -dirOf(keeper.side) * (s.pitch.length / 2 - P.line);
  keeper.vel.x = 0;
}

/** Dónde apunta la palanca a lo ancho de la portería, −1 a 1. Suelta, se queda lo último; hacia los lados, al centro. */
const aimed = (now: number, stick: Vec2): number =>
  Math.hypot(stick.x, stick.y) < 0.3 ? now : Math.abs(stick.y) < 0.25 ? 0 : clamp(stick.y / 0.7, -1, 1);

/** Hasta que se saca, el rival espera quieto donde está, también quien lleves tú. */
export function waiting(s: MatchState): MatchPlayer[] {
  const taker = s.phase === 'en-juego' ? byId(s, s.takerId ?? null) : null;
  if (!taker || s.ballOwnerId !== taker.id) return [];
  // En el saque del medio, también los tuyos: el partido empieza cuando sale el balón.
  const kickoff = !s.restart && !s.forcedKick && Math.hypot(s.ball.x, s.ball.y) < 1.2;
  return s.players.filter((p) => (kickoff ? p !== taker : p.side !== taker.side));
}

/** Nadie se mueve hasta que se golpea el balón. true: el resto del partido espera. */
export function stepPenalty(s: MatchState, input: MatchInput, second: MatchInput): boolean {
  const k = s.penalty;
  if (!k) return false;
  k.timer += DT;
  if (k.stage === 'tirado') { if (k.timer > P.reveal) s.penalty = null; return false; }
  const taker = byId(s, k.takerId);
  const keeper = byId(s, k.keeperId);
  if (!taker || !keeper) { s.penalty = null; return false; }
  for (const p of s.players) { p.vel = { x: 0, y: 0 }; p.action = 'libre'; p.actionLock = p.touchLock = 0; }
  Object.assign(s.ball, { ...k.spot, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 });
  const of = (p: MatchPlayer) => { const who = hands(s, p); return who === null ? null : who === 0 ? input : second; };
  // El portero elige con la palanca hasta el mismo golpeo, sin moverse del sitio.
  const gloves = of(keeper);
  if (gloves) k.dive = Math.sign(aimed(k.dive, gloves.move));
  if (k.stage === 'apunta') {
    const foot = of(taker);
    if (foot) {
      // Como un tiro normal: la palanca apunta, el botón carga y al soltarlo se tira. Cada botón, a su manera.
      k.aim = aimed(k.aim, foot.move);
      const bar = Math.max(foot.shotCharge ?? 0, foot.passCharge ?? 0, foot.loftCharge ?? 0, foot.throughCharge ?? 0);
      if (bar > 0) k.power = Math.max(0.2, bar);
      const c = foot.command;
      if ((c?.type === 'tiro' && !c.tap) || c?.type === 'elevado' || c?.type === 'pase') { k.power = clamp(c.power ?? 0.5, 0.2, 1); k.style = c.type === 'tiro' ? 'fuerte' : c.type === 'pase' ? 'raso' : 'picado'; }
      else if (k.timer < P.seconds) return true;
    } else if (k.timer < k.wait) return true;
    k.stage = 'carrera';
    k.timer = 0;
    return true;
  }
  const d = dirOf(taker.side);
  const t = clamp(k.timer / P.run, 0, 1);
  taker.pos = { x: k.spot.x - d * (0.5 + (P.back - 0.5) * (1 - t)), y: k.spot.y };
  taker.vel = { x: d * (P.back - 0.5) / P.run, y: 0 };
  taker.action = 'sprint';
  if (t < 1) return true;

  const wide = s.pitch.goalWidth / 2 - P.post;
  const how = P.styles[k.style];
  shoot(s, taker, how.pace[0]! + k.power * how.pace[1]!, k.aim * wide, 0, false, false, how.height[0]! + k.power * how.height[1]!);
  // Adivinar el lado es casi todo; cuanto más fuerte y más esquinado, menos llega.
  const gap = Math.abs(k.aim - k.dive);
  const guess = P.save.base + how.save - gap * P.save.gap - (k.power - 0.5) * P.save.power + (keeper.skill.goalkeeping - 75) * P.save.keeper - (taker.skill.finishing - 75) * P.save.taker;
  const save = gap > 0.75 ? 0 : clamp(guess, 0.05, 0.95);
  Object.assign(s.shot!, { dive: { y: k.dive * wide, high: k.style === 'picado' || (k.style === 'fuerte' && k.power > 0.65), save }, keeperActed: save === 0, tricky: 0 });
  k.stage = 'tirado';
  k.timer = 0;
  return false;
}
