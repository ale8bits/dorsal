import assert from 'node:assert/strict';
import test from 'node:test';
import { managerSetup } from '../src/app/dt.ts';
import { Game } from '../src/app/game.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { completeWorld } from '../src/engine/career/hydrate.ts';
import { serializeCareer } from '../src/persistence/migrations.ts';

const start = () => {
  const g = new Game({ read: () => null, write: () => true });
  g.startManager(managerSetup({ name: 'Míster', nationId: 'es', style: 'tiki', start: 'reconocido', seed: 7, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: 'eredivisie', clubId: 'pec', jobless: false }));
  return g;
};
const duke = (g: Game) => g.state!.clubs.flatMap((c) => c.squad.filter((q) => q.name === 'Duke Verduin').map((q) => ({ club: c.id, q })));

test('Duke Verduin está en el PEC Zwolle: portero, dorsal 41, y no echa a nadie', () => {
  const g = start();
  assert.equal(duke(g).length, 1);
  const { club, q } = duke(g)[0]!;
  assert.deepEqual([club, q.position, q.jersey, q.birth.year], ['pec', 'POR', 41, 2003]);
  const pec = g.state!.clubs.find((c) => c.id === 'pec')!;
  assert.equal(pec.squad.length, 21);
  assert.equal(new Set(pec.squad.map((x) => x.id)).size, 21);
  assert.ok(g.state!.manager!.deals[q.id]);
});

test('llega una sola vez a las partidas ya empezadas, con contrato, y no vuelve si se fue', () => {
  const g = start();
  const st = g.state!;
  const drop = () => { const pec = st.clubs.find((c) => c.id === 'pec')!; const id = duke(g)[0]!.q.id; pec.squad = pec.squad.filter((q) => q.id !== id); delete st.manager!.deals[id]; delete st.manager!.shape[id]; };
  drop(); delete st.met;
  assert.ok(g.load(serializeCareer(st)));
  assert.equal(duke(g).length, 1);
  const { q } = duke(g)[0]!;
  assert.ok(g.state!.manager!.deals[q.id] && g.state!.manager!.shape[q.id]);
  completeWorld(g.state!, CATALOG);
  assert.equal(duke(g).length, 1);
  const pec = g.state!.clubs.find((c) => c.id === 'pec')!;
  pec.squad = pec.squad.filter((x) => x.id !== q.id);
  completeWorld(g.state!, CATALOG);
  assert.equal(duke(g).length, 0);
});
