import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { bell, bySkill, byId, dirOf, dist, goalOf, has, isKeeper, nearestRival, rnd, emote, saveKind } from './geometry.ts';
import { isControlled, isHuman } from './duel.ts';
import { ballGained, played } from './flow.ts';
import { minuteOf, pass, shoot } from './kicks.ts';
import { awardFoul, awardOffside, cardFor, hurt } from './rules.ts';
import { MATCHDAY } from '../../config/matchday.ts';
import { playOn } from './advantage.ts';
import { aiMove, airMove, follow, letsDrop } from './aerial.ts';
import { strictness } from './referee.ts';
import { shotEnded, trackOf } from './track.ts';
import { credit } from './roles.ts';
import { armOf, diving, landed, startDive } from './dive.ts';
import { RATE } from '../../config/roles.ts';

const M = BALANCE_CONFIG.match;
const FX = BALANCE_CONFIG.skills.fx;
const H = M.heading;
const A = MATCHDAY.acrobatics;

export const ownBox = (s: MatchState, p: MatchPlayer): boolean => {
  const street = s.pitch.boundary === 'muros';
  return Math.abs(p.pos.x + dirOf(p.side) * s.pitch.length / 2) < (street ? 6 : 16.5) && Math.abs(p.pos.y) < (street ? 5 : 20.16);
};
export function gainBall(s: MatchState, p: MatchPlayer): void {
  const mine = trackOf(s, p);
  if (mine) mine.touches++;
  if (s.pass) {
    const passer = byId(s, s.pass.fromId);
    if (s.pass.side === p.side && passer && passer.id !== p.id) {
      s.teams[p.side].stats.passesCompleted++;
      const sent = trackOf(s, passer);
      if (sent) sent.completed++;
      passer.rating += 0.03;
      s.lastPasser = { fromId: passer.id, toId: p.id, clock: s.clock };
    } else if (s.pass.side !== p.side) {
      p.rating += 0.08;
      credit(p, 'steal');
      if (mine) { mine.steals++; played(s, p, 'robo'); }
      if (passer) passer.rating -= 0.04;
      s.lastPasser = null;
    }
  }
  ballGained(s, p);
  // En su área, el portero la coge con las manos, salvo que se la ceda un compañero.
  if (isKeeper(p)) p.hands = ownBox(s, p) && !(s.pass?.side === p.side);
  // Alto se baja con el pecho; por abajo, si viene fuerte, se amansa con la suela.
  if (!p.hands) {
    const high = s.ball.z;
    if (high > M.receive.chest) emote(p, 'pecho', 0.42);
    else if (high > M.receive.lift || s.ball.soft) emote(p, 'baja', 0.4);
    else emote(p, 'pisa', Math.hypot(s.ball.vx, s.ball.vy) > 6 ? 0.26 : 0);
  }
  s.ballOwnerId = p.id;
  s.lastTouchId = p.id;
  s.pass = null;
  s.shot = null;
  s.callForBall = 0;
  Object.assign(s.ball, { z: p.hands ? s.ball.z : 0, vz: 0, curl: 0 });
  // Quien lleva el juego primero la controla, levanta la cabeza y luego decide; con un rival encima, antes.
  const A = M.receive.ai;
  p.think = isKeeper(p) ? 0.18 + rnd(s) * 0.2 : bySkill(A.settle, p.skill.dribbling) + (A.look[0] + rnd(s) * A.look[1]) * (nearestRival(s, p.side, p.pos) < A.tight ? A.hurry : 1);
  p.order = null;
  // Una persona primero la controla: hasta que está en el pie no sale otra vez.
  p.settle = isHuman(s, p) && !isKeeper(p) ? bySkill(M.receive.settle, p.skill.dribbling) : isKeeper(p) ? 0 : bySkill(A.settle, p.skill.dribbling);
}

/** ¿El pase ya no va hacia su destinatario? Entonces lo recoge cualquiera de los suyos. */
function strayed(s: MatchState): boolean {
  const to = s.pass && byId(s, s.pass.toId);
  return !to || (to.pos.x - s.ball.x) * s.ball.vx + (to.pos.y - s.ball.y) * s.ball.vy < 0;
}

/** Quien va a rematar solo remata lo que toca: si el balón aún viene, se espera a que llegue. */
const far = (s: MatchState, p: MatchPlayer, d: number): boolean =>
  d > H.touch[s.ball.z > M.player.footHeight ? 1 : 0]! && (p.pos.x - s.ball.x) * (s.ball.vx - p.vel.x) + (p.pos.y - s.ball.y) * (s.ball.vy - p.vel.y) > 0;

/** Contacto de cuerpos con el balón suelto. */
export function resolveLooseBall(s: MatchState): void {
  const b = s.ball;
  const speed = Math.hypot(b.vx, b.vy);
  if (s.handOff && (s.handOff.left -= M.tickDt) <= 0) s.handOff = null;
  const safe = s.handOff?.side;
  if (s.lastTouchId !== s.barredId) s.barredId = null;
  // Un balón largo recién salido pasa por encima del compañero que está pegado.
  const over = b.soft === true && s.pass !== null && s.pass.age < BALANCE_CONFIG.match.loftPower.clear;
  const reachable = s.players
    .filter((p) => p.id !== s.barredId && !(over && p.side === s.pass!.side && p.id !== s.pass!.toId) && (!safe || p.side === safe) && p.touchLock <= 0 && p.action !== 'suelo' && !p.sentOff && b.z < M.player.headHeight + (p.heading ? H.jump : 0))
    .map((p) => ({ p, d: dist(p.pos, b) })).sort((x, y) => x.d - y.d - (Number(s.pass?.toId === x.p.id) - Number(s.pass?.toId === y.p.id)) * M.assist.priority);
  const passer = s.pass && byId(s, s.pass.fromId);
  const human = passer && isHuman(s, passer);
  const stray = human && strayed(s);

  for (const { p, d } of reachable) {
    if (isKeeper(p) && Math.abs(p.pos.x + dirOf(p.side) * s.pitch.length / 2) < 17) {
      if (keeperTouch(s, p, d, speed)) return;
      continue;
    }
    if (p.heading && letsDrop(s, p)) continue;
    const intended = s.pass?.toId === p.id;
    const mate = passer !== undefined && passer !== null && passer.side === p.side && passer.id !== p.id;
    // Un pase de los tuyos que te llega a ti, o que das tú: se controla.
    const cared = mate && (human || isHuman(s, p));
    // El disparo de un compañero se deja pasar.
    if (s.shot?.side === p.side && s.shot.shooterId !== p.id && speed > 9) continue;
    const extra = (p.heading ? H.reach : 0) + (intended ? M.assist.reach : mate && stray ? M.assist.stray : 0) + (s.pass && s.pass.side !== p.side && has(s, p, 'anticipo') ? FX.anticipo : 0);
    if (d > (human && !mate && p.side !== passer.side ? M.assist.rivalReach : M.player.controlRadius + extra)) continue;
    if (s.pass?.side === p.side && s.pass.offside.includes(p.id)) { awardOffside(s, p); return; }
    if (p.heading && p.action !== 'barrida' && far(s, p, d)) continue;
    s.lastTouchId = p.id;
    if (p.action === 'barrida' && p.actionLock > 0) {
      // Desde el suelo no se controla: se saca el balón hacia delante.
      const a = p.facing + bell(s) * 0.25;
      Object.assign(b, { vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, vz: 1, curl: 0 });
      s.pass = s.shot = null;
      p.touchLock = p.actionLock;
      return;
    }
    if (p.heading && d <= H.touch[b.z > M.player.footHeight ? 1 : 0]! && strike(s, p, p.heading)) return;
    if (b.z > M.player.footHeight) {
      // Un pase alto tuyo se baja con el pecho; en el área rival se remata.
      // Y uno de la máquina también, si le da tiempo: cabecear siempre era regalarla.
      const calm = !s.shot && nearestRival(s, p.side, p.pos) > M.receive.ai.chest[intended && mate ? 0 : 1]!;
      if ((cared || calm) && dist(p.pos, goalOf(s, p.side)) > 16) receive(s, p, human ? 0 : speed);
      else header(s, p);
      return;
    }
    // Un tiro rebota en el cuerpo; un pase fuerte que cortas, casi nunca.
    if (speed > 13 && !intended && !cared && rnd(s) < M.receive.block[s.shot ? 1 : 0]!) {
      b.vx = -b.vx * M.bodyDamping + bell(s) * 2;
      b.vy = b.vy * M.bodyDamping + bell(s) * 3;
      b.vz = rnd(s) * 3;
      p.touchLock = 0.25;
      s.shot = null;
      // El rechace ya no es pase de nadie: que cada uno vaya a por él.
      s.pass = null;
      p.rating += 0.05;
      return;
    }
    if (cared) { receive(s, p, human ? 0 : speed); return; }
    const control = M.receive.sure - Math.max(0, speed - 16) * M.receive.hard - (1 - p.skill.dribbling / 100) * M.receive.rough;
    if (rnd(s) < control) gainBall(s, p);
    else {
      b.vx *= 0.35; b.vy *= 0.35;
      b.vx += bell(s) * 1.5; b.vy += bell(s) * 1.5;
      p.touchLock = 0.3;
    }
    return;
  }
}

/** Control de un pase: casi siempre se queda en el pie. Con poca técnica y un balón fortísimo, de vez en cuando se va un poco largo. */
function receive(s: MatchState, p: MatchPlayer, speed: number): void {
  // El que das tú a un compañero no se le escapa nunca.
  if (speed === 0) { gainBall(s, p); return; }
  const C = M.receive;
  const slip = Math.min(C.most, (1 - p.skill.dribbling / 100) * C.clumsy + Math.max(0, speed - C.fast) * C.perSpeed);
  if (rnd(s) >= slip) { gainBall(s, p); return; }
  const way = Math.hypot(p.vel.x, p.vel.y) > 1 ? Math.atan2(p.vel.y, p.vel.x) : p.facing;
  Object.assign(s.ball, { vx: Math.cos(way) * C.loose, vy: Math.sin(way) * C.loose, vz: 0.8, curl: 0 });
  s.pass = null;
  p.touchLock = 0.25;
}

/** El remate que has pedido con el botón: de cabeza, o de primeras si ya ha bajado. Lejos de la portería, la peina hacia donde apuntas. */
function strike(s: MatchState, p: MatchPlayer, h: NonNullable<MatchPlayer['heading']>): boolean {
  if (isKeeper(p)) { p.heading = null; return false; }
  const asked = airMove(s, p);
  p.heading = null;
  const high = s.ball.z > M.player.footHeight;
  // A media altura se empalma; más arriba, de cabeza o de chilena. Rasa, un tiro normal.
  const move = asked === 'chilena' && s.ball.z > 0.7 ? 'chilena' : s.ball.z > A.high ? 'cabezazo' : s.ball.z > 0.35 ? 'volea' : false;
  if (dist(p.pos, goalOf(s, p.side)) < (high ? H.range : H.foot)) {
    shoot(s, p, h.power, Math.abs(h.aim.y) > 0.2 ? Math.sign(h.aim.y) * (s.pitch.goalWidth / 2 - 0.7) : undefined, 0, move);
    if (s.shot && move) s.shot.tricky = (s.shot.tricky ?? 0) + (move === 'cabezazo' ? H.keeper : A[move].keeper);
    if (!move) p.touchLock = 0.5;
    return true;
  }
  if (!high) return false;
  {
    const way = Math.hypot(h.aim.x, h.aim.y) > 0.2 ? Math.atan2(h.aim.y, h.aim.x) : Math.atan2(-p.pos.y * 0.01, dirOf(p.side));
    pass(s, p, null, 'cambio-banda', { x: p.pos.x + Math.cos(way) * 18, y: p.pos.y + Math.sin(way) * 18 });
  }
  follow(p, 'cabezazo');
  return true;
}

function header(s: MatchState, p: MatchPlayer): void {
  const goal = goalOf(s, p.side);
  const d = dirOf(p.side);
  p.touchLock = 0.5;
  if (dist(p.pos, goal) < 15) { shoot(s, p, 0.5, undefined, 0, aiMove(s, p)); return; }
  const mate = s.players.filter((o) => o.side === p.side && o.id !== p.id && !isKeeper(o) && dist(o.pos, p.pos) < 18)
    .sort((x, y) => nearestRival(s, p.side, y.pos) - nearestRival(s, p.side, x.pos))[0];
  const defending = p.pos.x * d < -s.pitch.length * 0.28;
  pass(s, p, defending ? null : mate ?? null, defending ? 'cambio-banda' : 'raso',
    defending ? { x: p.pos.x + d * 22, y: p.pos.y + Math.sign(p.pos.y || 1) * 8 } : undefined);
}

/** true si el portero interviene (o falla) y el resto ya no puede tocar. */
function keeperTouch(s: MatchState, p: MatchPlayer, d: number, speed: number): boolean {
  const b = s.ball;
  const g = M.goalkeeper;
  const shot = s.shot && s.shot.side !== p.side ? s.shot : null;
  const down = landed(p);
  if (down && (d > g.dive.arms || b.z > 0.8)) return false;
  if (!shot) {
    if (d > 1.3 || b.z > 2.6) return false;
    if (speed > 6 && byId(s, s.lastTouchId)?.side !== p.side) p.rating += b.z > 1 ? RATE.claim : 0.05;
    const high = b.z;
    gainBall(s, p);
    // Por alto la baja del aire; rasa, se agacha a por ella.
    if (p.hands && speed > 3 && !p.dive) { p.save = high > 1.5 ? 'punos' : 'bloca'; p.action = 'estirada'; p.actionLock = 0.45; }
    p.think = 1.2;
    return true;
  }
  const reach = bySkill(g.reach, p.skill.goalkeeping) * (p.action === 'estirada' ? 1 : 0.62) * (shot.dive ? 1.5 : 1) * (has(s, p, 'reflejos') ? FX.reflejos[1]! : 1);
  const arm = armOf(p, b.y - p.pos.y);
  // Se decide cuando el balón pasa a su altura, no antes.
  if (shot.keeperActed || Math.abs(b.x - p.pos.x) > 0.8 || d > reach + arm) return false;
  if (shot.dive && (Math.abs(b.y) > s.pitch.goalWidth / 2 || b.z > s.pitch.goalHeight)) return false;
  shot.keeperActed = true;
  p.save = saveKind(b.y - p.pos.y, b.z);
  const stretch = Math.hypot(Math.max(0, Math.abs(b.y - p.pos.y) - arm), Math.max(0, b.z - 1.5)) / reach;
  // Fuera de la línea y con el balón cerca, quien sabe achicar tapa casi todo.
  const tight = Math.abs(p.pos.x + dirOf(p.side) * s.pitch.length / 2) > 2.2 && has(s, p, 'achique') ? FX.achique : 0;
  const chance = shot.dive ? shot.dive.save + (has(s, p, 'parapenaltis') && shot.dive.save > 0 ? FX.parapenaltis : 0) : tight + bySkill(g.save, p.skill.goalkeeping) - stretch * g.stretchPenalty - Math.max(0, speed - 18) * g.speedPenalty
    - (p.energy < 30 ? 0.05 : 0) - (shot.tricky ?? 0) + (s.bite?.side === p.side && !shot.dive ? s.bite.gloves ?? 0 : 0) + (has(s, p, 'muralla') ? FX.muralla : 0);
  if (rnd(s) > chance || (!shot.dive && rnd(s) < bySkill(g.errorChance, p.skill.goalkeeping))) { p.touchLock = 0.5; return false; }
  p.rating += 0.3 + shot.xg * 0.5;
  if (s.flow && p.id === s.userId) s.flow.deeds.saves++;
  shotEnded(s, 'parada');
  s.events.push({ minute: minuteOf(s), type: 'parada', side: p.side, playerId: p.id });
  emote(byId(s, shot.shooterId), 'lamento', 1.8);
  if (shot.xg > 0.25) for (const mate of s.players) if (mate.side === p.side && mate.position === 'DFC') emote(mate, 'aplauso', 1.6);
  s.lastTouchId = p.id;
  // Toda parada a un lado acaba en el suelo.
  if (!diving(p) && (p.save === 'raso' || p.save === 'alto')) startDive(p, Math.sign(b.y - p.pos.y) || 1, g.dive.speed[0]!, p.save === 'alto', g.dive.air * 0.6);
  p.action = 'estirada';
  if (!p.dive) p.actionLock = 0.5;
  // La que se puede, se atrapa; solo se despeja la muy fuerte o la que obliga a estirarse del todo.
  const h = g.hold;
  const full = Math.hypot(b.y - p.pos.y, Math.max(0, b.z - 1.5)) / reach;
  if (rnd(s) < clamp(h.base - full * h.stretch - (p.dive ? h.dive : 0) - Math.max(0, speed - h.easy) * h.speed, 0.08, 0.98)) {
    if (full < 0.5 || p.save === 'pie') p.save = 'bloca';
    // En una estirada cae abrazado al balón y se levanta con él.
    gainBall(s, p);
    p.think = p.dive ? 0.6 : p.actionLock + 0.8;
    return true;
  }
  // Rechace orientado: a córner si está estirado, a la banda si no.
  const out = Math.sign(b.y - p.pos.y || bell(s));
  const toCorner = full > 0.55 && rnd(s) < 0.6;
  const dir = dirOf(p.side);
  Object.assign(b, { vx: dir * (toCorner ? -5 : 5 + rnd(s) * 4), vy: out * (7 + rnd(s) * 5), vz: 2 + rnd(s) * 2, curl: 0 });
  if (toCorner) b.y = Math.sign(b.y || out) * Math.max(Math.abs(b.y), s.pitch.goalWidth / 2 + 0.4);
  p.touchLock = Math.max(0.6, p.dive ? p.actionLock - 0.2 : 0);
  s.shot = null;
  return true;
}

export function tryTackle(s: MatchState, p: MatchPlayer, slide: boolean): void {
  const t = M.tackle;
  const owner = byId(s, s.ballOwnerId);
  p.action = slide ? 'barrida' : 'entrada';
  // La barrida se paga: se desliza y luego hay que levantarse. Hasta entonces, nada más.
  p.actionLock = slide ? t.slideTime : 0.28;
  if (slide) { p.vel.x += Math.cos(p.facing) * 4; p.vel.y += Math.sin(p.facing) * 4; }
  else if (owner && owner.side !== p.side) {
    // La entrada estira la pierna hacia el balón: no hace falta clavar el ángulo.
    const gap = dist(p.pos, s.ball);
    if (gap < t.range + 1.2 && gap > 0.3) { p.vel.x += (s.ball.x - p.pos.x) / gap * t.lunge; p.vel.y += (s.ball.y - p.pos.y) / gap * t.lunge; }
  }
  if (!owner || owner.side === p.side || s.ownerImmune > 0 || dist(p.pos, owner.pos) > (slide ? t.slideRange : t.range)) return;
  if (isKeeper(owner)) return;
  const shielding = owner.action === 'protege';
  // Quien está parado enseña el balón: se le quita limpio y apenas hay motivo de falta.
  const still = Math.hypot(owner.vel.x, owner.vel.y) < t.still.speed;
  // Por la espalda hay un cuerpo en medio.
  const gap = Math.max(0.01, dist(p.pos, owner.pos));
  const back = !still && (Math.cos(owner.facing) * (p.pos.x - owner.pos.x) + Math.sin(owner.facing) * (p.pos.y - owner.pos.y)) / gap < t.back.from;
  const chance = clamp(t.base + (p.skill.tackling - owner.skill.dribbling) / t.skillScale + (slide ? 0.15 : 0)
    - (shielding ? t.shieldBonus * owner.skill.strength / 80 * (still ? t.still.shield : 1) : 0) - (back ? t.back.chance : 0) + (owner.action === 'sprint' ? 0.06 : 0) + (owner.energy < 30 ? 0.1 : 0) + (still ? t.still.bonus : 0) + (has(s, p, 'robo') ? FX.robo : 0), 0.08, 0.9);
  const foulChance = (slide ? t.slideFoul : t.foul) * (1.3 - p.skill.tackling / 200) * (isControlled(s, p.id) ? t.mine[slide ? 1 : 0]! : 1) * (has(s, p, 'robo') ? FX.roboFoul : 1) * (still ? t.still.foul : back ? t.back.foul : 1) + (shielding && !still ? 0.05 : 0);
  if (rnd(s) < foulChance * strictness(s, p.side)) { const card = cardFor(s, slide, p.side); if (!playOn(s, p, owner, slide, card)) awardFoul(s, p, owner, slide, card); return; }
  if (rnd(s) < chance) {
    const mine = trackOf(s, p);
    if (mine) { mine.steals++; played(s, p, 'robo'); }
    p.rating += 0.12;
    credit(p, 'steal');
    owner.rating -= 0.05;
    owner.touchLock = 0.55;
    owner.actionLock = 0.2;
    s.lastTouchId = p.id;
    s.lastPasser = null;
    if (slide) {
      p.touchLock = t.slideTime;
      if (rnd(s) < t.slideFall) { owner.action = 'suelo'; owner.actionLock = owner.touchLock = 0.95; if (rnd(s) < t.slideHurt) hurt(s, owner); }
    }
    if (rnd(s) < (still ? t.keep.still : t.keep.move) && !slide) { s.pass = null; gainBall(s, p); return; }
    // Sale rebotada hacia un lado: es de quien antes llegue.
    s.ballOwnerId = null; s.pass = null;
    if (!slide) p.touchLock = 0.3;
    const a = p.facing + bell(s) * 0.8;
    const v = slide ? 6 : 3.5 + rnd(s) * 3;
    Object.assign(s.ball, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0 });
  } else {
    p.actionLock = Math.max(p.actionLock, slide ? t.slideTime + 0.25 : 0.45);
    if (slide) p.touchLock = p.actionLock;
  }
}
