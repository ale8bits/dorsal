import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clubWorldView, cupsView, tableView } from '../src/app/views.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { acceptOffer } from '../src/engine/career/contracts.ts';
import { completeWorld } from '../src/engine/career/hydrate.ts';
import { advance, leaveMarket, settleMatchday } from '../src/engine/career/matchday.ts';
import { closeReview, startSeason } from '../src/engine/career/season.ts';
import { createCareer, inLeague } from '../src/engine/career/world.ts';
import type { CareerState } from '../src/types/index.ts';

const career = (seed: number, clubId: string, level = 90): CareerState => {
  const st = createCareer(CATALOG, { name: 'P', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  for (const k of Object.keys(st.player.attributes) as (keyof typeof st.player.attributes)[]) st.player.attributes[k] = level;
  startSeason(st);
  advance(st);
  return st;
};
function play(st: CareerState, seasons: number, look: (st: CareerState) => void, each?: (st: CareerState) => void): void {
  for (let i = 0, done = 0; done < seasons && i < 900 && st.phase !== 'retirado'; i++) {
    st.pendingDecision = null;
    if (st.story) st.story.moments = [];
    if (st.phase === 'semana') { each?.(st); settleMatchday(st, null); } else if (st.phase === 'informe') advance(st);
    else if (st.phase === 'fin-temporada') { look(st); done++; closeReview(st); } else { const o = st.offers.find((x) => !x.vetoed); if (st.mustSign && o) acceptOffer(st, o.id); leaveMarket(st); }
  }
}
const of = (st: CareerState, id: string) => st.season.fixtures.filter((f) => f.competitionId === id);

test('tres copas europeas completas cada curso, sin clubes repetidos', () => {
  const st = career(7, 'sevilla');
  play(st, 5, (s) => {
    assert.equal(of(s, 'europa').length, 15);
    for (const id of ['uel', 'uecl']) {
      assert.equal(of(s, id).length, 7, id);
      assert.deepEqual([...new Set(of(s, id).map((f) => f.round))], [2, 3, 4]);
    }
    assert.ok(['europa', 'uel', 'uecl'].every((id) => of(s, id).every((f) => f.score)));
    const all = [...of(s, 'europa').filter((f) => f.round === 1), ...of(s, 'uel').filter((f) => f.round === 2), ...of(s, 'uecl').filter((f) => f.round === 2)].flatMap((f) => [f.home, f.away]);
    assert.equal(all.length, 32);
    assert.equal(new Set(all).size, 32);
  });
});

test('Mundial de Clubes cada cuatro veranos, con 16 equipos y sin tocar las ligas', () => {
  const years: number[] = [];
  let mine = 0;
  for (const seed of [2, 9]) {
    const st = career(seed, 'rmadrid', 95);
    play(st, 8, (s) => {
      const list = of(s, 'clubes');
      assert.equal(of(s, 'mundo').length, 0);
      if (!list.length) { assert.notEqual((s.season.year + 1) % 4, 1); return; }
      years.push(s.season.year + 1);
      assert.equal(list.filter((f) => f.group).length, 24);
      assert.equal(list.length, 24 + 4 + 2 + 1);
      assert.ok(list.every((f) => f.score && (!f.group || f.penalties === null)));
      const teams = [...new Set(list.flatMap((f) => [f.home, f.away]))].map((id) => s.clubs.find((c) => c.id === id)!);
      assert.equal(teams.length, 16);
      assert.equal(teams.filter((c) => c.competitionId === 'mundo' || c.world || ['liga-ar', 'liga-br', 'liga-ar2', 'liga-br2', 'sudamerica'].includes(c.competitionId)).length, 8);
      assert.ok(cupsView(s).some((c) => c.name === 'Copa Mundial de Clubes de la FIFA'));
      if (clubWorldView(s)) { mine++; assert.equal(clubWorldView(s)!.rows.filter((r) => r.through).length, 2); }
    });
    assert.ok(inLeague(st.clubs.find((c) => c.id === st.player.clubId)!));
  }
  assert.deepEqual(years, [2029, 2033, 2029, 2033]);
  assert.ok(mine > 0, 'el Madrid llega alguna vez');
});

test('ganar cada torneo nuevo da su título, y solo ese', () => {
  for (const [id, type, kind] of [['uel', 'europa-league', 'E'], ['uecl', 'conference', 'E'], ['clubes', 'mundial-clubes', 'W']] as const) {
    const st = career(5, 'sevilla');
    const round = kind === 'E' ? 4 : 6;
    // La final: tu club, imbatible, contra otro.
    st.season.fixtures = [{ competitionId: id, round, home: 'sevilla', away: 'huesca', score: null, penalties: null }, { competitionId: 'europa', round, home: 'betis', away: 'barca', score: null, penalties: null }];
    st.season.slots = [{ kind, round }];
    st.season.cursor = 0;
    st.player.injury = null;
    for (let i = 0; i < 40 && !st.honours.length; i++) {
      st.season.cursor = 0;
      st.season.fixtures[0]!.score = null;
      st.season.fixtures[0]!.penalties = null;
      settleMatchday(st, null);
    }
    assert.deepEqual(st.honours.map((h) => [h.type, h.competitionId, h.clubId]), [[type, id, 'sevilla']]);
  }
});

test('una partida sin las competiciones nuevas las recibe al cargar', () => {
  const st = career(3, 'betis');
  const total = st.clubs.length;
  st.clubs = st.clubs.filter((c) => (inLeague(c) && c.id !== 'miami') || ['nat-es', 'nat-ar'].includes(c.id));
  delete st.europeMinor;
  st.season.fixtures = st.season.fixtures.filter((f) => f.competitionId !== 'uel' && f.competitionId !== 'uecl');
  st.date.year += 5;
  completeWorld(st, CATALOG);
  assert.equal(st.clubs.length, total);
  assert.equal(st.clubs.find((c) => c.id === 'miami')!.squad.find((q) => q.name === 'Lionel Messi')!.birth.year, 1992);
  completeWorld(st, CATALOG);
  assert.equal(st.clubs.length, total);
  play(st, 1, () => {});
  assert.equal(st.europeMinor!.uel.length + st.europeMinor!.uecl.length, 16);
  assert.deepEqual(new Set(tableView(career(1, 'betis')).rows.map((r) => r.zone)), new Set(['euro', 'uel', 'uecl', '']));
});
