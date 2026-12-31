import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roundName } from '../src/app/labels.ts';
import { clubWorldView, cupsView, phaseView, tableView } from '../src/app/views.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { acceptOffer } from '../src/engine/career/contracts.ts';
import { completeWorld } from '../src/engine/career/hydrate.ts';
import { advance, leaveMarket, settleMatchday } from '../src/engine/career/matchday.ts';
import { closeReview, startSeason } from '../src/engine/career/season.ts';
import { phaseTable } from '../src/engine/career/continental.ts';
import { knockout } from '../src/engine/career/schedule.ts';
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

test('Europa empieza en la fase de liga: seis rivales distintos, play-off y eliminatorias hasta la final', () => {
  const st = career(7, 'sevilla');
  play(st, 3, (s) => {
    for (const [id, teams, ko] of [['europa', 36, 8 + 15], ['uel', 24, 15], ['uecl', 24, 15]] as const) {
      const phase = of(s, id).filter((f) => f.group);
      assert.equal(phase.length, teams * 3, id);
      assert.equal(of(s, id).length - phase.length, ko, id);
      const ids = new Set(phase.flatMap((f) => [f.home, f.away]));
      assert.equal(ids.size, teams);
      for (const t of ids) {
        const mine = phase.filter((f) => f.home === t || f.away === t);
        assert.equal(new Set(mine.map((f) => (f.home === t ? f.away : f.home))).size, 6);
        const home = mine.filter((f) => f.home === t).length;
        assert.ok(home >= 2 && home <= 4, `${t}: ${home} en casa`);
      }
      const land = (x: string) => s.clubs.find((q) => q.id === x)!.identity.country;
      assert.ok(phase.filter((f) => land(f.home) === land(f.away)).length <= 2, `${id}: cruces del mismo país`);
    }
    assert.ok(['europa', 'uel', 'uecl'].every((id) => of(s, id).every((f) => f.score && (!f.group || f.penalties === null))));
    // Los ocho primeros descansan en el play-off; el 25 y los de detrás se van a casa.
    const table = phaseTable(s, 'europa', null).map((r) => r.clubId);
    const round = (n: number) => new Set(of(s, 'europa').filter((f) => f.round === n && !f.group).flatMap((f) => [f.home, f.away]));
    assert.deepEqual([...round(7)].sort(), table.slice(8, 24).sort());
    assert.ok(table.slice(0, 8).every((t) => round(8).has(t)));
    assert.equal(round(8).size, 16);
    assert.equal(roundName(s, 'europa', 11), 'Final');
    assert.equal(roundName(s, 'europa', 2), 'Fase de liga · 2.ª fecha');
  });
});

test('la tabla de la fase se ve, con tu sitio y los cortes', () => {
  const st = career(7, 'rmadrid');
  for (let i = 0; i < 12; i++) { st.pendingDecision = null; st.phase = 'semana'; settleMatchday(st, null); }
  const v = phaseView(st)!;
  assert.match(v.name, /Champions League · Fase de liga/);
  assert.equal(v.rows.length, 36);
  assert.equal(v.rows.filter((r) => r.mine).length, 1);
  assert.deepEqual([v.rows.filter((r) => r.through).length, v.rows.filter((r) => r.playoff).length], [8, 16]);
});

test('una partida empezada con el formato de antes acaba su Champions desde octavos', () => {
  const st = career(7, 'sevilla');
  st.season.fixtures = [...st.season.fixtures.filter((f) => !['europa', 'uel', 'uecl', 'libertadores'].includes(f.competitionId)), ...knockout('europa', 1, st.european.slice(0, 16))];
  let n = 0;
  st.season.slots = st.season.slots.filter((s) => s.kind !== 'E' || ++n <= 4);
  assert.equal(roundName(st, 'europa', 1), 'Octavos');
  const sizes: number[] = [];
  play(st, 2, (s) => { sizes.push(of(s, 'europa').length); assert.ok(of(s, 'europa').every((f) => f.score)); });
  assert.deepEqual(sizes, [15, 108 + 23], 'y al curso siguiente, el nuevo');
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
    const round = kind === 'E' ? 11 : 6;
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
  assert.equal(st.europeMinor!.uel.length + st.europeMinor!.uecl.length, 48);
  assert.deepEqual(new Set(tableView(career(1, 'betis')).rows.map((r) => r.zone)), new Set(['euro', 'uel', 'uecl', '']));
});
