import assert from 'node:assert/strict';
import { test } from 'node:test';
import { socialView } from '../src/app/social.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { publish, reactToMatch, socialOf } from '../src/engine/career/social.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';
import type { PostKind } from '../src/types/index.ts';

const create = (seed = 4) => {
  const st = createCareer(CATALOG, { name: 'Leo Prueba', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st);
  return st;
};
const perf = (rating: number, goals = 0) => ({ score: [1, 0] as [number, number], minutes: 90, goals, assists: 0, rating, yellow: false, red: false, injured: false, energy: 60, cleanSheet: false });

test('jugar bien suma seguidores según la fama, y el muro siempre tiene texto', () => {
  const rows = [5, 40, 80].map((fame) => {
    const st = create();
    st.player.reputation = fame;
    for (let i = 0; i < 90; i++) reactToMatch(st, perf(7.2, i % 2), 1);
    const v = socialView(st);
    assert.ok(v.feed.length > 0 && v.feed.every((r) => r.text && !/\{|undefined/.test(r.text)));
    return socialOf(st).followers;
  });
  if (process.env.VER) console.log(rows.join(' → '));
  assert.ok(rows[0]! < rows[1]! && rows[1]! < rows[2]! && rows[2]! > 1e6 && rows[2]! < 1e8);
  const st = create();
  reactToMatch(st, perf(8), 1);
  const good = socialOf(st).change;
  reactToMatch(st, perf(4.5), -1);
  assert.ok(good > socialOf(st).change);
});
test('una publicación por fecha; picar puede salir bien o mal y el ruido echa patrocinadores', () => {
  const st = create();
  assert.ok(publish(st, 'grada').ok);
  assert.ok(!publish(st, 'humilde').ok);
  let bad = 0;
  let lost = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const s = create(seed);
    s.player.sponsors = [{ id: 'a', brand: 'X', pay: 10 }];
    for (let i = 0; i < 6; i++) { reactToMatch(s, perf(6.5), 0); publish(s, 'pique'); if (socialOf(s).feed[0]!.id === 'pique-mal') bad++; }
    if (!s.player.sponsors.length) lost++;
  }
  assert.ok(bad > 90 && bad < 300, `${bad}`);
  assert.ok(lost > 10, `${lost}`);
});
test('todas las publicaciones mantienen los límites y el anuncio paga', () => {
  for (const kind of ['humilde', 'grada', 'pique', 'anuncio'] as PostKind[]) {
    const st = create();
    const bank = st.player.bank;
    publish(st, kind);
    assert.equal(st.player.bank > bank, kind === 'anuncio');
    assert.ok(Object.values(st.player.relationships).every((v) => v >= 0 && v <= 100));
    assert.ok(socialOf(st).followers > 0 && Number.isInteger(socialOf(st).followers));
  }
});
