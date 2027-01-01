import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG } from '../src/data/catalog.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { amount, purseOf, spent } from '../src/app/purse.ts';
import { characterOf, knownCount, topTrait } from '../src/engine/career/character.ts';
import { QUESTIONS_MORE } from '../src/data/press-more.ts';
import { questionOf } from '../src/data/press.ts';
import { TALKS } from '../src/data/talks.ts';

const man = (name: string, ovr = 88) => ({ id: name, name, ovr, potential: ovr, position: 'DC', jersey: 9, birth: { year: 1998, week: 3 } }) as never;
test('los conocidos tienen carácter propio, siempre el mismo y entre 0 y 100', () => {
  assert.ok(knownCount() >= 500, String(knownCount()));
  const now = { year: 2026, week: 30 };
  for (const name of ['Kylian Mbappé', 'Lionel Messi', 'Nadie Conocido']) {
    const c = characterOf(man(name), now);
    assert.deepEqual(c, characterOf(man(name), now));
    const values = JSON.stringify(c).match(/-?\d+(\.\d+)?/g)!.map(Number);
    assert.ok(values.length >= 7 && values.every((v) => v >= 0 && v <= 100), JSON.stringify(c));
    assert.ok(topTrait(c));
  }
});
test('cada tema de prensa se pregunta de varias formas y las respuestas no se repiten', () => {
  const asks = new Set<string>();
  for (const [id, list] of Object.entries(QUESTIONS_MORE)) {
    assert.ok(list.length >= 4, id);
    for (let n = 0; n <= list.length; n++) { const q = questionOf({ id: id as never, n }); assert.ok(!asks.has(q.ask), q.ask); asks.add(q.ask); assert.equal(new Set(Object.values(q.say)).size, 3, q.ask); }
  }
  assert.ok(asks.size >= 95, String(asks.size));
  assert.equal(new Set(TALKS.map((t) => t.id)).size, TALKS.length);
});
test('la cartera: lo gastado es la diferencia, y pasar los días no es gastar', () => {
  const st = createCareer(CATALOG, { name: 'P', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed: 4, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  st.player.bank = 5000;
  const before = purseOf(st);
  assert.equal(spent(before, st, 'buy'), null);
  st.player.bank = 3800;
  const s = spent(before, st, 'buy');
  assert.ok(s && s.kind === 'dinero' && s.from === 5000 && s.to === 3800, JSON.stringify(s));
  assert.match(amount('dinero', s.to), /3\.?800/);
  assert.equal(spent(before, st, 'next'), null);
});
