import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMatch } from '../src/engine/match/setup.ts';
import { runMatch } from '../src/engine/match/step.ts';
import { sheet } from './team.ts';

const create = (seed: number, a = 78, b = 78, user = true, halfSeconds = 60) =>
  createMatch({ id: 't', competitionId: 't', seed, home: sheet('L', a), away: sheet('V', b), userId: user ? 'L9' : null, halfSeconds });

test('el mejor equipo gana más, pero no siempre; los goles cuadran con los eventos', () => {
  let strong = 0, weak = 0, goals = 0;
  const N = 24;
  for (let i = 0; i < N; i++) {
    const s = i % 2 ? create(i * 7919, 86, 72, false, 120) : create(i * 7919, 72, 86, false, 120);
    runMatch(s);
    const { local, visitante } = s.teams;
    assert.equal(s.events.filter((e) => e.type === 'gol').length, local.goals + visitante.goals);
    const diff = (local.goals - visitante.goals) * (i % 2 ? 1 : -1);
    if (diff > 0) strong++; else if (diff < 0) weak++;
    goals += local.goals + visitante.goals;
  }
  assert.ok(strong > weak * 2, `fuerte ${strong}, débil ${weak}`);
  assert.ok(goals / N > 1.5 && goals / N < 5, `${goals / N} goles por partido`);
});

