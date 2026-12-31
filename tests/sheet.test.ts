import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reportView, runView } from '../src/app/report.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { reachOf, zoneOf } from '../src/engine/career/homeland.ts';
import { openMarket } from '../src/engine/career/contracts.ts';
import { advance, settleMatchday } from '../src/engine/career/matchday.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { clubOf, createCareer, userOvr } from '../src/engine/career/world.ts';
import { competitionName } from '../src/app/labels.ts';
import type { CareerState } from '../src/types/index.ts';

const career = (nationId: string, seed: number): CareerState => {
  const st = createCareer(CATALOG, { name: 'Yo', nationId, archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st); advance(st);
  return st;
};

test('la ficha de un partido simulado cuadra con el marcador y con lo tuyo', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const st = career('pe', seed);
    for (let i = 0; i < 8 && st.phase === 'semana'; i++) {
      settleMatchday(st, null);
      const r = st.lastReport!, sheet = r.sheet!;
      for (const [k, side] of (['local', 'visitante'] as const).entries()) assert.equal(sheet.filter((e) => e.type === 'gol' && e.side === side).length, r.score[k]);
      assert.equal(sheet.filter((e) => e.type === 'gol' && e.who === 'Yo').length, r.goals);
      assert.equal(sheet.filter((e) => e.type === 'gol' && e.other === 'Yo').length, r.assists);
      assert.equal(sheet.some((e) => e.type === 'roja' && e.who === 'Yo'), r.red);
      if (!r.red) assert.equal(sheet.some((e) => e.type === 'amarilla' && e.who === 'Yo'), r.yellow);
      assert.ok(sheet.every((e, j) => e.minute >= 1 && e.minute <= 90 && (j === 0 || sheet[j - 1]!.minute <= e.minute)));
      assert.ok(sheet.every((e) => e.type !== 'gol' || e.who !== e.other));
      st.pendingDecision = null;
      if (st.story) st.story.moments = [];
      advance(st);
    }
    st.run = [st.lastReport!, st.lastReport!];
    const v = runView(st)!;
    assert.equal(v.won + v.drawn + v.lost, 2);
    assert.ok(reportView(st));
  }
});

test('cada país tiene su liga juvenil y su primera división', () => {
  for (const { id } of CATALOG.nations.filter((n) => n.id === 'es' || CATALOG.youth![n.id])) {
    const st = career(id, 3);
    const youth = st.clubs.filter((c) => c.competitionId === 'juvenil');
    assert.equal(youth.length, 10, id);
    assert.equal(new Set(youth.map((c) => c.identity.name)).size, 10, id);
    assert.equal(new Set(youth.map((c) => c.identity.shortName)).size, 10, id);
    assert.ok(st.clubs.filter((c) => c.tier === 5 || c.competitionId === `liga-${id}`).every((c) => new Set(c.squad.map((q) => q.name)).size === c.squad.length));
    assert.ok(youth.every((c) => c.identity.country === id.toUpperCase()));
    assert.ok(competitionName(st, 'juvenil') !== 'juvenil' && !/^liga-/.test(competitionName(st, `liga-${id}`)) || ['es', 'nl'].includes(id));
    assert.ok(st.clubs.some((c) => c.tier !== 5 && c.identity.country === id.toUpperCase() && c.competitionId !== 'seleccion'), id);
    assert.equal(new Set(st.clubs.map((c) => c.id)).size, st.clubs.length);
    for (const l of new Set(st.clubs.map((c) => c.competitionId))) if (l.startsWith('liga-')) { const n = st.clubs.filter((c) => c.competitionId === l).length; assert.ok(n >= 10 && n <= 20 && n % 2 === 0, `${l}: ${n}`); }
  }
  for (const [id, y] of Object.entries(CATALOG.youth!)) assert.equal(y.clubs.length, 10, id);
  assert.notEqual(competitionName(career('pe', 1), 'juvenil'), competitionName(career('br', 1), 'juvenil'));
});

test('de juvenil te miran primero en casa; solo un prodigio sale directo', () => {
  const offers = (potential: number) => {
    const from: number[] = [];
    for (let seed = 1; seed <= 25; seed++) {
      const st = career('pe', seed);
      st.player.potential = potential;
      st.contract.end.year = st.date.year = st.player.birth.year + 18;
      openMarket(st, 'verano');
      for (const o of st.offers) from.push(zoneOf(st, clubOf(st, o.fromClubId)));
      assert.ok(st.offers.length > 0, 'siempre hay dónde ir');
    }
    return from;
  };
  assert.ok(offers(80).every((z) => z === 0));
  assert.ok(offers(95).some((z) => z === 2));
  const st = career('pe', 2);
  st.player.potential = 80;
  assert.equal(reachOf(st, userOvr(st)), 0);
});

test('en juveniles casi no se cobra', () => {
  const st = career('ar', 4);
  settleMatchday(st, null);
  assert.ok(st.lastReport!.income <= 10);
});
