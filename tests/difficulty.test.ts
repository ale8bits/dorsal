import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Worker } from 'node:worker_threads';
import { BALANCE_CONFIG as B } from '../src/config/balance.ts';
import { difficultyDelta, retune } from '../src/engine/match/difficulty.ts';

/** Media temporada en su propio hilo: diferencia de goles por partido. */
const half = (delta: number, first: number) => new Promise<number>((ok, fail) => {
  const w = new Worker(new URL('./league.worker.ts', import.meta.url), { workerData: { games: 14, delta, first } });
  w.once('message', (r: { gf: number; ga: number }) => ok(r.gf - r.ga));
  w.once('error', fail);
});

test('más dificultad, peor diferencia de goles', async () => {
  // 28 partidos por nivel: con 14 el azar pesa tanto como la dificultad.
  const [a, b, c, d] = await Promise.all([half(difficultyDelta('facil', 0), 1), half(difficultyDelta('facil', 0), 15), half(difficultyDelta('leyenda', 0), 1), half(difficultyDelta('leyenda', 0), 15)]);
  const easy = (a + b) / 2, hard = (c + d) / 2;
  if (process.env.VER) console.log('gf-gc', easy, hard);
  assert.ok(easy > hard + 0.7, `${easy} / ${hard}`);
});
test('el ajuste automático persigue tu nivel y no se dispara', () => {
  let t = 0;
  for (let i = 0; i < 40; i++) t = retune(t, 3, 9);
  assert.equal(t, B.difficulty.maxTune);
  for (let i = 0; i < 60; i++) t = retune(t, -2, 5);
  assert.equal(t, -B.difficulty.maxTune);
  assert.ok(Math.abs(retune(0, 0, 6.9)) < 0.01);
});
