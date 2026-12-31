import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LAYOUTS, LEFT_HALF, RIGHT_HALF } from '../src/platform/keys.ts';
import { keyText } from '../src/ui/keys.ts';

const ALL = ['cross', 'curl', 'pass', 'shield', 'shoot', 'skill', 'sprint', 'switch', 'through'];

test('cada reparto de teclas tiene todas las acciones y ninguna tecla hace dos cosas', () => {
  for (const s of [...Object.values(LAYOUTS), LEFT_HALF, RIGHT_HALF]) {
    assert.deepEqual([...new Set(Object.values(s.keys))].sort(), ALL);
    for (const code of [...s.move.flat(), 'KeyP', 'Escape']) assert.ok(!(code in s.keys), code);
  }
  const left = [...Object.keys(LEFT_HALF.keys), ...LEFT_HALF.move.flat()];
  for (const code of [...Object.keys(RIGHT_HALF.keys), ...RIGHT_HALF.move.flat()]) assert.ok(!left.includes(code), `${code} es de los dos`);
});

test('las instrucciones nombran la tecla que de verdad hace cada cosa', () => {
  const said = { Espacio: 'pass', K: 'shoot', L: 'through', I: 'cross', J: 'skill', C: 'shield', E: 'curl', Q: 'switch', Mayús: 'sprint' };
  for (const [id, s] of Object.entries(LAYOUTS)) for (const [old, action] of Object.entries(said)) {
    const label = keyText(old, id as keyof typeof LAYOUTS).split(' o ')[0]!;
    assert.equal(s.keys[label === 'Espacio' ? 'Space' : label === 'Mayús' ? 'ShiftLeft' : `Key${label}`], action, `${id}: ${old}`);
  }
  assert.equal(keyText('Espacio pase · K tiro · L filtrado', 'wasd'), 'K pase · L tiro · I filtrado');
  assert.equal(keyText('W o S para elegir palo · Mantén K y suelta', 'flechas'), '↑ o ↓ para elegir palo · Mantén D y suelta');
});

test('pedirla a toques no la pasa al recibir; una pulsación nueva o mantenida, sí', async () => {
  Object.assign(globalThis, { window: { addEventListener() {} } });
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true });
  const { Controls } = await import('../src/platform/browser.ts');
  const dt = 1 / 60;
  const run = (tapsUntil: number, then: (c: InstanceType<typeof Controls>, i: number) => void, frames = 120) => {
    const c = new Controls();
    c.enabled = true;
    const passes: number[] = [];
    let calls = 0;
    for (let i = 0; i < frames; i++) {
      // Toques de 4 fotogramas cada 9; el pase viene desde el 20 y llega en el 40.
      if (i < tapsUntil) c.press('pass', i % 9 < 4); else then(c, i);
      const cmd = c.read(dt, i >= 40, false, i >= 20 && i < 40).command;
      if (cmd?.type === 'pase') passes.push(i);
      if (cmd?.type === 'pedir-balon') calls++;
    }
    return { passes, calls };
  };
  const off = (c: InstanceType<typeof Controls>) => c.press('pass', false);
  const spam = run(60, off);
  assert.deepEqual(spam.passes, []);
  assert.ok(spam.calls >= 2);
  // Un toque nuevo, ya parado de pedirla.
  assert.equal(run(48, (c, i) => c.press('pass', i >= 85 && i < 95)).passes.length, 1);
  // Mantenerlo justo al recibir también vale: ahí ya no se está pidiendo.
  assert.equal(run(45, (c, i) => c.press('pass', i < 70)).passes.length, 1);
  // Un roce no da el pase: la barra pide un mínimo.
  assert.deepEqual(run(0, (c, i) => c.press('pass', i >= 60 && i < 64)).passes, []);
  // Lo pulsado antes de recibir no es un pase: primero se controla.
  assert.deepEqual(run(0, (c, i) => c.press('pass', i >= 30 && i < 40)).passes, []);
  assert.equal(run(0, (c, i) => c.press('pass', i >= 42 && i < 52)).passes.length, 1);
});
