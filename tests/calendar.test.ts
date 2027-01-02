import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leagueRounds } from '../src/engine/career/calendar.ts';
import { streamRng } from '../src/engine/core/rng.ts';

test('la liga cruza a todos dos veces, sin rachas largas en casa y en otro orden cada vez', () => {
  const ids = Array.from({ length: 20 }, (_, i) => `c${i}`);
  const orders = new Set<string>();
  for (let s = 0; s < 40; s++) {
    const all = leagueRounds(streamRng(s, 'career', 1), 'x', ids);
    assert.equal(new Set(all.map((f) => `${f.home}-${f.away}`)).size, 380);
    for (let r = 1; r <= 38; r++) assert.equal(new Set(all.filter((f) => f.round === r).flatMap((f) => [f.home, f.away])).size, 20);
    const mine = (id: string, from: number) => all.filter((f) => f.round > from && f.round <= from + 19 && (f.home === id || f.away === id)).sort((a, b) => a.round - b.round);
    for (const id of ids) assert.doesNotMatch(mine(id, 0).map((f) => (f.home === id ? 'c' : 'f')).join(''), /c{6}|f{6}/);
    const rivals = (from: number) => mine('c0', from).map((f) => (f.home === 'c0' ? f.away : f.home)).join(' ');
    assert.notEqual(rivals(0), rivals(19), 'la segunda vuelta no calca la primera');
    orders.add(rivals(0));
  }
  assert.equal(orders.size, 40);
});
