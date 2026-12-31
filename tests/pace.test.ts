import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pace } from '../src/main/pace.ts';

/** Dibujos en diez segundos en una pantalla de `hz`, con un temblor de ±1 ms. */
function drawn(hz: number, fps: number): { n: number; gap: number } {
  const pace = new Pace();
  let n = 0, last = 0, gap = 0;
  for (let i = 0; i < hz * 10; i++) {
    const now = 5000 + i * 1000 / hz + Math.sin(i * 7.3);
    if (!pace.ready(now, fps)) continue;
    if (n) gap = Math.max(gap, now - last);
    last = now; n++;
  }
  return { n, gap };
}

test('dibuja 60 veces por segundo en cualquier pantalla, sin tirones', () => {
  assert.equal(drawn(60, 60).n, 600);
  assert.ok(drawn(59.94, 60).n >= 599);
  for (const hz of [75, 90, 120, 144, 165, 240]) {
    const { n, gap } = drawn(hz, 60);
    assert.ok(Math.abs(n - 600) <= 3, `${hz} Hz: ${n}`);
    assert.ok(gap < 1000 / 60 + 1000 / hz + 3, `${hz} Hz: hueco de ${gap}`);
  }
  assert.ok(drawn(30, 60).n >= 299);
});
test('a 30, la mitad; y tras volver de segundo plano no intenta ponerse al día', () => {
  assert.ok(Math.abs(drawn(60, 30).n - 300) <= 2);
  const pace = new Pace();
  pace.ready(1000);
  let n = 0;
  for (let i = 0; i < 12; i++) if (pace.ready(9e5 + i * 1000 / 120)) n++;
  assert.ok(n <= 7);
});
