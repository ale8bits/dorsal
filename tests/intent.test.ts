import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMatch } from '../src/engine/match/setup.ts';
import { NO_INPUT, stepMatch } from '../src/engine/match/step.ts';
import { resolveLooseBall } from '../src/engine/match/touch.ts';
import type { MatchInput, Vec2 } from '../src/types/index.ts';
import { sheet } from './team.ts';

type Command = NonNullable<MatchInput['command']>;
const B: Command = { type: 'pase', kind: 'raso', power: 0.5 };
const A: Command = { type: 'tiro', power: 0.6, curl: 0 };
const C: Command = { type: 'elevado', power: 0.5 };

/** Solo en el campo con un compañero y el portero rival; `d` metros a portería. */
function kick(command: Command, aim: Vec2, d: number, mate: Vec2) {
  const m = createMatch({ id: 'x', competitionId: 'x', seed: 5, home: sheet('L', 80), away: sheet('V', 80) });
  while (m.phase !== 'en-juego') stepMatch(m);
  const me = m.players.find((p) => p.id === 'L9')!, pal = m.players.find((p) => p.id === 'L8')!;
  const x = m.pitch.length / 2 - d;
  me.pos = { x, y: 0 }; me.facing = 0;
  pal.pos = { x: x + mate.x, y: mate.y };
  m.players = [me, pal, ...m.players.filter((p) => p.position === 'POR' && p.side === 'visitante')];
  Object.assign(m, { controlledPlayerId: me.id, ballOwnerId: me.id, ownerImmune: 9, takerId: null, pass: null, shot: null });
  Object.assign(m.ball, { x: x + 0.5, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
  stepMatch(m, { ...NO_INPUT, move: aim, command });
  return { shot: m.shot !== null, to: m.pass?.toId ?? null, vz: m.ball.vz, speed: Math.hypot(m.ball.vx, m.ball.vy) };
}

test('apuntando a portería, los tres botones tiran, cada uno a su manera', () => {
  const side = { x: 2, y: 14 };
  const [b, a, c] = [B, A, C].map((k) => kick(k, { x: 1, y: 0 }, 16, side));
  assert.ok(b!.shot && a!.shot && c!.shot);
  assert.ok(b!.vz < a!.vz && a!.speed > b!.speed && c!.speed < b!.speed, JSON.stringify([b, a, c]));
});

test('apuntando a un compañero, los tres pasan', () => {
  for (const k of [B, C]) assert.equal(kick(k, { x: 0, y: 1 }, 16, { x: 0, y: 14 }).to, 'L8', k.type);
  for (const k of [B, A, C]) assert.equal(kick(k, { x: -1, y: 0 }, 20, { x: -14, y: 0 }).to, 'L8', k.type);
  assert.equal(kick(A, { x: 0, y: 1 }, 45, { x: 0, y: 15 }).to, 'L8');
});

test('lo de siempre no cambia: palo con la A, pase al que está en medio y nada sin palanca', () => {
  assert.ok(kick(A, { x: 0, y: 1 }, 16, { x: 0, y: 14 }).shot, 'arriba elige palo');
  assert.equal(kick(B, { x: 1, y: 0 }, 20, { x: 9, y: 0 }).to, 'L8');
  assert.ok(!kick(B, { x: 0, y: 0 }, 16, { x: 6, y: 5 }).shot);
  assert.ok(!kick(B, { x: 1, y: 0 }, 40, { x: 2, y: 14 }).shot, 'de lejos, la B pasa');
});

test('los pases largos que te llegan se quedan contigo', () => {
  const kept = (dribbling: number) => {
    let ok = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const m = createMatch({ id: 'x', competitionId: 'x', seed, home: sheet('L', 78), away: sheet('V', 78), userId: 'L9' });
      while (m.phase !== 'en-juego') stepMatch(m);
      const me = m.players.find((p) => p.id === 'L9')!, mate = m.players.find((p) => p.id === 'L5')!;
      me.pos = { x: 0, y: 0 }; me.vel = { x: 0, y: 0 }; me.skill = { ...me.skill, dribbling }; me.touchLock = 0;
      for (const p of m.players) if (p !== me) p.pos = { x: p.side === 'local' ? -30 : 30, y: p.pos.y };
      m.takerId = null; m.restart = false; m.ballOwnerId = null; m.lastTouchId = mate.id; m.barredId = null; m.shot = null;
      m.pass = { fromId: mate.id, toId: me.id, side: 'local', age: 1, offside: [] };
      Object.assign(m.ball, { x: -0.8, y: 0, z: 0.2 + (seed % 10) * 0.2, vx: 14 + (seed % 7) * 1.5, vy: 0, vz: -3, soft: true });
      resolveLooseBall(m);
      ok += Number(m.ballOwnerId === me.id);
    }
    return ok / 200;
  };
  const [good, poor] = [kept(82), kept(40)];
  assert.ok(good > 0.94 && poor > 0.85 && poor <= good, `${good} ${poor}`);
});
