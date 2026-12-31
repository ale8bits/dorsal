import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG } from '../src/data/catalog.ts';
import { badge, badgeIds } from '../src/ui/badge.ts';

test('cada escudo es de un club o selección que existe y se dibuja entero', () => {
  const ids = new Set([...CATALOG.leagues, CATALOG.world, ...Object.values(CATALOG.homes!)].flatMap((l) => l.clubs.map((c) => c.id)).concat(CATALOG.nations.map((n) => `nat-${n.id}`)));
  assert.deepEqual(badgeIds().filter((id) => !ids.has(id)), []);
  for (const id of badgeIds()) assert.ok(!/undefined|NaN|CLIP/.test(badge(id, 'x')!), id);
  for (const n of CATALOG.nations) assert.ok(badge(`nat-${n.id}`, 'x'), `bandera de ${n.name}`);
  for (const l of CATALOG.leagues.filter((x) => x.tier < 4)) for (const c of l.clubs) assert.ok(badge(c.id, 'x'), c.id);
  assert.equal(badge('rmadrid-filial', 'x'), badge('rmadrid', 'x'));
});
