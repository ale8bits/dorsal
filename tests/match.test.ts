import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { mulberry32 } from '../src/engine/core/rng.ts';
import { chooseChasers } from '../src/engine/match/ai.ts';
import { stepBall } from '../src/engine/match/ball.ts';
import { dribbleMove } from '../src/engine/match/flair.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { runMatch, stepMatch } from '../src/engine/match/step.ts';
import type { MatchInput, MatchState } from '../src/types/index.ts';
import { sheet } from './team.ts';

const M = BALANCE_CONFIG.match;
const create = (seed: number, a = 78, b = 78, user = true, halfSeconds = 60) =>
  createMatch({ id: 't', competitionId: 't', seed, home: sheet('L', a), away: sheet('V', b), userId: user ? 'L9' : null, halfSeconds });
/** Un jugador que aporrea el mando, siempre igual para la misma semilla. */
function masher(seed: number): () => MatchInput {
  const rng = mulberry32(seed);
  return () => {
    const angle = rng() * Math.PI * 2;
    const roll = rng();
    return { move: { x: Math.cos(angle), y: Math.sin(angle) }, sprint: rng() < 0.5, shield: rng() < 0.1, command: roll < 0.02 ? { type: 'pase', kind: 'raso', power: rng() } : roll < 0.03 ? { type: 'tiro', power: rng(), curl: 0 } : roll < 0.04 ? { type: 'entrada' } : roll < 0.06 ? { type: 'regate', long: rng() < 0.4 } : null };
  };
}
function valid(s: MatchState): void {
  const { x, y, z, vx, vy, vz } = s.ball;
  assert.ok([x, y, z, vx, vy, vz].every(Number.isFinite), 'balón no finito');
  for (const p of s.players) {
    assert.ok(Number.isFinite(p.pos.x + p.pos.y + p.vel.x + p.vel.y), `${p.id} sin posición`);
    assert.ok(Math.abs(p.pos.x) <= s.pitch.length / 2 + 1 && Math.abs(p.pos.y) <= s.pitch.width / 2 + 1, `${p.id} fuera del campo`);
    assert.ok(p.energy >= 0 && p.energy <= 100 && p.rating >= 0 && p.rating <= 10);
  }
  if (s.ballOwnerId) assert.ok(s.players.some((p) => p.id === s.ballOwnerId), 'el dueño del balón no está en el campo');
}

test('poste y larguero: el balón rebota hacia el campo y pierde velocidad', () => {
  const pitch = M.pitches.oficial;
  for (const [y, z, name] of [[pitch.goalWidth / 2, 0.5, 'poste'], [0, pitch.goalHeight, 'larguero']] as const) {
    let ball = { x: pitch.length / 2 - 3, y, z, vx: 30, vy: 0, vz: 0, curl: 0 };
    let hit = false;
    for (let i = 0; i < 60 && !hit; i++) { const next = stepBall(ball, pitch, M.fixedDt); ball = next.ball; hit = next.events.some((e) => e.type === 'rebote'); }
    assert.ok(hit, `${name}: sin rebote`);
    assert.ok(ball.vx < 0, `${name}: no vuelve al campo`);
    assert.ok(Math.hypot(ball.vx, ball.vy, ball.vz) < 30, `${name}: gana velocidad`);
  }
});

test('misma semilla y entradas, mismo partido; guardar a mitad y reanudar no cambia el final', () => {
  const play = (cut: boolean) => {
    let s = create(11);
    const input = masher(5);
    for (let i = 0; s.phase !== 'final' && i < 40_000; i++) {
      stepMatch(s, input());
      if (cut && i % 1500 === 700) s = JSON.parse(JSON.stringify(s)) as MatchState;
    }
    assert.equal(s.phase, 'final');
    return s;
  };
  const whole = play(false);
  assert.deepEqual(play(true), whole);
  assert.notDeepEqual((() => { const s = create(12); runMatch(s); return s.ball; })(), whole.ball);
});

test('en cada instante el estado es válido y nadie manda a más perseguidores de los permitidos', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const s = create(seed);
    const input = masher(seed);
    for (let i = 0; s.phase !== 'final' && i < 40_000; i++) {
      stepMatch(s, input());
      if (i % 20) continue;
      valid(s);
      const chasers = [...chooseChasers(s)];
      for (const side of ['local', 'visitante'] as const) {
        const n = chasers.filter((id) => s.players.find((p) => p.id === id)?.side === side).length;
        // Con el balón suelto se suma el receptor del pase.
        assert.ok(n <= M.mentalities[s.teams[side].mentality].pressers + 1, `${n} perseguidores`);
      }
    }
  }
});

test('regate: el hábil supera más a menudo, cuesta energía y no se puede encadenar sin pausa', () => {
  const wins = (mine: number, theirs: number) => {
    let n = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const s = create(seed, mine, theirs);
      const p = s.players.find((o) => o.id === 'L9')!;
      const r = s.players.find((o) => o.id === 'V3')!;
      p.pos = { x: 0, y: 0 }; r.pos = { x: 1.5, y: 0 };
      s.phase = 'en-juego'; s.ballOwnerId = p.id; p.actionLock = p.touchLock = 0;
      const before = p.energy;
      dribbleMove(s, p, { x: 1, y: 0 }, false);
      assert.ok(p.energy < before);
      if (s.ballOwnerId === p.id) n++;
      const after = p.energy;
      dribbleMove(s, p, { x: 1, y: 0 }, false);
      assert.equal(p.energy, after, 'sin pausa no hay segundo regate');
    }
    return n;
  };
  const [good, bad] = [wins(92, 70), wins(65, 92)];
  assert.ok(good > bad + 40 && good < 195 && bad > 20, `${good} ${bad}`);
});

test('tras un gol, los del goleador acaban a su lado', () => {
  const s = create(3, 90, 60, false, 120);
  runMatch(s, (m) => m.phase === 'gol' && m.events.findLast((e) => e.type === 'gol')?.playerId !== null);
  runMatch(s, (m) => m.phase !== 'gol' || m.phaseTimer < 0.1);
  const goal = s.events.findLast((e) => e.type === 'gol')!;
  const star = s.players.find((p) => p.id === goal.playerId)!;
  const close = s.players.filter((p) => p.side === star.side && Math.hypot(p.pos.x - star.pos.x, p.pos.y - star.pos.y) < 6).length;
  assert.ok(close >= 3, `${close} celebran juntos`);
});

test('solo controlas a tu jugador, y si te quedas quieto el equipo presiona igual', () => {
  const s = create(21, 78, 78, true, 120);
  let pressed = 0, needed = 0;
  for (let i = 0; s.phase !== 'final' && i < 40_000; i++) {
    stepMatch(s);
    assert.ok(s.controlledPlayerId === 'L9' || s.controlledPlayerId === null);
    const owner = s.players.find((p) => p.id === s.ballOwnerId);
    if (owner?.side !== 'visitante' || s.phase !== 'en-juego') continue;
    const chasers = chooseChasers(s);
    assert.ok(!chasers.has('L9'));
    needed++;
    if ([...chasers].some((id) => id.startsWith('L'))) pressed++;
  }
  assert.ok(needed > 500 && pressed === needed, `${pressed} de ${needed}`);
});
