import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lifeView } from '../src/app/life.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { SHOP } from '../src/data/shop.ts';
import { ITEMS, lifeOf, liveWeek, shop, upkeep } from '../src/engine/career/life.ts';
import { userSheetPlayer } from '../src/engine/career/squads.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';

const create = () => {
  const st = createCareer(CATALOG, { name: 'P', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed: 4, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st);
  return st;
};
test('comprar cobra una vez, las botas mejoran el partido y la casa vieja se revende', () => {
  const st = create();
  assert.ok(!shop(st, 'casa-1').ok);
  st.player.bank = 1_000_000;
  const before = userSheetPlayer(st).skill.pace;
  assert.ok(shop(st, 'botas-rayo-pro').ok);
  assert.equal(userSheetPlayer(st).skill.pace, before + 4);
  assert.ok(shop(st, 'botas-rayo').ok && shop(st, 'botas-rayo-pro').ok);
  assert.equal(st.player.bank, 1_000_000 - 45_000 - 900);
  st.player.bank = 200_000;
  assert.ok(shop(st, 'casa-1').ok && shop(st, 'casa-2').ok);
  assert.equal(st.player.bank, 200_000 - 9_000 - 140_000 + 5_400);
  assert.deepEqual(lifeOf(st).owned.filter((o) => o.startsWith('casa')), ['casa-2']);
});
test('arruinarse quita personal, coche y casa sin dejar la caja en negativo', () => {
  const st = create();
  st.player.bank = 9_000_000;
  for (const id of ['casa-4', 'coche-5', 'chef', 'fisio']) assert.ok(shop(st, id).ok, id);
  assert.ok(upkeep(st) > 0);
  st.player.bank = 10;
  liveWeek(st, 1);
  assert.ok(st.player.bank >= 0 && Number.isSafeInteger(st.player.bank));
  assert.equal(lifeOf(st).staff.length, 0);
  assert.equal(lifeOf(st).using.coche, undefined);
  for (let i = 0; i < 900; i++) { liveWeek(st, 1); assert.ok(st.player.bank >= 0); }
  assert.equal(lifeOf(st).using.casa, undefined);
});
test('todo lo que se vende tiene nombre', () => {
  assert.deepEqual(Object.keys(ITEMS).sort(), Object.keys(SHOP).sort());
  assert.equal(lifeView(create()).groups.length, 5);
});
