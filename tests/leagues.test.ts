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
const SIZE: Record<string, number> = { laliga: 20, premier: 20, seriea: 20, bundesliga: 18, 'liga-fr': 18, eredivisie: 18, 'liga-ar': 20, 'liga-br': 20, 'liga-pe': 18, 'liga-co': 20, 'liga-cl': 16, 'liga-uy': 16, 'liga-ec': 16, 'liga-py': 12, 'liga-ve': 14 };

test('nazcas donde nazcas, las ligas importantes están completas y sin clubes repetidos', () => {
  for (const nation of ['es', 'pe', 'br', 'do']) {
    const st = born(nation);
    for (const id of ['laliga', 'premier', 'bundesliga', 'seriea', 'eredivisie', 'liga-fr', 'liga-pt', 'liga-ar', 'liga-br', 'liga-mx', 'liga-us', 'liga-tr', 'liga-sa', ...Object.keys(S.promotions)]) assert.equal(st.clubs.filter((c) => c.competitionId === id).length, SIZE[id] ?? 10, `${nation}: ${id}`);
    assert.equal(new Set(st.clubs.map((c) => c.id)).size, st.clubs.length);
    assert.equal(st.european.length, 36);
    assert.equal(new Set([...st.european, ...st.europeMinor!.uel, ...st.europeMinor!.uecl]).size, 84);
    assert.deepEqual([st.europeMinor!.uel.length, st.europeMinor!.uecl.length], [24, 24]);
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
  const here = (ids: string[]) => ids.filter((id) => st.clubs.some((c) => c.id === id));
  st.european = here(st.european);
  st.europeMinor = { uel: here(st.europeMinor!.uel), uecl: here(st.europeMinor!.uecl) };
  startSeason(st);
  completeWorld(st, CATALOG);
  for (const id of extra) assert.equal(st.clubs.filter((c) => c.competitionId === id).length, SIZE[id] ?? 10, id);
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

test('en Sudamérica, cada liga llega con todos sus clubes, y a la Liga 1 no le falta ninguno', () => {
  for (const nation of ['pe', 'co', 'cl', 'uy', 'ec', 'py', 've']) {
    const st = born(nation);
    const clubs = st.clubs.filter((c) => c.competitionId === `liga-${nation}`);
    assert.equal(clubs.length, SIZE[`liga-${nation}`], nation);
    // Plantilla de verdad, no inventada: casi todos tienen su lista.
    assert.ok(clubs.filter((c) => (CATALOG.rosters[c.id]?.players.length ?? 0) >= 11).length >= clubs.length * 0.8, nation);
  }
});

test('una vuelta entera en las ligas de 20, nadie juega dos veces la misma fecha', () => {
  const st = born('pe');
  startSeason(st);
  const slots = st.season.slots.filter((s) => s.kind === 'L').length;
  for (const id of new Set(st.season.fixtures.map((f) => f.competitionId))) if (id in SIZE) {
    const list = st.season.fixtures.filter((f) => f.competitionId === id);
    for (let r = 1; r <= slots; r++) {
      const day = list.filter((f) => f.round === r).flatMap((f) => [f.home, f.away]);
      assert.equal(day.length, SIZE[id], `${id} ${r}`);
      assert.equal(new Set(day).size, day.length);
    }
    const home = new Map<string, number>();
    for (const f of list) home.set(f.home, (home.get(f.home) ?? 0) + 1);
    assert.ok([...home.values()].every((n) => n >= 8 && n <= 11), `${id}: ${[...home.values()]}`);
  }
});
