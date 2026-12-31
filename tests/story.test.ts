import assert from 'node:assert/strict';
import { test } from 'node:test';
import { momentView, pressView, nemesisView, goalView } from '../src/app/story.ts';
import { BALANCE_CONFIG as B } from '../src/config/balance.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { PRESS } from '../src/data/story.ts';
import { advance, settleMatchday, type Performance } from '../src/engine/career/matchday.ts';
import { acceptOffer } from '../src/engine/career/contracts.ts';
import { leaveMarket } from '../src/engine/career/matchday.ts';
import { endCareer } from '../src/engine/career/farewell.ts';
import { nextUserFixture } from '../src/engine/career/schedule.ts';
import { closeReview, startSeason } from '../src/engine/career/season.ts';
import { dismissMoment, NEMESIS_ID, storyOf } from '../src/engine/career/story.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { loadCareer, serializeCareer } from '../src/persistence/migrations.ts';
import type { CareerState } from '../src/types/index.ts';

const create = (seed: number): CareerState => {
  const st = createCareer(CATALOG, { name: 'Leo', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st);
  advance(st);
  return st;
};
const perf = (o: Partial<Performance>): Performance => ({ score: [0, 0], minutes: 90, goals: 0, assists: 0, rating: 6.5, yellow: false, red: false, injured: false, energy: 70, cleanSheet: false, ...o });

test('cumplir el encargo paga, y tres seguidos entrenan', () => {
  const st = create(3);
  let before = 0;
  for (let i = 0; i < 3; i++) {
    assert.ok(goalView(st));
    before = st.player.bank;
    st.pendingDecision = null; st.player.injury = null; st.player.discipline.suspended = 0;
    // Lo cumple todo a la vez: goles, pases y victoria por ambos lados del marcador.
    const f = nextUserFixture(st)!;
    settleMatchday(st, perf({ score: f.home === 'barrio-norte' ? [3, 0] : [0, 3], goals: 2, assists: 1, rating: 9, cleanSheet: true }));
    assert.equal(st.lastReport!.goal?.done, true);
    assert.ok(st.player.bank > before + st.lastReport!.income);
    st.pendingDecision = null;
    advance(st);
  }
  assert.equal(st.story!.streak, 3);
  assert.ok(st.lastReport!.notes.some((n) => n.includes('objetivos seguidos')));
});

test('el rival acompaña toda la carrera y la prensa siempre tiene texto', () => {
  for (const seed of [5, 12]) {
    const st = create(seed);
    const moments = new Set<string>();
    const headlines = new Set<string>();
    let clubs = new Set<string>();
    for (let i = 0; st.phase !== 'retirado' && i < 4000; i++) {
      st.pendingDecision = null;
      const n = storyOf(st).nemesis;
      const homes = st.clubs.filter((c) => c.squad.some((q) => q.id === NEMESIS_ID));
      assert.equal(homes.length, n.retired ? 0 : 1);
      if (!n.retired) { assert.equal(homes[0]!.id, n.clubId); clubs.add(n.clubId); }
      assert.ok(st.clubs.every((c) => c.squad.length === B.season.squadSize + (CATALOG.extras?.[c.id]?.length ?? 0)));
      assert.ok(st.story!.moments.length <= B.story.momentLimit);
      if (st.phase !== 'informe') while (st.story!.moments.length) { const v = momentView(st)!; assert.ok(v.title && !/\{|undefined/.test(v.title + v.text + v.kicker)); moments.add(v.type); dismissMoment(st); }
      if (st.phase === 'semana') settleMatchday(st, null);
      else if (st.phase === 'informe') { const p = st.lastReport!.press; if (p) { const t = pressView(st, p); headlines.add(p.id); assert.ok(!/\{|undefined/.test(t.title + t.text)); } advance(st); }
      else if (st.phase === 'despedida') endCareer(st, null);
      else if (st.phase === 'fin-temporada') closeReview(st);
      else { const o = st.offers.find((x) => !x.vetoed); if (o) assert.ok(acceptOffer(st, o.id).ok); assert.ok(leaveMarket(st)); }
    }
    assert.equal(st.phase, 'retirado');
    const v = nemesisView(st)!;
    assert.ok(v.rows[2]![2] > 40, `goles del rival: ${v.rows[2]![2]}`);
    assert.ok(clubs.size >= 2);
    for (const m of ['bienvenida', 'presentacion', 'debut']) assert.ok(moments.has(m), `falta ${m}`);
    assert.ok(headlines.size >= 7, [...headlines].join());
    if (process.env.VER) console.log(seed, [...moments].join(), v.rows.map((r) => r.join(' ')).join(' | '), clubs.size, st.player.peakOvr);
  }
  assert.ok(Object.values(PRESS).every((l) => l.length > 0));
});

test('un guardado sin historia la empieza al vuelo y sobrevive a guardar y cargar', () => {
  const st = create(8);
  delete st.story;
  const r = loadCareer(serializeCareer(st));
  assert.ok(r.ok);
  assert.ok(storyOf(r.state).nemesis.name.includes(' '));
  const again = loadCareer(serializeCareer(r.state));
  assert.ok(again.ok);
  assert.deepEqual(again.state.story, r.state.story);
});
