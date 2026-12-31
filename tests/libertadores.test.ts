import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cupsView, tableView } from '../src/app/views.ts';
import { titleScript } from '../src/app/titles.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { completeWorld } from '../src/engine/career/hydrate.ts';
import { GUESTS } from '../src/engine/career/libertadores.ts';
import { settleMatchday } from '../src/engine/career/matchday.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { createCareer, inLeague } from '../src/engine/career/world.ts';
import type { CareerState } from '../src/types/index.ts';

function career(nationId: string, clubId: string, seed = 4): CareerState {
  const st = createCareer(CATALOG, { name: 'Prueba', nationId, archetype: 'DC', position: 'DC', jersey: 9, seed, look: { skin: 1, hair: 1, hairColor: 1, boots: 1 }, clubId, aliases: false });
  const home = st.clubs.find((c) => c.id === clubId)!;
  if (home.tier !== 5) { st.contract.end = { year: 2040, week: 26 }; }
  startSeason(st);
  return st;
}
const cup = (st: CareerState) => st.season.fixtures.filter((f) => f.competitionId === 'libertadores');
const country = (st: CareerState, id: string) => st.clubs.find((c) => c.id === id)!.identity.country;

test('la Libertadores tiene 32 clubes en ocho grupos, con más plazas para las ligas que se juegan', () => {
  for (const [nation, club, lands] of [['pe', 'pe-alianza-lima', ['PE', 'BR']], ['br', 'flamengo', ['BR', 'AR']], ['co', 'co-millonarios', ['CO', 'BR']], ['mx', 'mx-toluca', ['BR']]] as const) {
    const st = career(nation, club);
    const ids = cup(st).flatMap((f) => [f.home, f.away]);
    assert.equal(new Set(ids).size, 32, nation);
    assert.equal(cup(st).length, 96);
    assert.equal(new Set(cup(st).map((f) => f.group)).size, 8);
    const from = [...new Set(ids)].map((id) => country(st, id));
    assert.equal(new Set(from).size, 9, `${nation}: los nueve países`);
    for (const land of lands) assert.equal(from.filter((c) => c === land).length >= 3, true, `${nation}: ${land}`);
    // Los invitados no juegan liga.
    assert.ok(st.clubs.filter((c) => c.competitionId === GUESTS).every((c) => !inLeague(c) && c.squad.length === 20));
    assert.ok(!st.season.fixtures.some((f) => f.competitionId === GUESTS));
  }
});

test('también se juega si naciste en Europa, y sin tu club', () => {
  const st = career('es', 'sevilla');
  const ids = cup(st).flatMap((f) => [f.home, f.away]);
  assert.equal(new Set(ids).size, 32);
  assert.ok(!ids.includes('sevilla'));
});

test('se juega entera, la tabla marca los puestos y clasifican los cuatro primeros', () => {
  const st = career('pe', 'pe-alianza-lima');
  assert.equal((tableView(st) as { south: boolean }).south, true);
  assert.equal(tableView(st).rows.filter((r) => r.zone === 'euro').length, 4);
  while (st.phase !== 'fin-temporada') { st.pendingDecision = null; st.phase = 'semana'; settleMatchday(st, null); if (st.season.cursor >= st.season.slots.length) break; }
  assert.equal(cup(st).length, 96 + 15);
  assert.ok(cup(st).every((f) => f.score));
  assert.ok(cupsView(st).some((c) => c.name === 'CONMEBOL Libertadores'));
});

test('ganarla da su título y su celebración', () => {
  const st = career('pe', 'pe-alianza-lima');
  st.season.fixtures = [{ competitionId: 'libertadores', round: 11, home: 'pe-alianza-lima', away: 'river', score: null, penalties: null }];
  st.season.slots = [{ kind: 'E', round: 11 }, { kind: 'L', round: 1 }];
  st.season.cursor = 0;
  st.clubs.find((c) => c.id === 'river')!.ovr = 1;
  settleMatchday(st, { score: [3, 0], minutes: 90, goals: 1, assists: 0, rating: 8, yellow: false, red: false, injured: false, energy: 60, cleanSheet: true });
  assert.equal(st.honours.at(-1)!.type, 'libertadores');
  st.story!.moments = st.story!.moments.filter((m) => m.type === 'campeon');
  const beats = titleScript(st)!;
  assert.equal(beats[0]!.title, 'libertadores');
  assert.ok(beats.every((b) => !/[{}]/.test(b.text)));
});

test('una partida guardada antes recibe a los invitados al cargar', () => {
  const st = career('pe', 'pe-alianza-lima');
  st.clubs = st.clubs.filter((c) => c.competitionId !== GUESTS);
  delete st.libertadores;
  completeWorld(st, CATALOG);
  assert.equal(st.clubs.filter((c) => c.competitionId === GUESTS).length, 18);
  startSeason(st);
  assert.equal(cup(st).length, 96);
});
