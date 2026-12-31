import assert from 'node:assert/strict';
import { test } from 'node:test';
import { heirDraft, museumView, shadowView } from '../src/app/museum.ts';
import type { Game } from '../src/app/game.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { ACHIEVEMENTS, CLUB_RECORDS, NATION_RECORDS } from '../src/data/records.ts';
import { legacyOf, tally } from '../src/engine/career/legacy.ts';
import { retire } from '../src/engine/career/season.ts';
import { loadCareer } from '../src/persistence/migrations.ts';
import { newGame } from './game.ts';

function career(g: Game, until: number): void {
  const st = g.state!;
  for (let i = 0; i < 3000 && st.phase !== 'retirado' && st.season.year < until; i++) {
    st.story!.moments = [];
    if (st.pendingDecision) g.decide(0);
    else if (st.phase === 'semana') g.skip(5);
    else if (st.phase === 'mercado' && st.offers.some((o) => !o.vetoed)) g.accept(st.offers.find((o) => !o.vetoed)!.id);
    else g.next();
  }
}
test('récords y logros hablan de clubes, países y contadores que existen', () => {
  const clubs = new Set(CATALOG.leagues.flatMap((l) => l.clubs.map((c) => c.id)));
  const nations = new Set(CATALOG.nations.map((n) => n.id));
  assert.deepEqual(Object.keys(CLUB_RECORDS).filter((k) => !clubs.has(k)), []);
  assert.deepEqual(Object.keys(NATION_RECORDS).filter((k) => !nations.has(k)), []);
  const keys = tally(newGame().state!);
  assert.deepEqual(ACHIEVEMENTS.filter((a) => !(a.key in keys)).map((a) => a.id), []);
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, ACHIEVEMENTS.length);
});
test('batir el récord del club da escena y queda para siempre', () => {
  const g = newGame(5, 'betis');
  const st = g.state!;
  CLUB_RECORDS.betis = { name: 'Prueba', goals: 1 };
  st.player.season.goals = 50; st.player.career.goals = 50;
  g.simulate();
  delete CLUB_RECORDS.betis;
  assert.ok(legacyOf(st).broken.includes('club:betis'));
  assert.ok(st.story!.moments.some((m) => m.type === 'record'));
  assert.ok(legacyOf(st).done.some((d) => d.id === 'gol-1') && !legacyOf(st).done.some((d) => d.id === 'gol-100'));
});
test('dos generaciones: el mundo sigue, el hijo hereda y la partida se guarda', () => {
  const g = newGame(11);
  career(g, 2047);
  let st = g.state!;
  if (st.phase !== 'retirado') { st.phase = 'mercado'; assert.ok(retire(st, 'voluntario')); }
  const before = museumView(st);
  if (process.env.VER) console.log(st.player.peakOvr, st.retirement!.legacyScore, before.done, before.shirts.map((s) => [s.club.name, s.appearances, s.goals, s.fame]), before.records.map((r) => [r.club.name, r.mine, r.goals]), before.achievements.filter((a) => a.year).map((a) => a.name));
  const year = st.date.year;
  const { surname, skin, hair, hairColor, archetype, position, jersey, nationId } = heirDraft(st, 'hija');
  assert.ok(g.startHeir({ name: `Alma ${surname}`, nationId, archetype, position, jersey, seed: 77, clubId: 'barrio-norte', aliases: false, look: { skin, hair, hairColor, boots: 0 } }, 'hija'));
  st = g.state!;
  assert.ok(st.season.year > year - 1 && st.season.year < year + 8, `${year} → ${st.season.year}`);
  assert.equal(st.season.year - st.player.birth.year, 15);
  assert.equal(st.lineage!.ancestors.length, 1);
  assert.equal(st.history.length + st.honours.length, 0);
  assert.equal(st.clubs.filter((c) => c.squad.some((q) => q.id === 'nemesis')).length, 1);
  assert.ok(st.clubs.every((c) => c.squad.length >= 16), 'plantillas llenas');
  assert.equal(shadowView(st)!.name, 'Leo Prueba');
  const loaded = loadCareer(JSON.stringify(st));
  assert.ok(loaded.ok && loaded.state.lineage!.child === 'hija');
  career(g, st.season.year + 6);
  assert.ok(st.player.career.appearances > 40);
});
