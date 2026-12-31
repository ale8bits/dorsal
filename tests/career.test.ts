import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG } from '../src/data/catalog.ts';
import { EVENTS } from '../src/app/views.ts';
import { acceptOffer, renegotiateClause } from '../src/engine/career/contracts.ts';
import { chooseEvent, resolveDecision } from '../src/engine/career/drama.ts';
import { injure, injuryChance, payPhysio } from '../src/engine/career/health.ts';
import { advance, leaveMarket, settleMatchday } from '../src/engine/career/matchday.ts';
import { overall } from '../src/engine/career/rating.ts';
import { roundRobin, standings } from '../src/engine/career/schedule.ts';
import { closeReview, retire, startSeason } from '../src/engine/career/season.ts';
import { endCareer } from '../src/engine/career/farewell.ts';
import { sumStats } from '../src/engine/career/stats.ts';
import { doWeekAction, returnEarly } from '../src/engine/career/week.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { BALANCE_CONFIG as B } from '../src/config/balance.ts';
import { loadCareer, serializeCareer } from '../src/persistence/migrations.ts';
import type { Archetype, CareerState, Position } from '../src/types/index.ts';

const KINDS: [Archetype, Position][] = [['DC', 'DC'], ['EXT', 'EI'], ['MC', 'MC'], ['MCD', 'MCD'], ['DFC', 'DFC'], ['POR', 'POR']];
const START_CLUBS = CATALOG.leagues[0]!.clubs;
const create = (seed: number): CareerState => {
  const [archetype, position] = KINDS[seed % KINDS.length]!;
  const st = createCareer(CATALOG, { name: 'Prueba', nationId: 'es', archetype, position, jersey: 9, seed, clubId: START_CLUBS[seed % 10]!.id, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st);
  return st;
};

/** Juega solo, con decisiones sencillas, hasta el retiro. */
function autoplay(st: CareerState, onTurn: (st: CareerState) => void = () => {}): number {
  let turns = 0;
  for (; st.phase !== 'retirado' && turns < 5000; turns++) {
    onTurn(st);
    if (st.pendingDecision) {
      chooseEvent(st, EVENTS);
      const event = EVENTS.find((e) => e.id === st.pendingDecision!.eventId)!;
      assert.ok(resolveDecision(st, event, turns % event.options.length));
    } else if (st.phase === 'semana') {
      doWeekAction(st, st.player.energy > 60 ? { type: 'entrenar', focus: turns % 2 ? 'tecnica' : 'tactica' } : { type: 'descansar' });
      doWeekAction(st, { type: 'descansar' });
      settleMatchday(st, null);
    } else if (st.phase === 'despedida') endCareer(st, null);
    else if (st.phase === 'informe') advance(st);
    else if (st.phase === 'fin-temporada') closeReview(st);
    else if (st.phase === 'mercado') {
      const best = st.offers.find((o) => !o.vetoed && (st.mustSign || o.type === 'renovacion' || o.proposed.promisedStatus !== 'suplente'));
      if (best) assert.ok(acceptOffer(st, best.id).ok);
      assert.ok(leaveMarket(st), 'mercado sin salida');
    }
  }
  return turns;
}

function checkState(st: CareerState): void {
  const p = st.player;
  for (const v of [p.energy, p.morale, p.charisma, p.reputation, p.physicalCare, ...Object.values(p.relationships)]) assert.ok(v >= 0 && v <= 100, String(v));
  assert.ok(Object.values(p.attributes).every((v) => v >= 1 && v <= 99));
  assert.ok(Number.isSafeInteger(p.bank) && p.bank >= 0, `caja ${p.bank}`);
  assert.ok(p.form >= -1 && p.form <= 1);
  assert.ok(st.clubs.some((c) => c.id === p.clubId));
  assert.ok(st.clubs.every((c) => c.squad.length === B.season.squadSize + (CATALOG.extras?.[c.id]?.length ?? 0) && c.ovr >= 50 && c.ovr <= 97));
}

test('24 carreras completas, de los 15 al retiro, sin bloqueos ni estados inválidos', () => {
  const peaks: number[] = [];
  for (let seed = 1; seed <= 24; seed++) {
    const st = create(seed);
    let last = 0;
    autoplay(st, (s) => { if (s.season.year !== last) { last = s.season.year; checkState(s); } });
    assert.equal(st.phase, 'retirado', `semilla ${seed}: atascado en ${st.phase}`);
    checkState(st);
    const r = st.retirement!;
    assert.equal(r.age, B.career.retirement.mandatoryAge);
    assert.deepEqual(r.totals, sumStats(r.clubs.map((c) => c.stats)));
    for (const key of ['appearances', 'goals', 'assists', 'minutes'] as const) assert.equal(r.totals[key], st.player.career[key], key);
    assert.ok(r.totals.appearances > 100 && r.clubs.length >= 2);
    peaks.push(r.peakOvr);
    if (process.env.VER) console.log(seed, st.player.archetype, 'pico', r.peakOvr, 'pot', st.player.potential, 'PJ', r.totals.appearances, 'G', r.totals.goals, 'A', r.totals.assists, 'nota', r.totals.averageRating?.toFixed(2), 'les', r.injuries.count, 'tit', r.honours.length, 'legado', r.legacyScore, r.clubs.map((c) => c.clubId).join('>'), (r.careerEarnings / 1e6).toFixed(0) + 'M', 'caps', r.internationalCaps);
  }
  assert.ok(Math.max(...peaks) >= 86 && Math.min(...peaks) <= 88, `picos ${peaks.join(' ')}`);
});

test('en liga todos juegan los mismos partidos, una vez por jornada', () => {
  const ids = Array.from({ length: 10 }, (_, i) => `c${i}`);
  const all = roundRobin('x', ids);
  assert.equal(all.length, 90);
  assert.equal(new Set(all.map((f) => `${f.home}-${f.away}`)).size, 90);
  for (let round = 1; round <= 18; round++) assert.equal(new Set(all.filter((f) => f.round === round).flatMap((f) => [f.home, f.away])).size, 10);
  const st = create(3);
  while (st.phase !== 'fin-temporada') {
    if (st.pendingDecision) st.pendingDecision = null;
    if (st.phase === 'semana') settleMatchday(st, null); else advance(st);
  }
  for (const league of CATALOG.leagues) {
    const rows = standings(st, league.id);
    // Con los ascensos cambian de liga cuatro clubes por país: se comprueba el resto.
    if (!Object.entries(B.season.promotions).flat().includes(league.id)) assert.ok(rows.every((r) => r.played === (rows.length > 10 ? 19 : 18)), `${league.id}: ${rows.map((r) => r.played)}`);
  }
});

test('misma semilla y decisiones, misma carrera; guardar y cargar a mitad no cambia el futuro', () => {
  const a = create(5);
  const b = create(5);
  for (let i = 0; i < 12; i++) for (const s of [a, b]) { s.pendingDecision = null; if (s.phase === 'semana') settleMatchday(s, null); else advance(s); }
  assert.deepEqual(a, b);
  const loaded = loadCareer(serializeCareer(b));
  assert.ok(loaded.ok);
  assert.deepEqual(loaded.state, a);
  autoplay(a);
  autoplay(loaded.state);
  assert.deepEqual(loaded.state.retirement, a.retirement);
});

test('en una semana no hay dinero ni OVR infinitos', () => {
  const st = create(2);
  const bank = st.player.bank;
  const ovr = overall(st.player.attributes, st.player.archetype);
  for (let i = 0; i < 200; i++) {
    doWeekAction(st, { type: 'entrenar', focus: 'tecnica' });
    doWeekAction(st, { type: 'descansar' });
    renegotiateClause(st, i % 2 ? 'rebajada' : 'blindada');
  }
  assert.ok(st.player.bank <= bank);
  assert.ok(overall(st.player.attributes, st.player.archetype) <= ovr + 1);
});

test('recaída: jugar tocado o cansado sube el riesgo, con tope; el fisio acorta una sola vez', () => {
  const st = create(4);
  const healthy = injuryChance(st, 'partido');
  st.player.energy = 10;
  const tired = injuryChance(st, 'partido');
  st.player.energy = 100;
  const injury = injure(st, 'partido');
  injury.matchdaysLeft = 8;
  assert.equal(returnEarly(st).ok, false);
  st.player.bank = 1e9;
  assert.ok(payPhysio(st));
  assert.ok(st.player.injury!.matchdaysLeft < 8);
  assert.equal(payPhysio(st), false);
  st.player.injury!.matchdaysLeft = 2;
  assert.ok(returnEarly(st).ok);
  const hurt = injuryChance(st, 'partido');
  st.player.energy = 10;
  const worst = injuryChance(st, 'partido');
  assert.ok(healthy < tired && healthy < hurt && hurt < worst && worst <= B.injuries.relapse.maxChance);
});

test('no puedes retirarte antes de los 33', () => {
  assert.equal(retire(create(1), 'voluntario'), false);
});
