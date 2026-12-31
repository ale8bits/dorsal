import assert from 'node:assert/strict';
import test from 'node:test';
import { hallView } from '../src/app/hall.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';

test('el museo junta las copas repetidas, reparte las piezas y nunca está vacío', () => {
  const st = createCareer(CATALOG, { name: 'Leo', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed: 3, clubId: 'rmadrid', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st);
  assert.equal(hallView(st).pieces[0]!.kind, 'vacio');
  for (const year of [2030, 2031, 2033]) st.honours.push({ type: 'continental', competitionId: 'europa', year, clubId: 'rmadrid' });
  st.honours.push({ type: 'seleccion', competitionId: 'mundial', year: 2034, clubId: 'nat-es' }, { type: 'balon-de-oro', competitionId: null, clubId: null, year: 2033 });
  const h = hallView(st);
  const cups = h.pieces.filter((p) => p.kind === 'copa');
  assert.deepEqual(cups.map((c) => [c.trophy, c.count]), [['europa', 3], ['mundial', 1]]);
  assert.ok(h.pieces.some((p) => p.kind === 'premio' && p.award === 'oro'));
  for (let i = 1; i < h.pieces.length; i++) assert.ok(h.pieces[i]!.x - h.pieces[i - 1]!.x >= 3);
  assert.ok(h.length > h.pieces.at(-1)!.x);
});
