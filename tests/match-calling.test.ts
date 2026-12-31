import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMatch } from '../src/engine/match/setup.ts';
import { stepMatch } from '../src/engine/match/step.ts';
import { sheet } from './team.ts';

const create = (seed: number, a = 78, b = 78, user = true, halfSeconds = 60) =>
  createMatch({ id: 't', competitionId: 't', seed, home: sheet('L', a), away: sheet('V', b), userId: user ? 'L9' : null, halfSeconds });

// Medido en 24 partidos: un 30-45 % más. En 16 baila bastante, así que se exige menos.
test('pedir el balón hace que te lo pasen más', () => {
  const received = (call: boolean) => {
    let n = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const s = create(seed, 78, 78, true, 90);
      let before = s.ballOwnerId;
      for (let i = 0; s.phase !== 'final' && i < 40_000; i++) {
        stepMatch(s, { move: { x: 0, y: 0 }, sprint: false, shield: false, command: s.ballOwnerId === 'L9' ? { type: 'pase', kind: 'raso', power: 0.5 } : call && i % 60 === 0 ? { type: 'pedir-balon' } : null });
        if (s.ballOwnerId === 'L9' && before !== 'L9') n++;
        before = s.ballOwnerId;
      }
    }
    return n;
  };
  const [quiet, calling] = [received(false), received(true)];
  assert.ok(calling > quiet * 1.1, `${calling} pidiendo, ${quiet} callado`);
});
