import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOG } from '../src/data/catalog.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { advance, prepareMatch } from '../src/engine/career/matchday.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { book } from '../src/engine/match/brawl.ts';
import { captainCall, captainMove, flipCoin, makeCaptain, pickSide } from '../src/engine/match/captain.ts';
import { strictness } from '../src/engine/match/referee.ts';
import { runMatch, stepMatch } from '../src/engine/match/step.ts';
import type { MatchState } from '../src/types/index.ts';

function match(seed: number): MatchState {
  const st = createCareer(CATALOG, { name: 'Leo', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'rmadrid', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st); advance(st);
  st.player.squadStatus = 'capitan';
  const m = prepareMatch(st, 60, true)!;
  makeCaptain(m, 0.8);
  return m;
}

test('el sorteo decide quién saca, y en la segunda parte saca el otro', () => {
  let [won, lost] = [0, 0];
  for (let seed = 1; seed <= 14; seed++) {
    const m = match(seed);
    const c = m.captain!;
    const t = flipCoin(m, 'cara')!;
    assert.equal(t.won, t.fell === 'cara');
    if (t.won) { won++; pickSide(m, seed % 2 ? 'saque' : 'campo'); } else lost++;
    assert.ok(t.pick);
    const winner = t.won ? c.side : c.side === 'local' ? 'visitante' : 'local';
    assert.equal(m.kickoffSide === winner, t.pick === 'saque');
    assert.equal(m.players.find((p) => p.id === m.ballOwnerId)!.side, m.kickoffSide);
    const first = m.kickoffSide;
    m.controlledPlayerId = null;
    if (seed < 4) { runMatch(m, (s) => s.half === 2); assert.notEqual(m.kickoffSide, first); }
  }
  assert.ok(won > 2 && lost > 2);
});
test('elegir campo cansa al rival y no se puede repetir', () => {
  const m = [1, 2, 3, 4, 5, 6, 7, 8].map(match).find((x) => flipCoin(x, 'cruz')!.won)!;
  const other = m.players.find((p) => p.side !== m.captain!.side)!;
  const before = other.energy;
  pickSide(m, 'campo'); pickSide(m, 'campo');
  assert.equal(before - other.energy, 6);
});
test('hablar con respeto afloja la vara con los tuyos y se gasta', () => {
  let ok = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const m = match(seed);
    const { side } = m.captain!;
    const before = strictness(m, side);
    if (captainMove(m, 'respeto', [])) { ok++; assert.ok(strictness(m, side) < before); }
    captainMove(m, 'respeto', []);
    assert.equal(m.captain!.talks, 0);
    assert.equal(captainMove(m, 'respeto', []), false);
  }
  assert.ok(ok > 4 && ok < 20);
});
test('sujetar a un compañero le quita la roja y lo devuelve al campo', () => {
  let saved = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const m = match(seed);
    const { side } = m.captain!;
    for (let i = 0; i < 90; i++) stepMatch(m);
    const mate = m.players.find((p) => p.side === side && p.id !== m.userId && p.position !== 'POR')!;
    const from = m.events.length;
    m.events.push({ minute: 1, type: 'rina', side, playerId: mate.id, others: [] });
    book(m, mate, true);
    stepMatch(m);
    const events = m.events.slice(from);
    assert.ok(!m.players.includes(mate));
    assert.equal(captainCall(m, events), 'rina');
    if (captainMove(m, 'calmar', events)) {
      saved++;
      assert.ok(m.players.includes(mate) && !mate.sentOff && mate.yellow);
      assert.equal(m.players.filter((p) => p.side === side).length, 11);
      assert.ok(!m.events.some((e) => e.type === 'roja'));
      m.controlledPlayerId = null;
      if (saved < 2) runMatch(m);
    } else assert.ok(mate.sentOff);
  }
  assert.ok(saved > 3);
});
test('sin brazalete no hay nada que decidir', () => {
  const m = match(3);
  delete m.captain;
  assert.equal(captainCall(m, [{ minute: 1, type: 'rina', side: 'local', playerId: 'x' }]), null);
  assert.equal(flipCoin(m, 'cara'), undefined);
});
