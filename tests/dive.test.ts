import assert from 'node:assert/strict';
import { test } from 'node:test';
import { quickMatch, quickWorld } from '../src/app/quick.ts';
import { NO_INPUT, stepMatch } from '../src/engine/match/step.ts';
import type { MatchInput, MatchState } from '../src/types/index.ts';

const world = quickWorld(4);
/** Un portero, un tirador y nadie más cerca. */
function scene(vy: number, vz: number, tricky = -9) {
  const m = quickMatch(world, { home: 'rmadrid', away: 'barca', players: 1, street: false }, 3, 120, false);
  m.phase = 'en-juego';
  const L = m.pitch.length / 2;
  const k = m.players.find((p) => p.side === 'visitante' && p.position === 'POR')!;
  const u = m.players.find((p) => p.side === 'local' && p.position !== 'POR')!;
  for (const p of m.players) if (p !== k) p.pos = { x: -25, y: p.pos.y };
  Object.assign(k, { pos: { x: L - 1, y: 0 }, vel: { x: 0, y: 0 } });
  Object.assign(m, { controlledPlayerId: null, userId: null, ballOwnerId: null, pass: null, takerId: null, ownerImmune: 0, lastTouchId: u.id, shot: { shooterId: u.id, side: 'local', xg: 0.2, keeperActed: false, reaction: 0, tricky } });
  Object.assign(m.ball, { x: L - 18, y: 0, z: 0.2, vx: 23, vy, vz, curl: 0 });
  return { m, k };
}

test('a un tiro esquinado se lanza una vez, hacia el lado bueno, cae y se levanta', () => {
  for (const [vy, vz] of [[3.6, 0.6], [-3.6, 0.6], [3.4, 5.6], [-3.4, 5.6]] as const) {
    const { m, k } = scene(vy, vz);
    let dives = 0; let was = false; let down = 0; let last = 0;
    for (let i = 0; i < 150; i++) {
      stepMatch(m);
      const on = k.dive != null;
      if (on && !was) { dives++; assert.equal(k.dive!.side, Math.sign(vy)); }
      if (on && k.dive!.t > k.dive!.air) { down++; assert.ok(Math.abs(k.vel.y) <= last + 1e-6, 'en el suelo solo frena'); }
      if (on) last = Math.abs(k.vel.y);
      was = on;
    }
    assert.equal(dives, 1);
    assert.ok(down > 30, `tarda en levantarse: ${down}`);
    assert.equal(k.dive ?? null, null);
    assert.ok(m.events.some((e) => e.type === 'parada'));
  }
});
test('a un tiro al cuerpo no se tira', () => {
  const { m, k } = scene(0.2, 1);
  for (let i = 0; i < 90; i++) { stepMatch(m); assert.equal(k.dive ?? null, null); }
});
test('desde el suelo no saca ni corre, aunque lo pidas', () => {
  const { m, k } = scene(3.6, 0.6);
  let held = 0;
  for (let i = 0; i < 120; i++) {
    m.controlledPlayerId = m.ballOwnerId === k.id ? k.id : null;
    const kick: MatchInput = { ...NO_INPUT, command: { type: 'pase', kind: 'raso', power: 0.5 } };
    stepMatch(m, kick);
    if (k.dive && k.hands) { held++; assert.equal(m.ballOwnerId, k.id); }
  }
  assert.ok(held > 20);
});

/** Tu jugador con el balón en `x`, un compañero al lado, y un toque de A. */
function tapped(x: number, aim: { x: number; y: number }, change: (m: MatchState) => void = () => {}) {
  const { m } = scene(0, 0);
  const [me, mate] = m.players.filter((p) => p.side === 'local' && p.position !== 'POR');
  Object.assign(m, { shot: null, ballOwnerId: me!.id, controlledPlayerId: me!.id });
  me!.pos = { x, y: 0 }; me!.settle = 0; me!.facing = 0;
  mate!.pos = { x: x - 4, y: 12 };
  Object.assign(m.ball, { x: x + 0.4, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
  change(m);
  stepMatch(m, { ...NO_INPUT, move: aim, command: { type: 'tiro', power: 0, curl: 0, tap: true } });
  return { m, speed: Math.hypot(m.ball.vx, m.ball.vy) };
}
test('un toque de A tira suave cerca de la portería y pasa cuando está lejos', () => {
  const L = scene(0, 0).m.pitch.length / 2;
  const near = tapped(L - 14, { x: 1, y: 0 });
  assert.ok(near.m.shot, 'cerca, tiro');
  assert.ok(near.speed > 12 && near.speed < 21, `suave: ${near.speed}`);
  const far = tapped(-5, { x: 0, y: 1 });
  assert.equal(far.m.shot, null);
  assert.ok(far.m.pass, 'lejos, pase');
  const dead = tapped(L - 14, { x: 1, y: 0 }, (m) => { m.forcedKick = 'tiro'; });
  assert.equal(dead.m.shot, null, 'a balón parado, un toque no saca');
});
test('el mando: A corta sale con el balón en el pie; si la pulsaste antes de tenerlo, no', async () => {
  Object.assign(globalThis, { window: { addEventListener() {} } });
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
  const { Controls } = await import('../src/platform/browser.ts');
  const run = (from: number, to: number, owns: number) => {
    const c = new Controls(); const out: unknown[] = [];
    for (let i = 0; i < 60; i++) { c.press('shoot', i >= from && i < to); const x = c.read(1 / 60, i >= owns, false, false, i < owns).command; if (x?.type === 'tiro') out.push(x.tap === true); }
    return out;
  };
  assert.deepEqual(run(20, 24, 10), [true]);
  assert.deepEqual(run(20, 40, 10), [false]);
  assert.deepEqual(run(18, 23, 20), []);
});
