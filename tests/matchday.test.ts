import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bestOf, extrasOf } from '../src/app/after.ts';
import { aimedPads } from '../src/app/live.ts';
import { halftimeDue, sayings } from '../src/app/halftime.ts';
import { MATCHDAY } from '../src/config/matchday.ts';
import { HALFTIME_FOUND, HALFTIME_GAIN } from '../src/config/halftime.ts';
import { HALFTIME_OPTIONS } from '../src/data/halftime.ts';
import { FOUND } from '../src/data/halftime-more.ts';
import { REFEREE_STYLES, refereeName } from '../src/data/referees.ts';
import { airMove } from '../src/engine/match/aerial.ts';
import { playOn, watchAdvantage } from '../src/engine/match/advantage.ts';
import { answerHalftime, pledgeKept, landsWell } from '../src/engine/match/halftime.ts';
import { refereeOf, strictness } from '../src/engine/match/referee.ts';
import { handleBallEvent } from '../src/engine/match/rules.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { NO_INPUT, runMatch, stepMatch } from '../src/engine/match/step.ts';
import type { HalftimeId, MatchState } from '../src/types/index.ts';
import { sheet } from './team.ts';

const start = (seed = 3): MatchState => { const m = createMatch({ id: 'x', competitionId: 'x', seed, home: sheet('L', 78), away: sheet('V', 78), userId: 'L9', official: true }); for (let i = 0; i < 90; i++) stepMatch(m); m.phase = 'en-juego'; return m; };
const striker = (m: MatchState) => m.players.find((p) => p.side === 'local' && p.position === 'DC')!;
/** Falta en campo rival con ventaja concedida. */
function fouled() {
  for (let seed = 1; seed < 60; seed++) {
    const m = start(seed);
    const [on, by] = [striker(m), m.players.find((p) => p.side === 'visitante' && p.position === 'DFC')!];
    on.pos = { x: 20, y: 0 }; by.pos = { x: 21, y: 0 };
    m.ballOwnerId = on.id; m.advantage = null;
    if (playOn(m, by, on, false, 'amarilla')) return { m, on, by };
  }
  throw new Error('nunca hay ventaja');
}

test('ventaja: se sigue jugando, y la amarilla llega cuando se para el juego', () => {
  const { m, by } = fouled();
  assert.equal(m.phase, 'en-juego');
  assert.equal(m.events.at(-1)!.type, 'ventaja');
  m.advantage!.left = 0;
  watchAdvantage(m);
  assert.equal(m.advantage, null);
  assert.equal(by.yellow, false);
  handleBallEvent(m, { type: 'fuera', line: 'banda', at: { x: 0, y: 40 } });
  watchAdvantage(m);
  assert.equal(by.yellow, true);
});
test('ventaja: si se pierde el balón, se vuelve a la falta y donde fue', () => {
  const { m, by } = fouled();
  m.ballOwnerId = by.id;
  watchAdvantage(m);
  assert.equal(m.phase, 'balon-parado');
  assert.equal(m.setPiece!.side, 'local');
  assert.ok(Math.abs(m.setPiece!.at.x - 20) < 0.01);
  assert.equal(by.yellow, true);
});
test('ventaja: nunca en el área ni con roja', () => {
  for (let seed = 1; seed < 40; seed++) {
    const m = start(seed);
    const [on, by] = [striker(m), m.players.find((p) => p.side === 'visitante' && p.position === 'DFC')!];
    on.pos = { x: 20, y: 0 };
    assert.equal(playOn(m, by, on, false, 'roja'), false);
    on.pos = { x: m.pitch.length / 2 - 8, y: 0 };
    assert.equal(playOn(m, by, on, false, null), false);
  }
});
test('árbitros: salen de la semilla, están todos y el casero barre para casa', () => {
  assert.deepEqual(refereeOf(99), refereeOf(99));
  const seen = new Set(Array.from({ length: 300 }, (_, i) => refereeOf(i * 7919).style));
  assert.equal(seen.size, Object.keys(MATCHDAY.referees).length);
  for (const s of seen) assert.ok(REFEREE_STYLES[s].text);
  assert.match(refereeName(500), /\S+ \S+/);
  const m = start();
  m.referee = { style: 'casero', who: 1 };
  assert.ok(strictness(m, 'visitante') > strictness(m, 'local'));
});
test('en el aire: hacia tu campo, chilena; solo, volea; marcado o lejos, cabeza', () => {
  const m = start();
  const me = striker(m);
  const far = m.players.filter((p) => p.side === 'visitante');
  const L = m.pitch.length / 2;
  for (const p of far) p.pos = { x: -20, y: 20 };
  me.pos = { x: L - 11, y: 0 };
  Object.assign(m.ball, { x: L - 11, y: -4, z: 2.4, vx: 0, vy: 8, vz: -1 });
  m.ballOwnerId = null;
  const with_ = (x: number) => { me.heading = { left: 1, power: 0.6, aim: { x, y: 0 } }; return airMove(m, me); };
  assert.equal(with_(-1), 'chilena');
  assert.equal(with_(0.5), 'volea');
  assert.equal(aimedPads(m, me.id, { x: 0.5, y: 0 })?.[1], 'VOLEA');
  assert.equal(aimedPads(m, me.id, { x: -1, y: 0 })?.[1], 'CHILENA');
  far[3]!.pos = { x: L - 11.5, y: 0.8 };
  assert.equal(with_(0.5), 'cabezazo');
  me.pos = { x: 0, y: 0 };
  assert.equal(with_(-1), 'cabezazo');
});
test('fallar una clara duele, y el juego espera un poco más; un tiro lejano, no', () => {
  for (const [xg, clear] of [[0.6, true], [0.03, false]] as const) {
    const m = start();
    const me = striker(m);
    m.shot = { shooterId: me.id, side: 'local', xg, keeperActed: true, reaction: 0 };
    m.lastTouchId = me.id;
    handleBallEvent(m, { type: 'fuera', line: 'fondo', at: { x: m.pitch.length / 2, y: 9 } });
    assert.equal(m.rueId ?? null, clear ? me.id : null);
    assert.ok(me.mood);
    for (let i = 0; i < 900 && m.phase === 'balon-parado'; i++) stepMatch(m);
    assert.equal(m.phase, 'en-juego', 'el saque de meta se hace igual');
  }
});
test('descanso: cada respuesta cambia el segundo tiempo, una sola vez', () => {
  const at = () => { const m = start(); m.userId = m.controlledPlayerId = striker(m).id; m.phase = 'descanso'; m.phaseTimer = 2; m.userTrust = 40; m.coach = { trust: 50, restAt: null }; for (const p of m.players) p.energy = 50; return m; };
  for (const id of [...Object.keys(HALFTIME_OPTIONS), ...Object.keys(FOUND)] as HalftimeId[]) {
    const [m, before] = [at(), at()];
    answerHalftime(m, id);
    assert.equal(m.said?.id, id);
    const state = (x: MatchState) => JSON.stringify([x.players.map((p) => [p.energy, p.skill]), x.userTrust, x.coach, x.teams.local.mentality]);
    assert.notEqual(state(m), state(before), id);
    const mine = (x: MatchState) => JSON.stringify(x.players.filter((p) => p.side === 'local').map((p) => p.skill));
    assert.equal(mine(m) !== mine(before), id in HALFTIME_GAIN, `${id}: atributos`);
    const once = state(m);
    answerHalftime(m, id === 'animar' ? 'calma' : 'animar');
    assert.equal(state(m), once);
  }
  const m = at();
  answerHalftime(m, 'promesa');
  assert.equal(pledgeKept(m), false);
  striker(m).goals++;
  assert.equal(pledgeKept(m), true);
  assert.equal(halftimeDue(null, m), false);
});
test('tu partido se apunta y el mejor sale de la nota', () => {
  const m = createMatch({ id: 'x', competitionId: 'x', seed: 8, home: sheet('L', 78), away: sheet('V', 78), userId: 'nadie', official: true, halfSeconds: 60 });
  const me = striker(m);
  m.userId = me.id;
  runMatch(m);
  const t = m.track!;
  assert.equal(t.cells.length, MATCHDAY.track.cols * MATCHDAY.track.rows);
  assert.ok(t.cells.reduce((a, b) => a + b, 0) > 100);
  assert.ok(t.touches > 0 && t.completed <= t.passes);
  assert.equal(t.shots.filter((s) => s.result === 'gol').length, me.goals);
  me.rating = 11;
  assert.equal(bestOf(m).id, me.id);
  assert.equal(extrasOf(m, true).length, 2);
  me.rating = 3; me.goals = 0;
  assert.equal(extrasOf(m, false).length, 0);
});
test('una chilena acaba en el suelo y luego se vuelve a jugar', () => {
  const m = start();
  const me = striker(m);
  me.action = 'chilena'; me.actionLock = 0.9;
  for (let i = 0; i < 70; i++) stepMatch(m, NO_INPUT);
  assert.notEqual(me.action, 'chilena');
});
test('descanso: siempre sale una frase nueva hasta conocerlas todas, también de portero y de central', () => {
  for (const [position, list] of [['DC', HALFTIME_FOUND.ATA], ['DFC', HALFTIME_FOUND.DEF], ['POR', HALFTIME_FOUND.POR]] as const) {
    const st = { heard: [] as string[] } as unknown as Parameters<typeof sayings>[0];
    for (let i = 0; i < list.length * 2; i++) {
      const s = sayings(st, position, i * 977);
      assert.ok(s.fresh && !st.heard!.includes(s.fresh), `${position} ${i}`);
      assert.ok(i === 0 || i >= list.length || s.known);
      if (s.known) assert.notEqual(s.known.split(':')[0], s.fresh.split(':')[0]);
      st.heard!.push(s.fresh);
    }
    assert.equal(sayings(st, position, 5).fresh, null);
    for (const id of list) { assert.equal(FOUND[id]!.length, 2, id); assert.ok(HALFTIME_GAIN[id], id); }
  }
});
test('descanso: lo que dices puede caer bien o mal, y entonces el efecto sale al revés', () => {
  const seen = new Set<boolean>();
  for (let seed = 1; seed <= 24; seed++) {
    const m = start();
    m.seed = seed; m.userId = m.controlledPlayerId = striker(m).id; m.phase = 'descanso';
    const before = m.players.find((p) => p.id === m.userId)!.skill.finishing;
    const ok = landsWell(m, 'punteria');
    assert.equal(landsWell(m, 'punteria'), ok, 'siempre igual con la misma semilla');
    answerHalftime(m, 'punteria');
    const after = m.players.find((p) => p.id === m.userId)!.skill.finishing;
    assert.ok(ok ? after >= before : after < before, `${before} ${after}`);
    assert.equal(m.said?.bad === true, !ok);
    seen.add(ok);
  }
  assert.equal(seen.size, 2);
});
