import assert from 'node:assert/strict';
import test from 'node:test';
import { openPark } from '../src/app/park.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { PARK_LADDER } from '../src/data/park.ts';
import { ITEMS, shop } from '../src/engine/career/life.ts';
import { advance } from '../src/engine/career/matchday.ts';
import { parkBlocked, settlePark, unlocked } from '../src/engine/career/park.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { stepPark } from '../src/engine/match/park.ts';
import { deserialize } from 'node:v8';
import { serialize } from 'node:v8';

const career = (seed = 3) => {
  const st = createCareer(CATALOG, { name: 'Leo', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st); advance(st);
  return st;
};
const STILL = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };

test('se retan en orden, uno por fecha, y el premio gordo solo sale una vez', () => {
  const st = career();
  const [first, second] = PARK_LADDER as [typeof PARK_LADDER[number], typeof PARK_LADDER[number]];
  assert.ok(unlocked(st, PARK_LADDER, first.id) && !unlocked(st, PARK_LADDER, second.id));
  const bank = st.player.bank;
  assert.ok(settlePark(st, first, true).length > 0);
  assert.ok(st.player.bank >= bank + 300);
  assert.ok(unlocked(st, PARK_LADDER, second.id));
  assert.match(parkBlocked(st)!, /Hoy ya jugaste/);
  assert.deepEqual(settlePark(st, second, true), []);
  st.season.cursor++;
  const now = st.player.bank;
  settlePark(st, first, true);
  assert.ok(st.player.bank - now < 200);
  st.season.cursor++;
  st.player.energy = 10;
  assert.match(parkBlocked(st)!, /descansa/);
});
test('las botas del parque se ganan, no se compran', () => {
  const st = career();
  assert.equal(shop(st, 'botas-asfalto').ok, false);
  settlePark(st, PARK_LADDER.find((c) => c.id === 'chispa')!, true);
  assert.equal(shop(st, 'botas-asfalto').ok, true);
  assert.equal(st.life!.using.botas, 'botas-asfalto');
  for (const c of PARK_LADDER) if (c.prize.item) assert.ok(ITEMS[c.prize.item]?.prize);
});
test('todos los retos se juegan hasta el final, con los jugadores justos, y se repiten igual', () => {
  const st = career();
  const results: string[] = [];
  for (const [i, c] of PARK_LADDER.entries()) {
    const play = () => {
      const p = openPark(st, c, 100 + i);
      assert.equal(p.match.players.length, c.sides[0] + c.sides[1] + 2);
      p.match.controlledPlayerId = null;
      for (let n = 0; n < 60 * 330 && p.state === 'juego'; n++) stepPark(p, STILL);
      return p;
    };
    const p = play();
    assert.notEqual(p.state, 'juego', c.id);
    assert.equal(p.match.players.filter((x) => x.sentOff).length, 0);
    if (i < 2) assert.deepEqual(deserialize(serialize(play().match)), deserialize(serialize(p.match)));
    results.push(`${c.id}:${p.state}`);
  }
  assert.ok(results.some((r) => r.endsWith('ganado')) && results.some((r) => r.endsWith('perdido')), results.join());
});
