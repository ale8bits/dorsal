import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCE_CONFIG as B } from '../src/config/balance.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { season } from './league.ts';

test('los estilos se notan en dónde defienden y cuánto tocan', () => {
  const out = Object.fromEntries((['presion', 'cierre', 'posesion', 'directo', 'contra'] as const).map((s) => [s, season(8, 0, s)]));
  if (process.env.VER) console.log(JSON.stringify(out));
  assert.ok(out.presion!.line > out.cierre!.line + 4);
  for (const r of Object.values(out)) assert.ok(r.gf + r.ga > 0.8 && r.gf + r.ga < 6);
});
test('los estilos conocidos son de clubes que existen', () => {
  const ids = new Set([...CATALOG.leagues.flatMap((l) => l.clubs.map((c) => c.id)), ...CATALOG.world.clubs.map((c) => c.id), ...CATALOG.nations.map((n) => `nat-${n.id}`)]);
  assert.deepEqual(Object.keys(B.knownStyles).filter((k) => !ids.has(k)), []);
});
