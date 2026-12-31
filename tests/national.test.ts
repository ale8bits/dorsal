import assert from 'node:assert/strict';
import { test } from 'node:test';
import { competitionName } from '../src/app/labels.ts';
import { nationalView } from '../src/app/views.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { acceptOffer } from '../src/engine/career/contracts.ts';
import { advance, leaveMarket, settleMatchday } from '../src/engine/career/matchday.ts';
import { groupTable, isEuropean, nationalOf, openQualifiers, openTournament } from '../src/engine/career/national.ts';
import { closeReview, startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';
import type { CareerState } from '../src/types/index.ts';

const star = (seed: number, level: number): CareerState => {
  const st = createCareer(CATALOG, { name: 'P', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'betis', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  for (const k of Object.keys(st.player.attributes) as (keyof typeof st.player.attributes)[]) st.player.attributes[k] = level;
  startSeason(st);
  advance(st);
  return st;
};
/** Juega temporadas simuladas y mira cada torneo antes de que se borre. */
function play(st: CareerState, seasons: number, look: (st: CareerState) => void): void {
  for (let i = 0, done = 0; done < seasons && i < 900 && st.phase !== 'retirado'; i++) {
    st.pendingDecision = null;
    if (st.story) st.story.moments = [];
    if (st.phase === 'semana') settleMatchday(st, null);
    else if (st.phase === 'informe') advance(st);
    else if (st.phase === 'fin-temporada') { look(st); done++; closeReview(st); } else { const o = st.offers.find((x) => !x.vetoed); if (st.mustSign && o) acceptOffer(st, o.id); leaveMarket(st); }
  }
}
test('clasificación, grupos y eliminatorias completas cada dos años', () => {
  let cups = 0;
  let caps = 0;
  for (const seed of [3, 8, 21]) {
    const st = star(seed, 92);
    play(st, 6, (s) => {
      const list = s.season.fixtures.filter((f) => f.competitionId === 'mundial' || f.competitionId === 'continental');
      const q = s.season.fixtures.filter((f) => f.competitionId === 'clasificacion');
      if ((s.season.year + 1) % 2) { assert.equal(list.length + q.length, 0); return; }
      cups++;
      const world = list[0]!.competitionId === 'mundial';
      assert.equal(q.length, world ? 120 : 60);
      assert.ok(world || [...q, ...list].every((f) => [f.home, f.away].every((id) => isEuropean(id.slice(4)))));
      assert.equal(list.length, world ? 24 + 4 + 2 + 1 : 12 + 2 + 1);
      assert.ok([...q, ...list].every((f) => f.score));
      assert.ok(list.filter((f) => f.group).every((f) => f.penalties === null));
      for (const g of new Set(q.map((f) => f.group!))) assert.ok(groupTable(s, 'clasificacion', g).every((r) => r.played === 5));
      assert.ok(nationalView(s)!.rows.length >= 4);
    });
    caps += nationalOf(st).caps;
    assert.equal(nationalOf(st).caps, st.player.internationalCaps);
  }
  if (process.env.VER) console.log('torneos', cups, 'partidos con la selección en 6 años', caps / 3);
  assert.equal(cups, 9);
  assert.ok(caps / 3 > 12);
});
test('sin nivel no hay convocatoria, pero el torneo se juega', () => {
  const st = star(5, 60);
  let seen = 0;
  play(st, 2, (s) => { seen += s.season.fixtures.filter((f) => f.competitionId === 'mundial' || f.competitionId === 'continental').length; });
  assert.equal(st.player.internationalCaps, 0);
  assert.ok(seen === 15 || seen === 31, String(seen));
});
test('nombres oficiales, y las partidas con 18 selecciones siguen teniendo torneo', () => {
  const st = star(4, 80);
  assert.equal(competitionName(st, 'copa', 'betis'), 'Copa del Rey');
  for (const [year, places] of [[2027, 2], [2029, 2]] as const) {
    const s = structuredClone(st);
    s.season.year = year;
    s.season.fixtures = [];
    openQualifiers(s);
    assert.equal(nationalView(s)!.rows.filter((r) => r.through).length, places);
  }
  assert.equal(competitionName(st, 'copa', 'arsenal'), 'FA Cup');
  assert.equal(competitionName(st, 'continental'), 'Eurocopa (UEFA EURO)');
  for (const [nation, year] of [['es', 2027], ['ar', 2027], ['ar', 2029]] as const) {
    const old = structuredClone(st);
    old.player.nationality = nation;
    old.season.year = year;
    old.season.fixtures = [];
    old.clubs = old.clubs.filter((c) => !CATALOG.nations.slice(18).some((n) => c.id === `nat-${n.id}`));
    openQualifiers(old);
    assert.ok(openTournament(old));
    const cup = old.season.fixtures.filter((f) => f.competitionId !== 'clasificacion');
    assert.equal(cup.length, 12);
    if (nation === 'ar' && year === 2027) assert.ok(cup.every((f) => !isEuropean(f.home.slice(4))));
  }
});
