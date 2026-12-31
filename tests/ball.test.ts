import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { mulberry32 } from '../src/engine/core/rng.ts';
import { stepBall } from '../src/engine/match/ball.ts';
import type { BallEvent, BallState, PitchSpec, Surface } from '../src/types/index.ts';

const { fixedDt: DT, pitches, surfaces } = BALANCE_CONFIG.match;
const still: BallState = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 };
/** Recinto cerrado: sin portería, para que nada salga. */
const box: PitchSpec = { ...pitches.barrio, goalWidth: 0 };

function run(start: BallState, pitch: PitchSpec, seconds: number, visit?: (b: BallState, prev: BallState) => void) {
  let ball = start;
  const events: BallEvent[] = [];
  for (let i = 0; i < seconds / DT; i++) {
    const next = stepBall(ball, pitch, DT);
    visit?.(next.ball, ball);
    events.push(...next.events);
    ball = next.ball;
    if (next.events.some((e) => e.type === 'gol' || e.type === 'fuera')) break;
  }
  return { ball, events };
}

test('muros: 200 tiros al azar nunca se salen, no ganan velocidad horizontal y acaban parados', () => {
  const rng = mulberry32(7);
  const kinds = Object.keys(surfaces) as Surface[];
  for (let i = 0; i < 200; i++) {
    const pitch = { ...box, surface: kinds[i % kinds.length]! };
    const start: BallState = {
      x: (rng() - 0.5) * box.length, y: (rng() - 0.5) * box.width, z: rng() * 3,
      vx: (rng() - 0.5) * 60, vy: (rng() - 0.5) * 60, vz: rng() * 14, curl: (rng() - 0.5) * 3,
    };
    const { ball } = run(start, pitch, 60, (b, prev) => {
      assert.ok(Object.values(b).every(Number.isFinite));
      assert.ok(Math.abs(b.x) <= box.length / 2 && Math.abs(b.y) <= box.width / 2 && b.z >= 0);
      assert.ok(Math.hypot(b.vx, b.vy) <= Math.hypot(prev.vx, prev.vy) + 1e-9);
    });
    assert.deepEqual([ball.vx, ball.vy, ball.vz, ball.z].map(Math.abs), [0, 0, 0, 0], `tiro ${i}`);
  }
});

test('cada bote es más bajo que el anterior', () => {
  const peaks: number[] = [];
  let peak = 0;
  run({ ...still, z: 5 }, box, 12, (b, prev) => {
    peak = Math.max(peak, b.z);
    if (prev.vz < 0 && b.vz > 0) { peaks.push(peak); peak = 0; }
  });
  assert.ok(peaks.length >= 3);
  peaks.slice(1).forEach((p, i) => assert.ok(p < peaks[i]!));
});

test('el césped mojado rueda más que el seco, y el seco más que el barro', () => {
  const roll = (surface: Surface) => run({ ...still, x: -50, vx: 12 }, { ...pitches.oficial, surface }, 60).ball.x;
  assert.ok(roll('cesped-mojado') > roll('cesped') && roll('cesped') > roll('barro'));
});

test('el efecto curva el tiro hacia su signo', () => {
  const shot = { ...still, z: 0.1, vx: 25, vz: 6 };
  assert.ok(run({ ...shot, curl: 0.8 }, pitches.oficial, 0.8).ball.y > 1);
  assert.ok(run({ ...shot, curl: -0.8 }, pitches.oficial, 0.8).ball.y < -1);
});

test('gol, por encima del larguero y fuera se distinguen', () => {
  const at = (extra: Partial<BallState>) =>
    run({ ...still, x: 45, vx: 40, ...extra }, pitches.oficial, 3).events.filter((e) => e.type !== 'rebote');
  assert.deepEqual(at({}), [{ type: 'gol', scoringSide: 'local' }]);
  assert.deepEqual(at({ x: -45, vx: -40 }), [{ type: 'gol', scoringSide: 'visitante' }]);
  assert.partialDeepStrictEqual(at({ z: 4, vz: 3 }), [{ type: 'fuera', line: 'fondo' }]);
  assert.partialDeepStrictEqual(at({ y: 10 }), [{ type: 'fuera', line: 'fondo' }]);
  assert.partialDeepStrictEqual(at({ x: 0, y: 30, vx: 0, vy: 20 }), [{ type: 'fuera', line: 'banda' }]);
});

test('ni el tiro más rápido atraviesa la portería sin contar', () => {
  for (let i = 0; i < 100; i++) {
    const { events } = run({ ...still, x: 50 + i * 0.01, vx: 45, z: 1 }, pitches.oficial, 1);
    assert.equal(events.at(-1)?.type, 'gol');
  }
});

test('mismo estado inicial, misma trayectoria bit a bit; y la entrada no se muta', () => {
  const start = Object.freeze({ ...still, vx: 22, vy: 9, vz: 8, curl: 0.5 });
  assert.deepEqual(run(start, box, 10), run(start, box, 10));
});
