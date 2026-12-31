import test from 'node:test';
import assert from 'node:assert/strict';
import { ACADEMY } from '../src/config/academy.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { competitionName } from '../src/app/labels.ts';
import { ARCHIVE, closeAcademy, missing, openAcademy, parentOf } from '../src/engine/career/academy.ts';
import { acceptOffer, openMarket } from '../src/engine/career/contracts.ts';
import { completeWorld } from '../src/engine/career/hydrate.ts';
import { computeStatus } from '../src/engine/career/squads.ts';
import { attributesForOverall } from '../src/engine/career/rating.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { clubOf, createCareer, userOvr } from '../src/engine/career/world.ts';
import type { CareerState } from '../src/types/index.ts';

function kid(ovr = 60, age = 16, nationId = 'es'): CareerState {
  const st = createCareer(CATALOG, { name: 'P', nationId, archetype: 'DC', position: 'DC', jersey: 9, seed: 77, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st);
  st.date = { year: st.player.birth.year + age, week: 31 };
  st.player.attributes = attributesForOverall('DC', ovr);
  st.player.potential = 80;
  return st;
}
const join = (st: CareerState) => { openMarket(st, 'verano'); const o = st.offers.find((x) => x.type === 'cantera')!; assert.ok(acceptOffer(st, o.id).ok); startSeason(st); };

test('a los 16 eliges: la cantera de un club mejor o uno pequeño donde juegas ya', () => {
  const st = kid();
  openMarket(st, 'verano');
  const academy = st.offers.find((o) => o.type === 'cantera')!;
  const small = st.offers.find((o) => o.type === 'libre')!;
  assert.ok(clubOf(st, academy.fromClubId).ovr >= userOvr(st) + ACADEMY.above[0]);
  assert.equal(st.mustSign, false, 'nadie te obliga');
  assert.ok(acceptOffer(st, small.id).ok);
  assert.ok(['rotacion', 'titular', 'estrella'].includes(computeStatus(st)));
  assert.equal(parentOf(st), null);
});

const league = (st: CareerState) => st.clubs.filter((c) => c.competitionId === clubOf(st, st.player.clubId).competitionId);

test('en España y Portugal el filial juega mezclado con clubes normales, y sin copa', () => {
  for (const [nation, name] of [['es', 'Primera Federación'], ['pt', 'Liga Portugal 2']] as const) {
    const st = kid(60, 16, nation);
    join(st);
    const country = clubOf(st, st.player.clubId).identity.country;
    if (country !== nation.toUpperCase()) continue;
    const rivals = league(st);
    assert.equal(rivals.length, ACADEMY.size);
    assert.equal(rivals.filter((c) => c.parentId).length, 4);
    assert.equal(rivals.filter((c) => c.lower).length, 6);
    assert.equal(competitionName(st, clubOf(st, st.player.clubId).competitionId), name);
    assert.equal(st.season.fixtures.filter((f) => f.competitionId === 'copa').length, 0);
    assert.equal(st.contract.weeklyWage, ACADEMY.wage);
    startSeason(st);
    assert.equal(league(st).length, ACADEMY.size, 'el segundo curso no repite clubes');
  }
});

test('todas las ligas de filiales tienen diez equipos distintos, y donde es solo de filiales hay copa', () => {
  for (const nation of CATALOG.nations.map((n) => n.id)) {
    const st = kid(60, 16, nation);
    for (const parent of st.clubs.filter((c) => c.tier !== 5 && c.identity.country === nation.toUpperCase() && !['seleccion', 'mundo'].includes(c.competitionId))) {
      const own = openAcademy(st, parent);
      const rivals = st.clubs.filter((c) => c.competitionId === own.competitionId);
      assert.equal(rivals.length, ACADEMY.size, `${parent.id}: ${rivals.length}`);
      assert.equal(new Set(rivals.map((c) => c.identity.name)).size, ACADEMY.size);
      assert.ok(rivals.every((c) => c.squad.length >= 18 && /^#[0-9a-f]{6}$/.test(c.identity.primaryColor)));
      assert.ok(!st.clubs.some((c) => !c.lower && c.competitionId !== own.competitionId && rivals.some((r) => r.lower && r.identity.name === c.identity.name)), 'un rival repetido');
    }
  }
});

test('si das el nivel te suben en invierno, y la liga de filiales se archiva al acabar', () => {
  const st = kid();
  join(st);
  const parent = parentOf(st)!;
  st.player.attributes = attributesForOverall('DC', parent.ovr - 6);
  st.date = { year: st.date.year + 1, week: 2 };
  openMarket(st, 'invierno');
  assert.deepEqual(st.offers.map((o) => o.type), ['ascenso']);
  const exits = st.memory?.exits.length ?? 0;
  assert.ok(acceptOffer(st, st.offers[0]!.id).ok);
  assert.equal(st.player.clubId, parent.id);
  assert.notEqual(computeStatus(st), 'suplente');
  assert.equal(st.contract.kind, 'profesional');
  assert.equal(st.memory?.exits.length ?? 0, exits, 'subir no es marcharse');
  closeAcademy(st);
  assert.ok(st.clubs.filter((c) => c.parentId || c.lower).every((c) => c.competitionId === ARCHIVE));
});

test('sin nivel no hay ascenso; al acabar el contrato te buscas otro club', () => {
  const st = kid();
  join(st);
  st.player.attributes = attributesForOverall('DC', 52);
  openMarket(st, 'invierno');
  assert.equal(st.offers.length, 0);
  st.date = { year: st.contract.end.year, week: 26 };
  openMarket(st, 'verano');
  assert.equal(st.mustSign, true);
  assert.ok(st.offers.length > 0 && st.offers.every((o) => o.type !== 'cantera' && !clubOf(st, o.fromClubId).parentId));
});

test('una partida guardada en el filial se recupera igual, y los filiales no se duplican', () => {
  const st = kid();
  join(st);
  const parent = parentOf(st)!;
  const copy = structuredClone(st);
  completeWorld(copy, CATALOG);
  assert.equal(copy.clubs.length, st.clubs.length);
  assert.equal(parentOf(copy)?.id, parent.id);
  openAcademy(copy, clubOf(copy, parent.id));
  assert.equal(copy.clubs.length, st.clubs.length);
});
