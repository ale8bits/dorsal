import assert from 'node:assert/strict';
import { test } from 'node:test';
import { quickMatch, quickOptions, quickWorld } from '../src/app/quick.ts';
import { createShootout, stepShootout } from '../src/engine/match/shootout.ts';
import { NO_INPUT, stepMatch } from '../src/engine/match/step.ts';

const world = quickWorld(4);
test('hay ligas y selecciones para elegir', () => {
  const o = quickOptions(world);
  assert.ok(o.length >= 8);
  assert.ok(o.some((l) => l.name === 'Selecciones') && o.every((l) => l.clubs.length >= 8));
});
test('de dos: cada uno lleva siempre a alguien de los suyos, hasta el final', () => {
  const m = quickMatch(world, { home: 'rmadrid', away: 'barca', players: 2, street: false }, 77, 30, true);
  let changes = 0;
  let last = '';
  for (let i = 0; m.phase !== 'final' && i < 60 * 200; i++) {
    const a = { ...NO_INPUT, move: { x: Math.sin(i / 90), y: Math.cos(i / 70) }, command: i % 50 === 0 ? { type: 'pase', kind: 'raso', power: 0.5 } as const : null };
    const b = { ...NO_INPUT, move: { x: -1, y: 0 }, command: i % 80 === 0 ? { type: 'tiro', power: 0.6, curl: 0 } as const : null };
    stepMatch(m, a, b);
    if (m.phase !== 'en-juego') continue;
    const side = (id: string | null | undefined) => m.players.find((p) => p.id === id)?.side;
    if (m.controlledPlayerId) assert.equal(side(m.controlledPlayerId), 'local');
    if (m.secondPlayerId) assert.equal(side(m.secondPlayerId), 'visitante');
    if (m.controlledPlayerId !== last) { changes++; last = m.controlledPlayerId ?? ''; }
  }
  assert.equal(m.phase, 'final');
  assert.ok(changes > 5, `cambios ${changes}`);
  const s = createShootout(m);
  assert.notEqual(s.match.controlledPlayerId, s.match.secondPlayerId);
  for (let i = 0; s.stage !== 'fin' && i < 60 * 300; i++) {
    const shot = { ...NO_INPUT, command: i % 90 === 0 ? { type: 'tiro', power: 0.6, curl: 0 } as const : null };
    stepShootout(s, shot, shot);
  }
  assert.equal(s.stage, 'fin');
});
