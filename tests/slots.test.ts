import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/app/game.ts';
import { pack, unpack } from '../src/persistence/pack.ts';

const LIMIT = 5_000_000;
/** Un almacén como el del navegador: se queja si no cabe. */
const disk = () => {
  const m = new Map<string, string>();
  const size = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return { m, size, read: (k: string) => m.get(k) ?? null, write: (k: string, v: string) => { if (!v) { m.delete(k); return true; } if (size() - (m.get(k)?.length ?? 0) + v.length > LIMIT) return false; m.set(k, v); return true; } };
};
const setup = (name: string, seed: number) => ({ name, nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'betis', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } }) as const;

test('comprimir y descomprimir devuelve exactamente lo mismo', () => {
  for (const t of ['', 'a', 'ñandú 🧤 Šešelj', 'ab'.repeat(50000), JSON.stringify({ a: [1, 2, 3], b: 'ü'.repeat(300) }).repeat(40), Array.from({ length: 5000 }, (_, i) => String.fromCharCode(32 + i * 7919 % 60000)).join('')]) {
    const p = pack(t);
    assert.equal(unpack(p), t);
    assert.ok(![...p].some((c) => c.charCodeAt(0) >= 0xd800 && c.charCodeAt(0) < 0xe000), 'sin medios caracteres');
  }
  assert.equal(unpack('cualquier cosa'), null);
  const cut = pack('una carrera entera, muy larga y sin repetir nada 0123456789');
  assert.equal(unpack(cut.slice(0, -6)), null);
});

test('caben cinco carreras, cada una vuelve igual y la sexta no pisa ninguna', () => {
  const d = disk();
  const g = new Game(d);
  const kept: string[] = [];
  for (let i = 0; i < 5; i++) { assert.ok(g.startNew(setup(`J${i}`, i + 1)), g.message); kept.push(d.m.get('ballszn_fc_career')!); }
  assert.ok(d.size() < LIMIT * 0.6, `ocupan ${d.size()}`);
  assert.equal(g.slots.free(), -1);
  assert.equal(g.startNew(setup('Sobra', 9)), false);
  assert.match(g.message, /cinco/);
  assert.deepEqual(g.slots.list().map((s) => s.card?.name), ['J0', 'J1', 'J2', 'J3', 'J4']);
  for (const n of [2, 0, 4, 1, 3]) { assert.ok(g.slots.open(n)); assert.equal(d.m.get('ballszn_fc_career'), kept[n]); }
  // Otra sesión, mismo disco.
  const again = new Game(d);
  assert.equal(again.slots.active, 3);
  assert.ok(again.openSlot(1));
  assert.equal(again.state!.player.name, 'J1');
  again.dropSlot(1);
  assert.equal(again.state, null);
  assert.equal(again.slots.list()[1]!.busy, false);
  assert.ok(again.hasSave(), 'queda otra a la que volver');
  assert.equal(again.slots.free(), 1);
});

test('una partida de antes de los espacios aparece en el primero; un archivo roto no mueve nada', () => {
  const d = disk();
  new Game(d).start(setup('Vieja', 3));
  d.m.delete('ballszn_fc_career_ranuras');
  const g = new Game(d);
  assert.equal(g.slots.list()[0]!.card?.name, 'Vieja');
  assert.equal(g.bring('{no'), false);
  assert.equal(g.slots.active, 0);
  assert.equal(g.slots.free(), 1);
  const text = d.m.get('ballszn_fc_career')!;
  assert.ok(g.bring(text));
  assert.equal(g.slots.active, 1);
});

test('si no cabe, la carrera en juego se queda como estaba', () => {
  const d = disk();
  const g = new Game(d);
  g.start(setup('Única', 4));
  const before = d.m.get('ballszn_fc_career');
  const write = d.write;
  d.write = (k, v) => (v && k.includes('_r') && !k.endsWith('ranuras') ? false : write(k, v));
  assert.equal(g.startNew(setup('Otra', 5)), false);
  assert.equal(d.m.get('ballszn_fc_career'), before);
  assert.equal(g.slots.active, 0);
});
