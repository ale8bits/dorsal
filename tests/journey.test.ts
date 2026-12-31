import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { startOptions } from '../src/app/setup.ts';
import { aimsView, agentView, chapterView, numberView, personaView } from '../src/app/journey.ts';
import { momentView } from '../src/app/story.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { askMove, dreamSteps, setDream } from '../src/engine/career/agent.ts';
import { chooseAim, closeAims, seasonStats } from '../src/engine/career/aims.ts';
import { turnChapter } from '../src/engine/career/chapters.ts';
import { openMarket } from '../src/engine/career/contracts.ts';
import { endCareer, farewellMatch } from '../src/engine/career/farewell.ts';
import { settleMatchday } from '../src/engine/career/matchday.ts';
import { askNumber, ownerOf } from '../src/engine/career/number.ts';
import { lean, personaOf } from '../src/engine/career/persona.ts';
import { sayGoodbye, startSeason } from '../src/engine/career/season.ts';
import { clubOf, createCareer } from '../src/engine/career/world.ts';
import { checkDare, openDare } from '../src/engine/match/dare.ts';
import { runMatch } from '../src/engine/match/step.ts';
import type { AttributeKey, CareerState } from '../src/types/index.ts';

function career(clubId = 'betis', ovr = 82, seed = 4): CareerState {
  const st = createCareer(CATALOG, { name: 'Prueba', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 33, seed, look: { skin: 1, hair: 1, hairColor: 1, boots: 1 }, clubId, aliases: false });
  for (const k of Object.keys(st.player.attributes) as AttributeKey[]) st.player.attributes[k] = ovr;
  st.player.birth.year = st.date.year - 21;
  if (clubOf(st, clubId).tier !== 5) st.contract = { ...st.contract, kind: 'profesional', end: { year: st.date.year + 4, week: 26 }, weeklyWage: 1000, releaseClause: 9e7 };
  st.player.squadStatus = 'titular';
  startSeason(st);
  return st;
}
const live = { score: [2, 0] as [number, number], minutes: 90, goals: 1, assists: 0, rating: 8, yellow: false, red: false, injured: false, energy: 70, cleanSheet: true };

test('al empezar te quieren tres equipos distintos de tu país, y el dorsal es alto y está libre', () => {
  for (const nation of ['es', 'pe', 'br', 'do']) for (let roll = 0; roll < 60; roll++) {
    const { clubs } = startOptions(nation, roll * 7919);
    assert.equal(new Set(clubs.map((c) => c.id)).size, 3);
    assert.ok(clubs[0]!.ovr >= clubs[1]!.ovr && clubs[1]!.ovr >= clubs[2]!.ovr);
    for (const c of clubs) assert.ok(c.jersey > 20 && c.jersey < 50);
  }
});

test('metas: se eligen tres, se fijan al jugar y se cobran al cumplirlas', () => {
  const st = career();
  assert.equal(aimsView(st)!.choosing, true);
  const options = st.journey!.aims!.options;
  assert.ok(options.length >= 6);
  for (const i of [0, 1, 2]) assert.ok(chooseAim(st, i));
  assert.equal(chooseAim(st, 3), false, 'no caben cuatro');
  settleMatchday(st, live);
  assert.equal(chooseAim(st, 0), false, 'ya no se cambian');
  const bank = st.player.bank;
  for (const i of [0, 1, 2]) options[i] = { id: 'partidos', need: 1, level: 2 };
  assert.match(closeAims(st, seasonStats(st))[0]!, /3 de tus 3.*punto de jugada/);
  assert.ok(st.player.bank > bank);
});
test('si no eliges metas, tu agente pone tres', () => {
  const st = career();
  for (let i = 0; i < 8; i++) { st.phase = 'semana'; settleMatchday(st, null); }
  assert.equal(st.journey!.aims!.chosen.length, 3);
});

test('dorsal: recién llegado no pides; luego uno libre sí, y el 10 hay que ganarlo', () => {
  const st = career();
  const club = clubOf(st, 'betis');
  assert.equal(askNumber(st, 77).ok, false);
  st.player.career.appearances = 20;
  assert.equal(askNumber(st, 77).ok, true);
  assert.equal(st.player.jersey, 77);
  assert.equal(askNumber(st, 78).ok, false, 'uno por curso');
  const owner = club.squad.find((q) => q.position !== 'POR')!;
  if (!ownerOf(club, 10)) owner.jersey = 10;
  const ten = ownerOf(club, 10)!;
  delete st.journey!.askedNumber;
  st.player.squadStatus = 'suplente';
  assert.equal(askNumber(st, 10).ok, false);
  st.player.squadStatus = 'titular';
  st.player.relationships.coach = 80;
  ten.ovr = 60;
  assert.equal(askNumber(st, 10).ok, true);
  assert.equal(st.player.jersey, 10);
  assert.equal(club.squad.filter((q) => q.jersey === 10).length, 0);
  assert.equal(new Set(club.squad.map((q) => q.jersey)).size, 20, 'nadie repite dorsal');
  assert.equal(numberView(st).ten, null);
});

test('pedir traspaso trae ofertas sin veto y molesta; pedir cesión trae clubes donde jugar', () => {
  for (const seed of [1, 2, 3]) {
    const st = career('betis', 82, seed);
    const board = st.player.relationships.board;
    assert.ok(askMove(st, 'traspaso').ok);
    assert.ok(st.player.relationships.board < board);
    openMarket(st, 'invierno');
    assert.ok(st.offers.filter((o) => o.type === 'traspaso' || o.type === 'clausula').length >= 2);
    assert.ok(st.offers.every((o) => !o.vetoed));
    assert.equal(st.journey!.ask, undefined);
    const loan = career('betis', 74, seed);
    assert.ok(askMove(loan, 'cesion').ok);
    openMarket(loan, 'invierno');
    assert.ok(loan.offers.filter((o) => o.type === 'cesion').length >= 2);
  }
  assert.equal(askMove(career('barrio-norte', 56), 'traspaso').ok, false, 'en el barrio no');
});

test('el club soñado llama cuando cumples los cuatro pasos, y no antes', () => {
  const st = career('betis', 70);
  assert.ok(setDream(st, 'rmadrid').ok);
  assert.equal(dreamSteps(st).length, 4);
  assert.ok(!agentView(st).ready);
  let calls = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const ready = career('betis', 92, seed);
    ready.player.reputation = 90;
    ready.player.squadStatus = 'estrella';
    setDream(ready, 'rmadrid');
    assert.ok(agentView(ready).ready);
    openMarket(ready, 'verano');
    const o = ready.offers.find((x) => x.dream);
    if (o) { calls++; assert.equal(o.fromClubId, 'rmadrid'); assert.equal(o.vetoed, false); }
  }
  assert.ok(calls >= 7, `${calls} de 12`);
});

test('el carácter sale de lo que respondes y da su ventaja', () => {
  const st = career();
  assert.equal(personaView(st).name, 'Por definir');
  lean(st, 'lider', 20);
  assert.deepEqual([personaOf(st).trait, personaOf(st).rank], ['lider', 2]);
  assert.equal(personaView(st).name, 'Líder');
});

test('los capítulos avanzan con la carrera, con escena, y nunca hacia atrás', () => {
  const st = career('barrio-norte', 56);
  turnChapter(st);
  assert.equal(chapterView(st)!.n, 1);
  st.player.clubId = 'betis';
  turnChapter(st);
  assert.equal(st.journey!.chapter, 2);
  st.story!.moments = st.story!.moments.filter((m) => m.type === 'capitulo');
  assert.match(momentView(st)!.kicker, /Capítulo 2/);
  st.player.peakOvr = 90;
  turnChapter(st);
  st.player.peakOvr = 50;
  turnChapter(st);
  assert.equal(st.journey!.chapter, 4);
});

test('despedida: el DT te saca en el 80 y después te retiras', () => {
  const st = career();
  st.player.birth.year = st.date.year - 36;
  assert.ok(sayGoodbye(st, 'voluntario'));
  assert.equal(st.phase, 'despedida');
  const m = farewellMatch(st, BALANCE_CONFIG.match.halfSeconds, true);
  m.controlledPlayerId = null;
  runMatch(m);
  const off = m.events.find((e) => e.type === 'cambio' && e.outId === 'user');
  if (!m.events.some((e) => e.type === 'roja' && e.playerId === 'user')) assert.ok(off && off.why === 'despedida' && off.minute >= 80);
  endCareer(st, { score: [2, 1], goals: 1 });
  assert.equal(st.phase, 'retirado');
  assert.deepEqual(st.journey!.farewell!.score, [2, 1]);
});

test('retos: se cumplen o se fallan según lo que pase', () => {
  const st = career();
  st.phase = 'despedida';
  const base = () => { const m = farewellMatch(st, 60, true); m.half = 2; m.clock = 40; m.teams.local.goals = 0; m.teams.visitante.goals = 1; return m; };
  const m = base();
  const d = openDare(m)!;
  assert.equal(d.id, 'remonta');
  checkDare(m, d);
  assert.equal(d.state, 'vivo');
  m.teams.local.goals = 1;
  m.players.find((p) => p.id === 'user')!.goals = 1;
  checkDare(m, d);
  assert.equal(d.state, 'hecho');
  const n = base();
  const e = openDare(n)!;
  n.phase = 'final';
  checkDare(n, e);
  assert.equal(e.state, 'fallado');
});
