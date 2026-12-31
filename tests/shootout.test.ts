import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMatch } from '../src/engine/match/setup.ts';
import { createShootout, runShootout, shootoutWinner, stepShootout } from '../src/engine/match/shootout.ts';
import { runMatch, stepMatch } from '../src/engine/match/step.ts';
import { pass } from '../src/engine/match/kicks.ts';
import { isOffside } from '../src/engine/match/geometry.ts';
import type { MatchInput, MatchState } from '../src/types/index.ts';
import { sheet } from './team.ts';

const game = (seed: number, user = false): MatchState => {
  const home = sheet('L', 76);
  if (user) home.starters[9]!.id = 'user';
  return createMatch({ id: 'x', competitionId: 'x', seed, home, away: sheet('V', 76), userId: user ? 'user' : null });
};
const y = true, n = false;
test('la tanda se decide cuando toca', () => {
  assert.equal(shootoutWinner({ local: [y, y, y], visitante: [n, n, n] }), 'local');
  assert.equal(shootoutWinner({ local: [y, y, y], visitante: [n, n] }), null);
  assert.equal(shootoutWinner({ local: [y, y, y, y, y], visitante: [y, y, y, y] }), null);
  assert.equal(shootoutWinner({ local: [y, y, y, y, y], visitante: [y, y, y, y, n] }), 'local');
  assert.equal(shootoutWinner({ local: [y, y, y, y, y, n], visitante: [y, y, y, y, y] }), null);
  assert.equal(shootoutWinner({ local: [y, y, y, y, y, n], visitante: [y, y, y, y, y, y] }), 'visitante');
});
test('las tandas acaban, no tocan el marcador y se marca como en la realidad', () => {
  let goals = 0, kicks = 0, local = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const m = game(seed * 31);
    m.phase = 'final';
    const s = createShootout(m);
    if (runShootout(s) === 'local') local++;
    assert.equal(s.stage, 'fin');
    assert.equal(m.teams.local.goals + m.teams.visitante.goals, 0);
    for (const k of [...s.kicks.local, ...s.kicks.visitante]) { kicks++; if (k) goals++; }
  }
  if (process.env.VER) console.log('acierto', (goals / kicks).toFixed(2), 'gana local', local);
  assert.ok(goals / kicks > 0.62 && goals / kicks < 0.88, `${goals / kicks}`);
  assert.ok(local > 8 && local < 32);
});
test('en la tanda tiras tú el tercero y tu disparo cuenta', () => {
  const s = createShootout(Object.assign(game(5, true), { phase: 'final' }));
  let mine = 0;
  for (let i = 0; i < 60 * 200 && s.stage !== 'fin'; i++) {
    const me = s.takerId === 'user' && s.stage === 'listo';
    if (me && s.timer > 0.5) mine++;
    stepShootout(s, { move: { x: 0, y: 1 }, sprint: false, shield: false, command: me && s.timer > 0.5 ? { type: 'tiro', power: 0.6, curl: 0 } : null });
  }
  assert.equal(s.stage, 'fin');
  assert.equal(s.order.local[2], 'user');
  assert.ok(mine >= 1);
});
test('en un penalti el portero no se adelanta, tires de la palanca que tires', () => {
  for (const x of [1, -1]) for (const seed of [3, 5, 8]) {
    const home = sheet('L', 76);
    home.starters[0]!.id = 'user';
    const m = createMatch({ id: 'x', competitionId: 'x', seed, home, away: sheet('V', 76), userId: 'user' });
    const s = createShootout(Object.assign(m, { phase: 'final' as const }));
    const L = m.pitch.length / 2;
    for (let i = 0; i < 60 * 60 && s.stage !== 'fin'; i++) {
      stepShootout(s, { move: { x, y: 0 }, sprint: true, shield: false, command: null });
      const k = s.match.players.find((p) => p.id !== s.takerId)!;
      assert.ok(L - Math.abs(k.pos.x) < 0.5, `${s.stage}: ${L - Math.abs(k.pos.x)}`);
    }
  }
});
test('tus barridas se pitan, y dentro de tu área son penalti', () => {
  let fouls = 0, pens = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const m = game(seed * 7, true);
    while (m.phase !== 'en-juego') stepMatch(m);
    const me = m.players.find((p) => p.id === 'user')!;
    const foe = m.players.find((p) => p.side === 'visitante' && p.position === 'DC')!;
    const L = m.pitch.length / 2;
    foe.pos = { x: -L + 9, y: 3 }; foe.vel = { x: -4, y: 0 }; me.pos = { x: -L + 10, y: 3 }; me.facing = Math.PI;
    Object.assign(m, { controlledPlayerId: 'user', ballOwnerId: foe.id, takerId: null, ownerImmune: 0, pass: null, shot: null });
    stepMatch(m, { move: { x: 0, y: 0 }, sprint: false, shield: false, command: { type: 'barrida' } });
    if (m.events.some((e) => e.type === 'falta' && e.playerId === 'user')) { fouls++; if (m.setPiece?.type === 'penalti' && m.setPiece.side === 'visitante') pens++; }
  }
  assert.ok(fouls >= 18 && fouls <= 48, `${fouls} de 60`);
  assert.equal(pens, fouls);
});
test('el balón recién recibido se controla antes de soltarlo, y se patea desde el pie', () => {
  const m = game(9, true);
  while (m.phase !== 'en-juego') stepMatch(m);
  const me = m.players.find((p) => p.id === 'user')!;
  m.players = [me, m.players.find((p) => p.side === 'local' && p.position === 'MC')!, m.players.find((p) => p.side === 'visitante' && p.position === 'POR')!];
  Object.assign(m, { controlledPlayerId: 'user', takerId: null, ballOwnerId: null, pass: null, shot: null });
  me.pos = { x: 10, y: 0 }; me.vel = { x: 0, y: 0 };
  m.players[1]!.pos = { x: 0, y: 12 };
  Object.assign(m.ball, { x: 4, y: 0, z: 0, vx: 9, vy: 0, vz: 0 });
  let got = -1, left = -1;
  for (let i = 0; i < 180 && left < 0; i++) {
    const mine = m.ballOwnerId === 'user';
    stepMatch(m, { move: { x: 0, y: 0 }, sprint: false, shield: false, command: { type: 'pase', kind: 'raso', power: 0.5 } });
    if (got < 0 && m.ballOwnerId === 'user') got = i;
    if (mine && m.ballOwnerId !== 'user') { left = i; assert.ok(Math.hypot(m.ball.x - me.pos.x, m.ball.y - me.pos.y) < 1.6); }
  }
  assert.ok(got >= 0 && left - got >= 12, `recibe ${got}, suelta ${left}`);
});
test('fuera de juego: se pita al adelantado y no en los saques', () => {
  const m = game(9);
  while (m.phase !== 'en-juego') stepMatch(m);
  const [from, to] = m.players.filter((p) => p.side === 'local' && p.position !== 'POR');
  const setup = () => {
    m.phase = 'en-juego'; m.events = [];
    m.players.forEach((p) => { if (p.side === 'visitante' && p.position !== 'POR') p.pos = { x: 10 + Math.abs(p.pos.y) * 0.05, y: p.pos.y }; });
    from!.pos = { x: 5, y: 0 }; to!.pos = { x: 25, y: 0 };
    Object.assign(m.ball, { x: 5.4, y: 0, z: 0, vx: 0, vy: 0 }); m.ballOwnerId = from!.id;
  };
  setup();
  assert.ok(isOffside(m, to!));
  pass(m, from!, to!, 'raso', { x: 26, y: 0 });
  assert.ok(m.pass!.offside.includes(to!.id));
  Object.assign(m.ball, { x: to!.pos.x, y: 0, vx: 1, vy: 0 });
  stepMatch(m);
  assert.equal(m.events.at(-1)?.type, 'fuera-de-juego');
  assert.equal(m.setPiece?.side, 'visitante');
  setup();
  m.restart = true;
  pass(m, from!, to!, 'raso', { x: 26, y: 0 });
  assert.equal(m.pass!.offside.length, 0);
  let calls = 0;
  for (let seed = 1; seed <= 6; seed++) { const g = game(seed); runMatch(g); calls += g.events.filter((e) => e.type === 'fuera-de-juego').length; }
  if (process.env.VER) console.log('fueras de juego por partido', calls / 6);
  assert.ok(calls / 6 < 7);
});

test('penalti: se apunta con la palanca y se tira como siempre; el portero elige sin moverse', () => {
  const idle = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };
  let saves = 0, same = 0, otherSaves = 0;
  for (let seed = 1; seed <= 80; seed++) {
    const s = createShootout(Object.assign(game(seed), { phase: 'final', humans: ['local', 'visitante'] }) as MatchState);
    const k = s.match.penalty!;
    const [taker, keeper] = [s.match.players.find((p) => p.id === k.takerId)!, s.match.players.find((p) => p.id === k.keeperId)!];
    const [at, from] = [{ ...keeper.pos }, { ...taker.pos }];
    const first = s.turn === 'local';
    const guess = seed % 2 ? 1 : -1;
    const step = (foot: object, gloves: object) => stepShootout(s, { ...idle, ...(first ? foot : gloves) }, { ...idle, ...(first ? gloves : foot) });
    const up = { move: { x: 0, y: 1 } }, dive = { move: { x: 0, y: guess } };
    for (let i = 0; i < 60; i++) { step({ ...up, shotCharge: i / 90 }, dive); assert.deepEqual([keeper.pos, taker.pos], [at, from]); }
    // Quien para no necesita botón, y pulsarlo no hace nada.
    step(up, { ...dive, command: { type: 'barrida' } });
    assert.equal(k.stage, 'apunta');
    // Aunque sueltes la palanca, se queda lo elegido.
    step({ command: { type: 'tiro', power: 0.6, curl: 0 } }, {});
    while ((k.stage as string) === 'carrera') { step({}, {}); if (s.stage === 'listo') assert.deepEqual(keeper.pos, at); }
    assert.deepEqual([k.aim, k.dive], [1, guess]);
    assert.ok(s.match.ball.vy > 0, 'el balón va a donde apuntaba');
    for (let i = 0; i < 25; i++) step({}, {});
    assert.ok((keeper.pos.y - at.y) * guess > 0.8, `se lanza ${keeper.pos.y - at.y}`);
    while (s.stage === 'vuelo') step({}, {});
    const saved = s.match.events.some((e) => e.type === 'parada');
    if (guess === 1) { same++; if (saved) saves++; } else if (saved) otherSaves++;
  }
  assert.equal(otherSaves, 0);
  assert.ok(saves / same > 0.45 && saves / same < 0.95, `${saves} de ${same}`);
});

test('penalti en el partido: tu portero espera, y luego vuelves a llevar a un jugador de campo', () => {
  const idle = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };
  const m = game(3);
  m.humans = ['local'];
  while (m.phase !== 'en-juego') stepMatch(m);
  Object.assign(m, { phase: 'balon-parado', phaseTimer: 0.5, staged: false, ballOwnerId: null, pass: null, shot: null, setPiece: { type: 'penalti', side: 'visitante', at: { x: -(m.pitch.length / 2 - 11), y: 0 } } });
  while (!m.penalty || m.phase !== 'en-juego') stepMatch(m);
  const keeper = m.players.find((p) => p.id === m.penalty!.keeperId)!;
  assert.equal(m.controlledPlayerId, keeper.id);
  const at = { ...keeper.pos };
  while (m.penalty?.stage !== 'tirado') { assert.deepEqual(keeper.pos, at); stepMatch(m, { ...idle, move: { x: 0, y: -1 } }); }
  assert.equal(m.penalty.dive, -1);
  // Vuelve a uno de campo. Más tarde puede tocarte otra vez el portero, pero solo si tiene él el balón.
  let field = 0;
  for (let i = 0; i < 900; i++) { stepMatch(m); if (m.phase === 'en-juego' && m.ballOwnerId !== keeper.id && m.pass?.toId !== keeper.id && m.controlledPlayerId !== keeper.id) field++; }
  assert.ok(field > 300, `${field}`);
});

test('penalti: cada botón pega a su manera', () => {
  const idle = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };
  const top = (command: MatchInput['command']) => {
    let height = 0, speed = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = createShootout(Object.assign(game(seed), { phase: 'final', humans: ['local', 'visitante'] }) as MatchState);
      const both = { ...idle, move: { x: 0, y: 1 }, command };
      const stay = { ...idle, move: { x: 0, y: -1 } };
      const [a, b] = s.turn === 'local' ? [both, stay] : [stay, both];
      while (s.stage === 'listo') stepShootout(s, a, b);
      speed += Math.hypot(s.match.ball.vx, s.match.ball.vy) / 12;
      let z = 0;
      while (s.stage === 'vuelo') { z = Math.max(z, s.match.ball.z); stepShootout(s, idle, idle); }
      height += z / 12;
    }
    return { height, speed };
  };
  const [hard, placed, chip] = [top({ type: 'tiro', power: 0.7, curl: 0 }), top({ type: 'pase', kind: 'raso', power: 0.7 }), top({ type: 'elevado', power: 0.5 })];
  assert.ok(hard.speed > placed.speed && placed.speed > chip.speed, JSON.stringify([hard, placed, chip]));
  assert.ok(chip.height > hard.height && hard.height > placed.height, JSON.stringify([hard, placed, chip]));
});
