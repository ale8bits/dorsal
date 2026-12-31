import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG } from '../src/data/catalog.ts';
import { TALKS } from '../src/data/talks.ts';
import { BALANCE_CONFIG as B } from '../src/config/balance.ts';
import { advance } from '../src/engine/career/matchday.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { answerTalk, nextTalk, startTalk } from '../src/engine/career/talk.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { createDrill, drillQuality, stepDrill } from '../src/engine/match/drills.ts';
import type { DrillType, MatchInput, TalkKind } from '../src/types/index.ts';
import { sheet } from './team.ts';

const idle: MatchInput = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };
/** Jugador de prueba: hace lo que pide cada ejercicio. */
function play(type: DrillType, seed: number, skilled: boolean) {
  const own = sheet('L', 75);
  own.starters[type === 'paradas' ? 0 : 9]!.id = 'user';
  const d = createDrill(type, own, sheet('V', 72), seed);
  let ticks = 0;
  for (; d.stage !== 'fin' && ticks < 60 * 200; ticks++) {
    const m = d.match;
    const me = m.players.find((p) => p.id === 'user')!;
    const owns = m.ballOwnerId === 'user';
    const to = (x: number, y: number) => { const k = Math.hypot(x - me.pos.x, y - me.pos.y) || 1; return { x: (x - me.pos.x) / k, y: (y - me.pos.y) / k }; };
    const input: MatchInput = { ...idle };
    if (skilled && d.stage !== 'resultado') {
      input.sprint = true;
      if (d.target) input.move = to(d.target.x, d.target.y);
      if (type === 'faltas') { input.move = { x: 0, y: me.pos.y > 0.01 ? -1 : me.pos.y < -0.01 ? 1 : 0 }; if (owns) input.command = { type: 'tiro', power: 0.6, curl: 0 }; }
      if (type === 'pases') { const t = m.players.find((p) => p.id === d.targetId)!; input.move = to(t.pos.x, t.pos.y); input.sprint = false; if (owns) input.command = { type: 'pase', kind: 'raso', power: 0.5 }; }
      if (type === 'paradas') { const at = m.shot ? m.ball.y + m.ball.vy / Math.abs(m.ball.vx || 1) * (m.ball.x - me.pos.x) : m.ball.y * 0.12; input.move = { x: 0, y: Math.max(-1, Math.min(1, (at - me.pos.y) * 2)) }; if (m.shot && Math.abs(m.ball.x - me.pos.x) < 7) input.command = { type: 'entrada' }; }
      if (type === 'tutorial') {
        const n = d.results.length;
        if (n === 2 && ticks % 40 === 0) input.command = { type: 'pedir-balon' };
        if (n === 3) { input.move = to(4, 6); input.sprint = false; if (ticks % 40 === 0) input.command = { type: 'pase', kind: 'raso', power: 0.5 }; }
        if (n === 4) { const r = m.players.find((p) => p.side === 'visitante')!; input.move = to(r.pos.x, r.pos.y); if (Math.hypot(r.pos.x - me.pos.x, r.pos.y - me.pos.y) < 1.3 && ticks % 20 === 0) input.command = { type: 'entrada' }; }
        if (n === 5) { input.move = { x: 1, y: 0.2 }; input.sprint = false; const r = m.players.find((p) => p.side === 'visitante'); if (r && Math.hypot(r.pos.x - me.pos.x, r.pos.y - me.pos.y) < 3) input.command = { type: 'regate', long: false }; }
        if (n === 6) { input.move = { x: 0.7, y: -0.7 }; if (owns && ticks % 40 === 0) input.command = { type: 'tiro', power: 0.5, curl: 0 }; }
      }
    }
    stepDrill(d, input);
  }
  return { hits: d.results.filter(Boolean).length, done: d.stage === 'fin', total: d.total, quality: drillQuality(d), seconds: ticks / 60 };
}

for (const type of ['faltas', 'regates', 'pases', 'circuito', 'paradas', 'tutorial'] as DrillType[]) {
  test(`ejercicio ${type}: se puede superar, premia la destreza y termina`, () => {
    let good = 0, none = 0, total = 0, seconds = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const a = play(type, seed, true);
      assert.ok(a.done, 'no termina');
      good += a.hits; total += a.total; seconds += a.seconds / 8;
      if (type !== 'tutorial') { const b = play(type, seed, false); assert.ok(b.done, 'quieto no termina'); none += b.hits; }
    }
    if (process.env.VER) console.log(`${type}: hábil ${good}/${total}, quieto ${none}/${total}, ${seconds.toFixed(0)} s`);
    assert.ok(good > none && good / total > 0.25 && good / total <= 1);
  });
}
test('el rendimiento de un ejercicio va de flojo a mejor que entrenar normal', () => {
  assert.ok(drillQuality({ results: [], total: 5 }) < 0.6);
  assert.ok(drillQuality({ results: [true, true, true, true, true], total: 5 }) > 1.4);
});

test('cada charla tiene respuestas buenas y malas según el carácter', () => {
  const fresh = () => {
    const st = createCareer(CATALOG, { name: 'P', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed: 4, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
    startSeason(st); advance(st);
    return st;
  };
  for (const kind of ['hablar-dt', 'vestuario', 'prensa', 'familia', 'plaza'] as TalkKind[]) {
    const seen = new Set<string>();
    for (let option = 0; option < 3; option++) {
      const st = fresh();
      const before = JSON.stringify(st.player.relationships);
      const c = startTalk(st, kind, TALKS);
      assert.equal(c.rounds.length, B.talks.rounds[kind]);
      do { assert.ok(answerTalk(st, c, option)); assert.ok(!answerTalk(st, c, option), 'responde dos veces'); } while (nextTalk(c));
      assert.notEqual(JSON.stringify(st.player.relationships), before);
      seen.add(JSON.stringify(st.player.relationships));
    }
    assert.ok(seen.size > 1, `${kind}: da igual lo que respondas`);
  }
  for (const [temper, fit] of Object.entries(B.talks.fit)) assert.ok(Object.values(fit).includes(1) && Object.values(fit).includes(-1), temper);
});

test('una falta termina enseguida: barrera, fuera, parada o gol', () => {
  let slowest = 0;
  for (let seed = 1; seed <= 15; seed++) {
    const own = sheet('L', 75);
    own.starters[9]!.id = 'user';
    const d = createDrill('faltas', own, sheet('V', 72), seed);
    let kicked = 0;
    for (let i = 0; d.stage !== 'fin' && i < 60 * 120; i++) {
      const owns = d.match.ballOwnerId === 'user';
      const waiting = d.stage !== 'resultado';
      stepDrill(d, { ...idle, move: { x: 0, y: i % 3 - 1 }, command: owns && waiting ? { type: 'tiro', power: (i % 10) / 10, curl: 0 } : null });
      kicked = waiting && !owns ? kicked + 1 : 0;
      slowest = Math.max(slowest, kicked / 60);
    }
    assert.equal(d.stage, 'fin');
  }
  assert.ok(slowest < 2.4, `${slowest} s`);
  if (process.env.VER) console.log('espera máxima tras chutar', slowest.toFixed(2));
});
