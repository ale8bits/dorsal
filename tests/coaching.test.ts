import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG } from '../src/data/catalog.ts';
import { performanceOf, prepareMatch, simulatePerformance } from '../src/engine/career/matchday.ts';
import { nextUserFixture } from '../src/engine/career/schedule.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { aiSubstitutions } from '../src/engine/match/bench.ts';
import { minuteOf } from '../src/engine/match/kicks.ts';
import type { AttributeKey, MatchState } from '../src/types/index.ts';

function setup(position: 'DC' | 'POR' = 'DC', seed = 3) {
  const st = createCareer(CATALOG, { name: 'Prueba', nationId: 'es', archetype: position, position, jersey: 33, seed, look: { skin: 1, hair: 1, hairColor: 1, boots: 1 }, clubId: 'betis', aliases: false });
  for (const k of Object.keys(st.player.attributes) as AttributeKey[]) st.player.attributes[k] = 84;
  startSeason(st);
  st.player.squadStatus = 'titular';
  const m = prepareMatch(st, 90)!;
  m.coach = { trust: 50, restAt: null };
  return { st, m };
}
const at = (m: MatchState, minute: number) => { m.half = 2; m.clock = (minute - 45) / 45 * m.halfSeconds; assert.ok(Math.abs(minuteOf(m) - minute) <= 1); aiSubstitutions(m); };
const user = (m: MatchState) => m.players.find((p) => p.id === 'user');

test('jugando mal, el DT avisa y luego te cambia; si mejoras, sigues', () => {
  const { m } = setup();
  user(m)!.rating = 4.5;
  at(m, 60);
  assert.equal(m.coach!.warned?.why, 'nota');
  assert.ok(user(m));
  at(m, 70);
  assert.equal(user(m), undefined);
  const p = performanceOf(m, 'user');
  assert.equal(p.hook, 'nota');
  assert.ok(p.minutes >= 69 && p.minutes <= 71);
  const other = setup().m;
  user(other)!.rating = 4.5;
  at(other, 60);
  user(other)!.rating = 7;
  at(other, 70);
  assert.ok(user(other));
  assert.equal(other.coach!.warned, undefined);
});
test('fundido también te cambia; rotar no lo hace si vais perdiendo', () => {
  const { m } = setup();
  user(m)!.energy = 5;
  at(m, 64); at(m, 74);
  assert.equal(performanceOf(m, 'user').hook, 'cansancio');
  const { m: r } = setup();
  const mine = user(r)!.side;
  r.coach!.restAt = 70;
  r.teams[mine === 'local' ? 'visitante' : 'local'].goals = 1;
  at(r, 75);
  assert.ok(user(r));
  r.teams[mine].goals = 1;
  at(r, 80);
  assert.equal(performanceOf(r, 'user').hook, 'rotacion');
});
test('al portero no se le cambia', () => {
  const { m } = setup('POR');
  user(m)!.rating = 3;
  user(m)!.energy = 0;
  at(m, 62); at(m, 80);
  assert.ok(user(m));
});
test('simulando, el cambio tiene motivo y pasa de vez en cuando', () => {
  const { st } = setup();
  const f = nextUserFixture(st)!;
  const list = Array.from({ length: 300 }, () => simulatePerformance(st, f));
  const off = list.filter((p) => p.minutes < 90);
  assert.ok(off.every((p) => p.hook));
  assert.ok(off.length > 15 && off.length < 120, `${off.length} de 300`);
});
