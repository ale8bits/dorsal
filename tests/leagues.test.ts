import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACADEMY } from '../src/config/academy.ts';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { openMarket } from '../src/engine/career/contracts.ts';
import { completeWorld } from '../src/engine/career/hydrate.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { attributesForOverall } from '../src/engine/career/rating.ts';
import { clubOf, createCareer } from '../src/engine/career/world.ts';
import type { CareerState } from '../src/types/index.ts';

const born = (nationId: string, seed = 5): CareerState => createCareer(CATALOG, { name: 'P', nationId, archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
const S = BALANCE_CONFIG.season;

test('nazcas donde nazcas, las ligas importantes están completas y sin clubes repetidos', () => {
  for (const nation of ['es', 'pe', 'br', 'do']) {
    const st = born(nation);
    for (const id of ['laliga', 'premier', 'bundesliga', 'seriea', 'eredivisie', 'liga-fr', 'liga-pt', 'liga-ar', 'liga-br', 'liga-mx', 'liga-us', 'liga-tr', 'liga-sa', ...Object.keys(S.promotions)]) assert.equal(st.clubs.filter((c) => c.competitionId === id).length, S.clubsPerLeague, `${nation}: ${id}`);
    assert.equal(new Set(st.clubs.map((c) => c.id)).size, st.clubs.length);
    assert.equal(st.european.length, 16);
    assert.deepEqual([st.europeMinor!.uel.length, st.europeMinor!.uecl.length], [8, 8]);
  }
});

test('cada segunda queda por debajo de su primera', () => {
  const st = born('es');
  const mean = (id: string) => { const list = st.clubs.filter((c) => c.competitionId === id); return list.reduce((n, c) => n + c.ovr, 0) / list.length; };
  for (const [low, high] of Object.entries(S.promotions)) assert.ok(mean(high) - mean(low) > 4, `${low} ${mean(low)} · ${high} ${mean(high)}`);
});

test('una partida de antes recibe las ligas nuevas a mitad de curso', () => {
  const st = born('es');
  const extra = new Set(CATALOG.majors!.map((id) => CATALOG.homes![id]!.id));
  st.clubs = st.clubs.filter((c) => !extra.has(c.competitionId));
  startSeason(st);
  completeWorld(st, CATALOG);
  for (const id of extra) assert.equal(st.clubs.filter((c) => c.competitionId === id).length, 10, id);
  const size = st.clubs.length;
  completeWorld(st, CATALOG);
  assert.equal(st.clubs.length, size, 'cargar dos veces no repite nada');
});

test('los filiales solo te llaman en países con cantera de verdad', () => {
  for (const nation of ['co', 'pe', 'us', 'es']) for (let seed = 1; seed < 6; seed++) {
    const st = born(nation, seed);
    startSeason(st);
    st.date = { year: st.player.birth.year + 16, week: 31 };
    st.player.attributes = attributesForOverall('DC', 60);
    openMarket(st, 'verano');
    for (const o of st.offers.filter((x) => x.type === 'cantera')) assert.ok(ACADEMY.countries.includes(clubOf(st, o.fromClubId).identity.country));
    assert.ok(st.offers.length > 0 || !st.mustSign, `${nation}: nadie se queda sin salida`);
  }
});
