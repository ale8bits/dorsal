import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dealTalk, ownTableView, tableView } from '../src/app/bargain.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { LINES } from '../src/data/bargain.ts';
import { answerCounter, askBlockedAt, askFor, ASKS, checkPromise, claimPromise, leaveTable, offerOption, openTable, ownTableBlocked, powerFor, settleOption, signTable } from '../src/engine/career/bargain.ts';
import { acceptOffer, openMarket } from '../src/engine/career/contracts.ts';
import { advance, leaveMarket, settleMatchday } from '../src/engine/career/matchday.ts';
import { closeReview, startSeason } from '../src/engine/career/season.ts';
import { clubOf, createCareer, emptyStats } from '../src/engine/career/world.ts';
import type { AttributeKey, CareerState, SeasonReview } from '../src/types/index.ts';

function career(seed = 4, rating = 7.4, ovr = 84): CareerState {
  const st = createCareer(CATALOG, { name: 'Prueba', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 33, seed, look: { skin: 1, hair: 1, hairColor: 1, boots: 1 }, clubId: 'betis', aliases: false });
  for (const k of Object.keys(st.player.attributes) as AttributeKey[]) st.player.attributes[k] = ovr;
  st.player.birth.year = st.date.year - 21;
  st.contract = { ...st.contract, kind: 'profesional', end: { year: st.date.year + 3, week: 26 }, weeklyWage: 40000, releaseClause: 9e7, promisedStatus: 'rotacion', bonuses: { goal: 4000, cleanSheet: 3000 } };
  st.player.squadStatus = 'titular';
  startSeason(st);
  st.lastReview = { year: st.season.year, honours: [], stats: { ...emptyStats(), appearances: 30, minutes: 2600, averageRating: rating } } as unknown as SeasonReview;
  openMarket(st, 'verano');
  st.offers = st.offers.filter((o) => o.type !== 'renovacion');
  return st;
}
/** Negocia pidiendo de todo en orden; acepta las contraofertas si `yes`. */
function haggle(st: CareerState, yes: boolean, asks = ASKS.slice(0, 8)): number {
  let n = 0;
  for (; n < 200 && st.table && !st.table.last; n++) {
    if (st.table.counter) { answerCounter(st, yes); continue; }
    const ask = asks.filter((a) => !askBlockedAt(st, st.table!, a))[n % 3] ?? asks.find((a) => !askBlockedAt(st, st.table!, a));
    if (!ask) break;
    assert.ok(askFor(st, ask).ok);
    if (st.table) for (const l of dealTalk(st, 0)) assert.ok(l.text && !/undefined|\{/.test(l.text));
  }
  return n;
}

test('un buen curso da fuerza, y uno malo te deja sin mesa o con una rebaja', () => {
  const good = career(4, 7.8);
  const bad = career(4, 5.6);
  assert.ok(powerFor(good, clubOf(good, 'betis')) > powerFor(bad, clubOf(bad, 'betis')) + 30);
  assert.equal(ownTableBlocked(good), null);
  bad.player.relationships.board = 10;
  assert.match(ownTableBlocked(bad)!, /no quiere sentarse/);
  assert.equal(openTable(bad, null, 'tu').ok, false);
  assert.ok(ownTableView(good)!.why.length > 0);
});

test('negociar siempre termina, no se desmadra y se puede firmar con tu propio club', () => {
  let better = 0;
  let counters = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const st = career(seed);
    const before = { ...st.contract };
    assert.ok(openTable(st, null, 'tu').ok);
    const n = haggle(st, true);
    assert.ok(n < 200);
    const t = st.table!;
    counters += t.lines.filter((l) => l.terms).length;
    assert.ok(t.terms.wage <= t.maxWage && t.terms.years <= 5 && t.terms.signing <= t.terms.wage * 30);
    if (t.terms.wage > before.weeklyWage || t.terms.signing > 0) better++;
    if (t.counter) answerCounter(st, false);
    const bank = st.player.bank;
    const { terms } = t;
    assert.ok(signTable(st).ok);
    assert.equal(st.player.clubId, 'betis');
    assert.equal(st.contract.weeklyWage, terms.wage);
    assert.equal(st.contract.end.year, st.date.year + terms.years);
    assert.equal(st.player.bank, bank + terms.signing);
    if (terms.jersey) assert.equal(st.player.jersey, 10);
    assert.equal(new Set(clubOf(st, 'betis').squad.map((q) => q.jersey)).size, 20);
    assert.match(ownTableBlocked(st)!, /Ya os sentasteis/);
    assert.ok(leaveMarket(st));
  }
  assert.ok(better >= 28, `${better} de 40 mejoran`);
  assert.ok(counters >= 20, `${counters} contraofertas`);
});

test('el agente cierra solo un acuerdo seguro y nunca peor', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const st = career(seed, 6.6);
    const wage = st.contract.weeklyWage;
    assert.ok(openTable(st, null, 'agente').ok);
    assert.ok(st.table!.last && st.table!.terms.wage > wage);
    assert.equal(askFor(st, 'sueldo').ok, false);
    assert.ok(signTable(st).ok);
  }
});

test('pedir salir abre la venta o la cesión, también con opción de compra', () => {
  const seen = new Set<string>();
  for (let seed = 1; seed <= 60 && seen.size < 3; seed++) for (const ask of ['traspaso', 'cesion', 'opcion'] as const) {
    const st = career(seed);
    const had = st.offers.length;
    openTable(st, null, 'tu');
    askFor(st, ask);
    if (st.table?.counter?.exit) answerCounter(st, true);
    if (st.table) continue;
    assert.ok(st.offers.length > had && st.offers.every((o) => ask !== 'traspaso' || o.type === 'cesion' || !o.vetoed));
    const loans = st.offers.filter((o) => o.type === 'cesion');
    seen.add(loans.some((o) => o.proposed.buyOption) ? 'opcion' : loans.length ? 'cesion' : 'traspaso');
  }
  assert.deepEqual([...seen].sort(), ['cesion', 'opcion', 'traspaso']);
});

test('cesión con opción: si rindes te compran y decides tú; si no, vuelves', () => {
  for (const [rating, buys] of [[7.4, true], [6.1, false]] as const) {
    const st = career(9);
    const host = st.clubs.find((c) => c.id !== 'betis' && c.tier === 2)!;
    st.contract.buyOption = 3e7;
    const note = settleOption(st, host.id, { ...emptyStats(), averageRating: rating }, 0.8)!;
    assert.match(note, buys ? /ejecuta la opción de compra: tú/ : /no ejecuta/);
    assert.equal(st.contract.buyOption, undefined);
    offerOption(st);
    const o = st.offers.find((x) => x.option);
    assert.equal(!!o, buys);
    if (o) { assert.equal(o.fee, 3e7); assert.equal(o.vetoed, false); assert.ok(acceptOffer(st, o.id).ok); assert.equal(st.player.clubId, host.id); }
  }
});
test('una temporada cedido con opción se juega entera y vuelve a tu club', () => {
  const st = career(9);
  const host = st.clubs.find((c) => c.id !== 'betis' && c.tier === 2)!;
  st.offers = [{ id: 'x', fromClubId: host.id, type: 'cesion', fee: 0, vetoed: false, deadlineDay: false, proposed: { ...st.contract, kind: 'cesion', playingClubId: host.id, promisedStatus: 'titular', buyOption: 2e7 } }];
  assert.ok(acceptOffer(st, 'x').ok);
  assert.ok(leaveMarket(st));
  for (let i = 0; i < 400 && st.phase !== 'fin-temporada'; i++) {
    st.pendingDecision = null;
    if (st.phase === 'semana') settleMatchday(st, null); else if (st.phase === 'informe') advance(st); else if (st.phase === 'mercado') leaveMarket(st);
  }
  assert.equal(st.phase, 'fin-temporada');
  assert.equal(st.player.clubId, 'betis');
  assert.ok(st.lastReview!.notes.some((n) => /opción de compra/.test(n)));
  closeReview(st);
  assert.equal(st.contract.buyOption, undefined);
});

test('la promesa rota se reclama: dinero, o cláusula a la mitad y sin veto', () => {
  const st = career();
  Object.assign(st.contract, { promise: true, promisedStatus: 'titular' });
  st.contract.start = { ...st.contract.start, year: st.season.year };
  assert.equal(checkPromise(st, { ...emptyStats(), appearances: 20 }, 0.7, false), null);
  assert.equal(checkPromise(st, { ...emptyStats(), appearances: 5 }, 0.2, true), null, 'lesionado no cuenta');
  assert.match(checkPromise(st, { ...emptyStats(), appearances: 5 }, 0.2, false)!, /no cumplió/);
  const other = structuredClone(st);
  const bank = st.player.bank;
  assert.ok(claimPromise(st, 'dinero').ok);
  assert.ok(st.player.bank > bank);
  assert.equal(claimPromise(st, 'dinero').ok, false);
  const clause = other.contract.releaseClause!;
  assert.ok(claimPromise(other, 'salida').ok);
  assert.equal(other.contract.releaseClause, Math.round(clause / 2));
  assert.ok(leaveMarket(other));
  assert.ok(other.contract.releaseClause! <= clause / 2 + 1, 'no vuelve a subir sola');
});

test('con otro club: se negocia una vez, y al levantarte queda lo pactado', () => {
  let tried = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const st = career(seed);
    const o = st.offers.find((x) => x.type !== 'cesion');
    if (!o) continue;
    tried++;
    assert.ok(openTable(st, o.id, 'tu').ok);
    assert.match(askBlockedAt(st, st.table!, 'cesion')!, /tu club/);
    haggle(st, false);
    if (!st.table) { assert.ok(!st.offers.includes(o), 'se fueron'); continue; }
    if (st.table.counter) answerCounter(st, false);
    if (!st.table) continue;
    const wage = st.table.terms.wage;
    leaveTable(st);
    assert.equal(o.proposed.weeklyWage, wage);
    assert.equal(openTable(st, o.id, 'tu').ok, false);
  }
  assert.ok(tried >= 8);
});
test('todas las frases existen', () => { for (const k of ['hola', 'hola-bien', 'hola-mal', 'rebaja', 'agente', 'si', 'no', 'vale', 'trato', 'ultima', 'puja', 'mas-anos', 'mas-clausula', 'menos-prima', 'menos-sueldo', 'mejor-opcion', 'solo-cesion', 'quedate', 'acepto', 'rechazo']) assert.ok(LINES[k], k); });

test('la sala: al entrar hablan todos, cada línea tiene quien la diga y los «no» aprietan', () => {
  const shots = new Set<string>();
  let pressed = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const st = career(seed);
    openTable(st, null, 'tu');
    const v = tableView(st);
    assert.deepEqual(v.intro.map((b) => b.shot), ['pasillo', 'pasillo', 'entrada']);
    assert.equal(v.tension, 0);
    assert.ok(Object.values(v.ending).every((e) => e.length > 0));
    for (let i = 0; i < 60 && st.table && !st.table.last; i++) {
      const [before, patience] = [st.table.lines.length, st.table.patience];
      if (st.table.counter) answerCounter(st, i % 2 === 0, i % 4 === 1);
      else { const ask = ASKS.slice(0, 8).find((a) => !askBlockedAt(st, st.table!, a)); if (!ask) break; askFor(st, ask); }
      if (!st.table) break;
      const beats = dealTalk(st, before);
      assert.equal(beats[0]!.who, 'tu');
      for (const b of beats) { shots.add(b.shot); assert.ok(b.text && b.name && !/undefined|\{/.test(b.text)); }
      if (st.table.patience < patience) { assert.ok(tableView(st).tension > 0); if (!st.table.last) { pressed++; assert.ok(beats.length >= 3); } }
    }
    if (st.table?.last) assert.ok(tableView(st).tension > 0.7);
  }
  assert.ok(pressed > 10);
  for (const s of ['tu', 'director', 'mesa', 'presidente', 'agente']) assert.ok(shots.has(s), s);
});

test('si va tu agente, esperas fuera y sale con el acuerdo', () => {
  const st = career();
  openTable(st, null, 'agente');
  const v = tableView(st);
  assert.ok(v.alone && v.last && v.intro.every((b) => b.shot === 'espera'));
  assert.deepEqual(dealTalk(st, 0).map((b) => b.who), ['agente']);
  assert.ok(signTable(st).ok);
});

test('quedarse callado ante una contraoferta gasta paciencia, como decir que no', () => {
  for (let seed = 1; seed < 60; seed++) {
    const st = career(seed);
    openTable(st, null, 'tu');
    askFor(st, 'sueldo');
    if (!st.table?.counter) continue;
    const { patience } = st.table;
    assert.ok(answerCounter(st, false, true).ok);
    assert.equal(st.table.patience, patience - 1);
    assert.ok(st.table.lines.some((l) => l.key === 'callado'));
    return;
  }
  assert.fail('sin contraofertas');
});
