import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOG } from '../src/data/catalog.ts';
import { advance, prepareMatch } from '../src/engine/career/matchday.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { chooseChasers } from '../src/engine/match/ai.ts';
import { runMatch, stepMatch } from '../src/engine/match/step.ts';
import type { MatchInput, MatchState } from '../src/types/index.ts';

const C: MatchInput = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: { type: 'cambiar' } };
const until = (mine: boolean, seed: number): MatchState => {
  const st = createCareer(CATALOG, { name: 'Leo', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'rmadrid', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st); advance(st); st.player.squadStatus = 'estrella';
  const m = prepareMatch(st, 60, true)!;
  const side = m.players.find((p) => p.id === 'user')!.side;
  runMatch(m, (s) => { const o = s.players.find((p) => p.id === s.ballOwnerId); return s.clock > 5 && s.phase === 'en-juego' && !!o && o.id !== 'user' && o.position !== 'POR' && (o.side === side) === mine; });
  m.controlledPlayerId = 'user';
  return m;
};
test('C sin balón en la carrera: con el rival, sube un compañero más a robar, y se acaba solo', () => {
  let more = 0;
  for (const seed of [2, 4, 6]) {
    const m = until(false, seed);
    const side = m.players.find((p) => p.id === 'user')!.side;
    const count = () => [...chooseChasers(m)].filter((id) => m.players.find((p) => p.id === id)!.side === side).length;
    const before = count();
    stepMatch(m, C);
    assert.equal(m.help?.kind, 'presion');
    if (count() > before) more++;
    assert.equal(m.controlledPlayerId, 'user');
    for (let i = 0; i < 1500 && m.help; i++) stepMatch(m);
    assert.equal(m.help, undefined);
  }
  assert.ok(more >= 2, `${more} de 3`);
});
test('C con el balón en los tuyos: la pides al hueco', () => {
  const m = until(true, 4);
  stepMatch(m, C);
  assert.equal(m.help?.kind, 'hueco');
  assert.ok(m.callForBall > 1);
});
