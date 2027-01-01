import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { receiverFor } from '../src/engine/match/kicks.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { assisted } from '../src/engine/match/aid.ts';
import { NO_INPUT, stepMatch } from '../src/engine/match/step.ts';
import { addedMinutes } from '../src/engine/match/time.ts';
import { autoSwitch } from '../src/engine/match/duel.ts';
import { changeFilm, offsideFilm } from '../src/app/films.ts';
import { capture, restartSpot } from '../src/app/live.ts';
import type { MatchState, Side } from '../src/types/index.ts';
import { sheet } from './team.ts';

const five = (id: string) => { const t = sheet(id, 80); return { ...t, starters: t.starters.slice(0, 5) }; };
const match = (seed: number, street = false): MatchState => {
  const m = createMatch({ id: 'x', competitionId: 'x', seed, home: street ? five('L') : sheet('L', 80), away: street ? five('V') : sheet('V', 80), street });
  while (m.phase !== 'en-juego') stepMatch(m);
  return m;
};
type Type = NonNullable<MatchState['setPiece']>['type'];
const stage = (m: MatchState, type: Type, side: Side, at: { x: number; y: number }): number => {
  Object.assign(m, { phase: 'balon-parado', phaseTimer: 1.5, staged: false, ballOwnerId: null, pass: null, shot: null, setPiece: { type, side, at } });
  let ticks = 0;
  while (!m.staged) { stepMatch(m); ticks++; }
  return ticks;
};
const from = (m: MatchState, x: number, side: Side) => m.pitch.length / 2 - x * (side === 'local' ? 1 : -1);
const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

test('cada balón parado coloca a los dos equipos como pide la jugada', () => {
  for (const side of ['local', 'visitante'] as const) for (const near of [1, -1]) {
    const d = side === 'local' ? 1 : -1;
    const m = match(7);
    const L = m.pitch.length / 2;
    const W = m.pitch.width / 2;
    const spots: [Type, { x: number; y: number }][] = [['corner', { x: d * (L - 0.3), y: near * (W - 0.3) }], ['penalti', { x: d * (L - 11), y: 0 }], ['banda', { x: d * 12, y: near * (W - 0.2) }], ['puerta', { x: -d * (L - 5.5), y: near * 5 }], ['falta', { x: d * (L - 22), y: near * 6 }], ['falta', { x: -d * 10, y: near * 20 }], ['falta', { x: d * (L - 25), y: near * 28 }]];
    for (const [type, at] of spots) {
      stage(m, type, side, at);
      const field = m.players.filter((p) => p.position !== 'POR');
      const mine = field.filter((p) => p.side === side && p.id !== m.ballOwnerId);
      const theirs = field.filter((p) => p.side !== side);
      assert.ok(m.players.every((p) => Math.abs(p.pos.x) <= L + 0.5 && Math.abs(p.pos.y) <= W + 0.5), `${type}: dentro del campo`);
      assert.ok(far(m.players.find((p) => p.id === m.ballOwnerId)!.pos, at) < (type === 'penalti' ? 3 : 0.7), `${type}: alguien saca`);
      const min = type === 'banda' ? 3 : 7.5;
      assert.ok(theirs.every((p) => far(p.pos, at) >= min || type === 'penalti'), `${type}: distancia ${Math.min(...theirs.map((p) => far(p.pos, at)))}`);
      const inBox = (p: { pos: { x: number; y: number } }) => from(m, p.pos.x, side) < 16.5 && Math.abs(p.pos.y) < 20.2;
      if (type === 'corner') { assert.ok(mine.filter(inBox).length >= 5); assert.ok(theirs.filter(inBox).length >= 7); }
      if (type === 'penalti') { assert.equal(field.filter((p) => p.id !== m.ballOwnerId && inBox(p)).length, 0); assert.ok(field.every((p) => p.id === m.ballOwnerId || far(p.pos, at) > 9.1)); }
      if (type === 'banda') assert.ok(mine.filter((p) => far(p.pos, at) < 13).length >= 3);
      if (type === 'puerta') assert.ok(theirs.every((p) => L + p.pos.x * d >= 18));
      if (type === 'falta' && far(at, { x: d * L, y: 0 }) < 27) { assert.equal(m.wall!.length, 4); assert.ok(mine.filter(inBox).length >= 4); }
      // Nadie se mueve hasta que se pita, y luego se juega.
      const before = m.players.map((p) => ({ ...p.pos }));
      const owner = m.ballOwnerId;
      while (m.phase !== 'en-juego') { assert.deepEqual(m.players.map((p) => p.pos), before); stepMatch(m); }
      assert.equal(m.ballOwnerId, owner);
      m.wall = [];
    }
  }
});
test('en el barrio también se coloca todo el mundo', () => {
  const m = match(3, true);
  stage(m, 'penalti', 'local', { x: m.pitch.length / 2 - 8, y: 0 });
  assert.ok(m.players.every((p) => Math.abs(p.pos.x) <= m.pitch.length / 2 && Math.abs(p.pos.y) <= m.pitch.width / 2));
  assert.ok(m.players.filter((p) => p.position !== 'POR' && p.id !== m.ballOwnerId).every((p) => m.pitch.length / 2 - p.pos.x > 7));
});

test('cambiar de jugador: va al más cercano al balón, respeta tu elección y en la carrera no existe', () => {
  const order = { ...NO_INPUT, command: { type: 'cambiar' as const } };
  const m = match(5);
  m.humans = ['local'];
  const rival = m.players.find((p) => p.side === 'visitante' && p.position === 'DFC')!;
  const hold = () => { m.ballOwnerId = rival.id; rival.think = 9; m.ownerImmune = 9; };
  const rank = () => m.players.filter((p) => p.side === 'local' && p.position !== 'POR').sort((a, b) => far(a.pos, m.ball) - far(b.pos, m.ball)).map((p) => p.id);
  const press = () => { hold(); const order1 = rank(); stepMatch(m, order); return order1; };
  hold(); stepMatch(m);
  // Llevando a uno lejano, salta al más cercano; llevando al más cercano, al siguiente.
  m.controlledPlayerId = rank().at(-1)!;
  assert.equal(press()[0], m.controlledPlayerId);
  assert.equal(press()[1], m.controlledPlayerId);
  const chosen = m.controlledPlayerId;
  for (let i = 0; i < 120; i++) { hold(); stepMatch(m); }
  assert.equal(m.controlledPlayerId, chosen, 'dos segundos después sigue siendo el tuyo');
  // Con el balón en tu equipo, mandas en quien lo tiene.
  m.ballOwnerId = 'L9'; m.ownerImmune = 9;
  stepMatch(m, order);
  const owner = m.players.find((p) => p.id === m.ballOwnerId);
  if (owner?.side === 'local') assert.equal(m.controlledPlayerId, owner.id);

  const solo = createMatch({ id: 'x', competitionId: 'x', seed: 5, home: sheet('L', 80), away: sheet('V', 80), userId: 'L9' });
  const mine = solo.controlledPlayerId;
  for (let i = 0; i < 400; i++) stepMatch(solo, order);
  assert.equal(solo.controlledPlayerId, mine);
});

test('a por tu pase vas solo aunque el pulgar siga empujando; con un balón suelto mandas tú', () => {
  const m = match(9);
  const me = m.players.find((p) => p.side === 'local' && p.position !== 'POR')!;
  me.pos = { x: 0, y: 0 };
  Object.assign(m, { ballOwnerId: null, shot: null, controlledPlayerId: me.id, pass: { fromId: 'nadie', toId: me.id, side: 'local', age: 0, offside: [] } });
  Object.assign(m.ball, { x: -14, y: 5, z: 0, vx: 13, vy: 0, vz: 0, curl: 0 });
  for (const stick of [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 }]) assert.ok(assisted(m, me, stick).y > 0.5, 'va hacia la línea del pase');
  m.pass!.age = 2;
  assert.ok(assisted(m, me, { x: 1, y: 0 }).x > assisted(m, me, { x: 0, y: 0 }).x, 'pasado un momento, matizas el rumbo');
  m.pass = null; m.ball.x = -4;
  assert.deepEqual(assisted(m, me, { x: 0, y: -1 }), { x: 0, y: -1 });
  m.ball.x = -30;
  assert.deepEqual(assisted(m, me, { x: 1, y: 0 }), { x: 1, y: 0 }, 'un balón lejano no tira de ti');
});

test('mantener B presiona: tu jugador llega solo y roba más que si te quedas mirando', () => {
  const steals = (press: boolean): number => {
    let won = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const m = match(seed);
      const me = m.players.find((p) => p.id === 'L9')!;
      const foe = m.players.find((p) => p.id === 'V5')!;
      m.players = [me, foe, ...m.players.filter((p) => p.position === 'POR')];
      Object.assign(m, { controlledPlayerId: me.id, ballOwnerId: foe.id, pass: null, shot: null, ownerImmune: 0, still: [foe.id] });
      me.pos = { x: 0, y: 0 }; foe.pos = { x: 7, y: 4 }; Object.assign(m.ball, { x: 6.5, y: 4, z: 0, vx: 0, vy: 0, vz: 0 });
      for (let i = 0; i < 240 && m.phase === 'en-juego'; i++) { foe.think = 9; stepMatch(m, { ...NO_INPUT, press }); if (m.ballOwnerId === me.id) { won++; break; } }
    }
    return won;
  };
  assert.equal(steals(false), 0);
  const won = steals(true);
  assert.ok(won >= 8 && won < 24, `${won} de 24`);
});

test('C levanta el balón: vaselina de frente, centro por fuera y cambio de juego lejos', () => {
  const kick = (x: number, y: number): MatchState => {
    const m = match(4);
    const me = m.players.find((p) => p.id === 'L9')!;
    m.players.filter((p) => p !== me).forEach((p) => { if (Math.hypot(p.pos.x - x, p.pos.y - y) < 5) p.pos = { x: -20, y: 0 }; });
    me.pos = { x, y }; me.facing = 0;
    Object.assign(m, { controlledPlayerId: me.id, ballOwnerId: me.id, ownerImmune: 5, pass: null, shot: null });
    Object.assign(m.ball, { x: x + 0.5, y, z: 0 });
    stepMatch(m, { ...NO_INPUT, command: { type: 'elevado' } });
    return m;
  };
  const L = BALANCE_CONFIG.match.pitches.oficial.length / 2;
  const chip = kick(L - 20, 2);
  assert.ok(chip.shot && chip.ball.vz > 4, 'vaselina');
  const cross = kick(L - 12, 26);
  assert.ok(cross.pass && !cross.shot && cross.ball.vz > 3, 'centro');
  const long = kick(-10, 10);
  assert.ok(long.pass && !long.shot && long.ball.vz > 3, 'cambio de juego');
});

test('potencia del pase: elige al que está a esa distancia y perdona pasarse un poco', () => {
  const play = (power: number, gap: number) => {
    let ok = 0, speed = 0, kind = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const m = match(seed);
      const me = m.players.find((p) => p.id === 'L9')!;
      const mate = m.players.find((p) => p.id === 'L6')!;
      m.players = [me, mate, ...m.players.filter((p) => p.position === 'POR')];
      Object.assign(m, { controlledPlayerId: me.id, ballOwnerId: me.id, ownerImmune: 9, pass: null, shot: null, still: [mate.id], offside: false });
      me.pos = { x: -20, y: 0 }; mate.pos = { x: -20 + gap, y: 0 }; mate.vel = { x: 0, y: 0 }; me.facing = 0; Object.assign(m.ball, { x: -19.5, y: 0, z: 0 });
      stepMatch(m, { ...NO_INPUT, command: { type: 'pase', kind: 'raso', power } });
      speed += Math.hypot(m.ball.vx, m.ball.vy) / 20; kind += m.pass ? 1 : 0;
      for (let i = 0; i < 260 && m.phase === 'en-juego' && !m.ballOwnerId; i++) stepMatch(m);
      if (m.ballOwnerId === mate.id) ok++;
    }
    return { ok, speed, kind };
  };
  // A 20 m lo justo es media barra: hasta 0,8 sigue saliendo igual de bien.
  const right = play(0.5, 20), over = play(0.78, 20), tap = play(0.05, 20), short = play(0.2, 20);
  assert.ok(right.ok >= 17 && over.ok >= 17 && tap.ok >= 17, `${right.ok} ${over.ok} ${tap.ok}`);
  assert.ok(over.speed > right.speed + 3, 'más barra, más rápido');
  const full = play(1, 12), long = play(1, 30);
  assert.ok(full.speed > 32 && long.speed > 32, `a tope sale fuerte de cerca y de lejos: ${full.speed} ${long.speed}`);
  assert.ok(full.ok >= 17 && long.ok >= 17, `y se controla: ${full.ok} ${long.ok}`);
  assert.ok(short.speed < right.speed - 1, 'corto llega más flojo');
  assert.ok(play(0.9, 12).speed > play(0.4, 12).speed + 1, 'muy pasado va más fuerte');

  const m = match(2);
  const me = m.players.find((p) => p.id === 'L9')!;
  const [near, far] = ['L6', 'L7'].map((id) => m.players.find((p) => p.id === id)!);
  m.players = [me, near!, far!];
  me.pos = { x: -25, y: 0 }; near!.pos = { x: -15, y: 1 }; far!.pos = { x: 5, y: -1 }; me.facing = 0;
  assert.equal(receiverFor(m, me, { x: 1, y: 0 }, 'raso', 0.25)!.id, near!.id);
  assert.equal(receiverFor(m, me, { x: 1, y: 0 }, 'raso', 0.8)!.id, far!.id);
});

test('el portero atrapa lo que le llega y despeja lo imposible', () => {
  const held = (vx: number, y: number): number => {
    let hands = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const m = match(seed);
      const keeper = m.players.find((p) => p.side === 'visitante' && p.position === 'POR')!;
      const L = m.pitch.length / 2;
      const shooter = m.players.find((p) => p.id === 'L9')!;
      m.players = [shooter, keeper];
      shooter.pos = { x: L - 22, y: 0 }; keeper.pos = { x: L - 1.5, y: 0 };
      Object.assign(m, { ballOwnerId: null, pass: null, shot: { shooterId: shooter.id, side: 'local', xg: 0.1, keeperActed: false, reaction: 0 } });
      Object.assign(m.ball, { x: L - 21, y: 0, z: 0.5, vx, vy: y * vx / 20, vz: 3.2, curl: 0 });
      for (let i = 0; i < 150 && m.phase === 'en-juego' && !m.ballOwnerId; i++) stepMatch(m);
      if (keeper.hands) { hands++; stepMatch(m); assert.ok(m.ball.z > 0.4, 'el balón va en las manos'); }
    }
    return hands;
  };
  const easy = held(19, 0.4), hard = held(33, 2.8);
  assert.ok(easy >= 28, `fácil: ${easy} de 40`);
  assert.ok(hard < easy - 10, `difícil: ${hard} de 40`);
});

/** Un rival conduce por el centro; `a` y `b` son de los nuestros y los demás quedan lejos. */
const defending = (switching?: 'auto' | 'sueltos' | 'manual') => {
  const m = match(21);
  m.humans = ['local'];
  if (switching) m.switching = switching;
  const mine = m.players.filter((p) => p.side === 'local' && p.position !== 'POR');
  const rival = m.players.find((p) => p.side === 'visitante' && p.position !== 'POR')!;
  for (const p of mine) { p.pos = { x: 45, y: 30 }; p.vel = { x: 0, y: 0 }; }
  const [a, b] = mine as [typeof rival, typeof rival];
  rival.pos = { x: 0, y: 0 }; rival.vel = { x: 0, y: 0 };
  Object.assign(m.ball, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 });
  Object.assign(m, { phase: 'en-juego', ballOwnerId: rival.id, pass: null, shot: null, controlledPlayerId: a.id });
  return { m, a, b, rival, run: (n: number) => { for (let i = 0; i < n; i++) autoSwitch(m); return m.controlledPlayerId; } };
};

test('cambio automático: si te superan, te da a quien está entre el balón y tu portería', () => {
  const { a, b, run } = defending();
  a.pos = { x: 5, y: 0 }; b.pos = { x: -7, y: 0 };
  assert.equal(run(90), b.id, 'aunque el superado esté más cerca del balón');
});

test('cambio automático: no baila entre dos iguales ni te quita al jugador en pleno duelo', () => {
  const { a, b, run } = defending();
  a.pos = { x: -8, y: 3 }; b.pos = { x: -7.6, y: -3 };
  assert.equal(run(180), a.id, 'una ventaja mínima no basta');
  a.pos = { x: -1.5, y: 1.5 }; b.pos = { x: -1.6, y: 0 };
  assert.equal(run(180), a.id, 'estás encima del rival');
});

test('cambio automático: en un balón suelto llevas a quien llega antes, según el modo elegido', () => {
  const setup = (mode: 'auto' | 'sueltos' | 'manual', loose: boolean) => {
    const d = defending(mode);
    d.a.pos = { x: -25, y: 20 }; d.b.pos = { x: -6, y: 0 };
    if (loose) d.m.ballOwnerId = null;
    return d.run(90) === d.b.id;
  };
  assert.deepEqual([setup('auto', false), setup('auto', true)], [true, true]);
  assert.deepEqual([setup('sueltos', false), setup('sueltos', true)], [false, true]);
  assert.deepEqual([setup('manual', false), setup('manual', true)], [false, false]);
});

/** Pase tuyo raso y fuerte por el centro; devuelve quién acaba con el balón. */
const rolling = (toId: string | null, mateAt: { x: number; y: number }) => {
  let got = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const m = match(seed);
    m.humans = ['local'];
    const me = m.players.find((p) => p.id === 'L9')!, mate = m.players.find((p) => p.id === 'L6')!, other = m.players.find((p) => p.id === 'L7')!;
    m.players = [me, mate, other];
    me.pos = { x: -30, y: 0 }; mate.pos = { ...mateAt }; other.pos = { x: -40, y: 38 };
    for (const p of m.players) p.vel = { x: 0, y: 0 };
    me.touchLock = 0.4;
    Object.assign(m, { controlledPlayerId: me.id, ballOwnerId: null, shot: null, pass: { fromId: me.id, toId, side: 'local', age: 0, offside: [] } });
    Object.assign(m.ball, { x: -29, y: 0, z: 0, vx: 32, vy: 0, vz: 0, curl: 0 });
    for (let i = 0; i < 90 && !m.ballOwnerId; i++) stepMatch(m);
    if (m.ballOwnerId === mate.id) got++;
  }
  return got;
};
test('un pase tuyo no rebota en un compañero ni se le escapa por centímetros', () => {
  assert.equal(rolling('L6', { x: -10, y: 0.5 }), 20, 'iba para él');
  assert.equal(rolling('L7', { x: -10, y: 0.5 }), 20, 'iba para otro, pero se cruza');
  assert.equal(rolling(null, { x: -8, y: 1.6 }), 20, 'no iba para nadie y pasa a su lado');
});

test('parado con el balón te lo quitan limpio; la falta es la excepción', () => {
  let fouls = 0, clean = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const m = match(seed);
    const me = m.players.find((p) => p.id === 'L9')!;
    const rival = m.players.find((p) => p.id === 'V4')!;
    me.pos = { x: 0, y: 0 }; me.vel = { x: 0, y: 0 }; rival.pos = { x: 1, y: 0 };
    m.players = [me, rival];
    Object.assign(m, { humans: ['local'], takerId: null, controlledPlayerId: me.id, ballOwnerId: me.id, ownerImmune: 0, pass: null, shot: null, setPiece: null });
    Object.assign(m.ball, { x: 0.5, y: 0, z: 0 });
    for (let i = 0; i < 600 && m.ballOwnerId === me.id; i++) stepMatch(m, NO_INPUT);
    if (m.phase !== 'en-juego' || m.setPiece) fouls++; else if (m.ballOwnerId !== me.id) clean++;
  }
  assert.ok(fouls <= 5 && clean >= 50, `faltas ${fouls}, limpios ${clean}`);
});

test('el toque largo al deslizar corriendo no se te escapa', () => {
  const m = match(6);
  const me = m.players.find((p) => p.id === 'L9')!;
  me.pos = { x: -40, y: 0 }; me.facing = 0; m.players = [me];
  Object.assign(m, { humans: ['local'], takerId: null, controlledPlayerId: me.id, ballOwnerId: me.id, ownerImmune: 9, pass: null, shot: null });
  Object.assign(m.ball, { x: -39.5, y: 0, z: 0 });
  const run = { ...NO_INPUT, move: { x: 1, y: 0 }, sprint: true };
  for (let i = 0; i < 50; i++) stepMatch(m, run);
  stepMatch(m, { ...run, command: { type: 'regate', long: true } });
  let gap = 0, steps = 0;
  for (; steps < 400 && m.ballOwnerId !== me.id; steps++) { stepMatch(m, run); gap = Math.max(gap, m.ball.x - me.pos.x); }
  assert.ok(gap > 1 && gap < 3, `se separa ${gap}`);
  assert.ok(steps > 66 && steps < 114, `vuelve a tenerla entre 1,1 y 1,9 segundos: ${steps / 60}`);
});

test('el balón largo no se lo queda el compañero que tienes pegado', () => {
  const m = match(6);
  const me = m.players.find((p) => p.id === 'L9')!;
  const mate = m.players.find((p) => p.id === 'L8')!;
  const far = m.players.find((p) => p.id === 'L10')!;
  me.pos = { x: -20, y: 0 }; me.facing = 0; mate.pos = { x: -18.4, y: 0 }; far.pos = { x: 12, y: 0 };
  m.players = [me, mate, far];
  Object.assign(m, { controlledPlayerId: me.id, ballOwnerId: me.id, ownerImmune: 9, pass: null, shot: null });
  Object.assign(m.ball, { x: -19.5, y: 0, z: 0 });
  stepMatch(m, { ...NO_INPUT, move: { x: 1, y: 0 }, command: { type: 'elevado', power: 0.8 } });
  let top = 0;
  for (let i = 0; i < 40; i++) { stepMatch(m, NO_INPUT); assert.notEqual(m.ballOwnerId, mate.id); top = Math.max(top, m.ball.z); }
  assert.ok(top > 2, String(top));
});

test('la barra manda en el tiro y en el balón alto', () => {
  const kick = (command: NonNullable<import('../src/types/index.ts').MatchInput['command']>, x: number) => {
    const m = match(6);
    const me = m.players.find((p) => p.id === 'L9')!;
    me.pos = { x, y: 0 }; me.facing = 0;
    m.players = [me, ...m.players.filter((p) => p.position === 'POR' && p.side === 'visitante')];
    Object.assign(m, { controlledPlayerId: me.id, ballOwnerId: me.id, ownerImmune: 9, takerId: null, pass: null, shot: null });
    Object.assign(m.ball, { x: x + 0.5, y: 0, z: 0 });
    stepMatch(m, { ...NO_INPUT, command });
    return Math.hypot(m.ball.vx, m.ball.vy, m.ball.vz);
  };
  const L = BALANCE_CONFIG.match.pitches.oficial.length / 2;
  const shots = [0.2, 0.6, 1].map((power) => kick({ type: 'tiro', power, curl: 0 }, L - 20));
  assert.ok(shots[1]! > shots[0]! + 5 && shots[2]! > shots[1]! + 5, `${shots}`);
  const lofts = [0.25, 0.6, 1].map((power) => kick({ type: 'elevado', power }, -30));
  assert.ok(lofts[1]! > lofts[0]! + 3 && lofts[2]! > lofts[1]! + 3, `${lofts}`);
});

test('tu córner: la mira se mueve con la palanca y el balón cae donde apunta', () => {
  const L = BALANCE_CONFIG.match.pitches.oficial.length / 2, W = BALANCE_CONFIG.match.pitches.oficial.width / 2;
  const ready = (seed: number, near: number, side: Side = 'local') => {
    const m = match(seed);
    m.humans = [side];
    const d = side === 'local' ? 1 : -1;
    stage(m, 'corner', side, { x: d * (L - 0.3), y: near * (W - 0.3) });
    while (m.phase !== 'en-juego') stepMatch(m);
    return { m, d };
  };
  for (const side of ['local', 'visitante'] as const) for (const near of [1, -1]) {
    const { m, d } = ready(3, near, side);
    const start = { ...m.cornerAim! };
    const crowd = m.players.filter((p) => p.position !== 'POR').map((p) => ({ ...p.pos }));
    for (let i = 0; i < 40; i++) stepMatch(m, { ...NO_INPUT, move: { x: -d, y: -near } });
    assert.ok((start.x - m.cornerAim!.x) * d > 5 && (start.y - m.cornerAim!.y) * near > 5, 'la mira se mueve');
    m.players.filter((p) => p.position !== 'POR').forEach((p, i) => assert.ok(far(p.pos, crowd[i]!) < 0.8, 'todos esperan al saque'));
    for (let i = 0; i < 300 && m.cornerAim; i++) { stepMatch(m, { ...NO_INPUT, move: { x: d, y: near } }); if (i === 200) break; }
    assert.ok(Math.abs(m.cornerAim!.x) < L && Math.abs(m.cornerAim!.y) < W, 'sin salirse del campo');
  }
  for (const near of [1, -1]) for (const type of ['elevado', 'tiro', 'pase'] as const) {
    let miss = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const { m } = ready(seed, near);
      const at = m.cornerAim = { x: L - 10, y: near * -4 };
      const taker = m.players.find((p) => p.id === m.ballOwnerId)!;
      m.players = [taker];
      stepMatch(m, { ...NO_INPUT, command: type === 'pase' ? { type, kind: 'raso', power: 0.5 } : type === 'tiro' ? { type, power: 0.7, curl: 0 } : { type, power: 0.5 } });
      assert.equal(m.cornerAim, null, 'ya ha salido');
      let best = Infinity;
      for (let i = 0; i < 260 && m.phase === 'en-juego'; i++) { stepMatch(m); if (m.ball.z < 2.4) best = Math.min(best, far(m.ball, at)); }
      miss += best / 12;
    }
    assert.ok(miss < 2.2, `${type}: a ${miss.toFixed(1)} m de la mira`);
  }
});

test('un córner sin decidir sale solo, y el de la máquina no espera a nadie', () => {
  const L = BALANCE_CONFIG.match.pitches.oficial.length / 2, W = BALANCE_CONFIG.match.pitches.oficial.width / 2;
  for (const humans of [['local'], undefined] as const) {
    const m = match(5);
    if (humans) m.humans = [...humans];
    stage(m, 'corner', 'local', { x: L - 0.3, y: W - 0.3 });
    while (m.phase !== 'en-juego') stepMatch(m);
    const taker = m.ballOwnerId;
    let ticks = 0;
    while (m.ballOwnerId === taker && ticks < 900) { stepMatch(m); ticks++; }
    assert.ok(humans ? ticks > 480 && ticks < 580 : ticks < 60, `${ticks}`);
  }
});

test('la cámara se queda con el balón del saque hasta que alguien lo juega', () => {
  const m = match(8);
  const L = m.pitch.length / 2;
  assert.equal(restartSpot(m, null), null, 'en juego normal, no');
  stage(m, 'puerta', 'local', { x: -L + 5.5, y: 5 });
  let spot = restartSpot(m, null);
  assert.ok(spot && far(spot, m.ball) < 0.1);
  let ticks = 0;
  while (spot && ticks < 600) { stepMatch(m); spot = restartSpot(m, spot); ticks++; }
  assert.ok(ticks < 600 && far(m.ball, { x: -L + 5.5, y: 5 }) >= 2, 'se suelta al jugarlo');
});

test('quien saca una falta no la conduce ni regatea: la pasa, tira o sale sola', () => {
  for (const [type, x] of [['falta', 20], ['falta', -10], ['banda', 12]] as const) {
    const m = match(4);
    m.humans = ['local'];
    stage(m, type, 'local', { x: type === 'falta' && x === 20 ? m.pitch.length / 2 - 22 : x, y: type === 'banda' ? m.pitch.width / 2 - 0.2 : 6 });
    while (m.phase !== 'en-juego') stepMatch(m);
    const taker = m.players.find((p) => p.id === m.ballOwnerId)!;
    const at = { ...taker.pos };
    for (let i = 0; i < 120; i++) stepMatch(m, { ...NO_INPUT, move: { x: 1, y: 0 }, sprint: true, command: i === 40 ? { type: 'regate', long: false } : null });
    assert.equal(m.ballOwnerId, taker.id);
    assert.ok(far(taker.pos, at) < 0.6, `${type}: se movió ${far(taker.pos, at)}`);
    let ticks = 0;
    while (m.ballOwnerId === taker.id && ticks < 900) { stepMatch(m); ticks++; }
    assert.ok(ticks < 900, 'no se queda parado para siempre');
  }
});

test('saque de meta: nadie más pisa el área hasta que sale el balón', () => {
  for (const side of ['local', 'visitante'] as const) for (let seed = 1; seed <= 4; seed++) {
    const m = match(seed);
    m.humans = [side];
    const d = side === 'local' ? 1 : -1;
    const L = m.pitch.length / 2;
    stage(m, 'puerta', side, { x: -d * (L - 5.5), y: 5 });
    const inside = () => m.players.filter((p) => p.id !== m.ballOwnerId && L + p.pos.x * d < 16.5 && Math.abs(p.pos.y) < 20.16).length;
    assert.equal(inside(), 0);
    let ticks = 0;
    while (m.goalKick && ticks < 900) { stepMatch(m); ticks++; if (m.goalKick) assert.equal(inside(), 0, `tick ${ticks}`); }
    assert.ok(ticks < 900 && !m.goalKick);
  }
});

test('el portero no se mete en su portería, ni solo ni con el balón', () => {
  for (const hold of [true, false]) {
    const m = match(2);
    m.humans = ['local'];
    const keeper = m.players.find((p) => p.side === 'local' && p.position === 'POR')!;
    keeper.pos = { x: -m.pitch.length / 2 + 2, y: 0 };
    m.controlledPlayerId = keeper.id;
    if (hold) { m.ballOwnerId = keeper.id; keeper.hands = true; Object.assign(m.ball, { x: keeper.pos.x, y: 0 }); }
    for (let i = 0; i < 90; i++) { m.controlledPlayerId = keeper.id; stepMatch(m, { ...NO_INPUT, move: { x: -1, y: 0 }, sprint: true }); assert.ok(keeper.pos.x > -m.pitch.length / 2 + 0.4 && (!hold || m.ball.x > -m.pitch.length / 2)); }
    assert.equal(m.teams.visitante.goals, 0);
  }
});

test('con un centro por arriba, el botón remata de cabeza hacia donde apuntas', () => {
  let headed = 0;
  for (const aim of [1, -1]) for (let seed = 1; seed <= 15; seed++) {
    const m = match(seed);
    const me = m.players.find((p) => p.id === 'L9')!;
    const keeper = m.players.find((p) => p.side === 'visitante' && p.position === 'POR')!;
    const L = m.pitch.length / 2;
    m.players = [me, keeper];
    Object.assign(m, { humans: ['local'], controlledPlayerId: me.id, ballOwnerId: null, shot: null, offside: false, pass: { fromId: 'L8', toId: me.id, side: 'local', age: 0, offside: [] } });
    me.pos = { x: L - 11, y: 1 };
    Object.assign(m.ball, { x: L - 8, y: -26, z: 0.2, vx: -1.5, vy: 19, vz: 7.4, curl: 0 });
    for (let i = 0; i < 200 && !m.shot && m.phase === 'en-juego' && !m.ballOwnerId; i++) stepMatch(m, { ...NO_INPUT, move: { x: 0, y: aim }, command: i === 20 ? { type: 'cabezazo', power: 0.85 } : null });
    if (m.shot && me.action === 'cabezazo' && m.ball.vx > 5) { headed++; const t = (L - m.ball.x) / m.ball.vx; assert.ok((m.ball.y + m.ball.vy * t) * aim > -1.2, 'va al palo pedido'); }
  }
  assert.ok(headed >= 24, `${headed} de 30`);
});

test('en el suelo no se hace nada, y los barridos se lesionan y salen cambiados', () => {
  let hurts = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const m = match(seed);
    m.humans = ['local'];
    const me = m.players.find((p) => p.id === 'L5')!;
    const foe = m.players.find((p) => p.id === 'V9')!;
    m.teams.visitante.bench = [{ ...foe, id: 'VB', pos: { x: 0, y: 0 } }];
    m.teams.visitante.substitutionsLeft = 3;
    me.pos = { x: 10, y: 0 }; foe.pos = { x: 11.4, y: 0 }; me.facing = 0;
    Object.assign(m, { ballOwnerId: foe.id, ownerImmune: 0, controlledPlayerId: me.id });
    Object.assign(m.ball, { x: 11, y: 0, z: 0 });
    stepMatch(m, { ...NO_INPUT, command: { type: 'barrida' } });
    if (me.action !== 'barrida') continue;
    for (let i = 0; i < 30 && m.phase === 'en-juego'; i++) {
      m.controlledPlayerId = me.id;
      stepMatch(m, { ...NO_INPUT, move: { x: -1, y: 1 }, sprint: true, command: i % 5 === 0 ? { type: 'entrada' } : null });
      assert.equal(me.action, 'barrida', 'sigue en el suelo');
      assert.notEqual(m.ballOwnerId, me.id, 'no controla desde el suelo');
    }
    if (!m.events.some((e) => e.type === 'lesion')) continue;
    hurts++;
    if (m.phase !== 'balon-parado') Object.assign(m, { phase: 'balon-parado', phaseTimer: 1.6, staged: false, ballOwnerId: null, setPiece: { type: 'banda', side: 'visitante', at: { x: 11, y: m.pitch.width / 2 - 0.2 } } });
    for (let i = 0; i < 300 && !m.staged; i++) stepMatch(m);
    const change = m.events.findLast((e) => e.type === 'cambio');
    assert.ok(change?.hurt && change.outId === foe.id && change.playerId === 'VB');
  }
  assert.ok(hurts >= 3 && hurts <= 25, `${hurts} lesiones en 60 barridas`);
});

test('las escenas: cambios con cinco salidas y cinco entradas, y el fuera de juego medido', () => {
  const m = match(6);
  const bench = m.players.filter((p) => p.side === 'local').slice(0, 3).map((p, i) => ({ ...p, id: `B${i}`, jersey: 30 + i }));
  m.teams.local.bench = bench;
  const looks = new Set<string>(), arrivals = new Set<string>();
  for (let turn = 0; turn < 5; turn++) {
    const film = changeFilm(m, [{ minute: 60, type: 'cambio', side: 'local', playerId: 'B0', outId: 'L5' }], turn)!;
    const gestures = (id: string) => { const all: string[] = []; for (let t = 0.1; t < film.seconds; t += 0.1) { const p = film.at(t).players.find((q) => q.id === id); if (p) all.push(`${p.gesture ?? 'corre'}${Math.round(Math.hypot(p.vel.x, p.vel.y))}`); } return [...new Set(all)].join(); };
    looks.add(gestures('L5')); arrivals.add(gestures('B0'));
    const board = film.at(1).players.find((p) => p.prop?.kind === 'tabla')!.prop as { out: number; in: number };
    assert.deepEqual([board.out, board.in], [6, 30]);
    assert.ok(!film.at(film.seconds - 0.1).players.some((p) => p.id === 'L5'), 'el que sale ya se ha ido');
  }
  assert.equal(looks.size, 5); assert.equal(arrivals.size, 5);

  const o = match(9);
  const [me, nine] = [o.players.find((p) => p.id === 'L7')!, o.players.find((p) => p.id === 'L9')!];
  o.players = [me, nine, ...o.players.filter((p) => p.side === 'visitante')];
  o.players.forEach((p) => { if (p.side === 'visitante' && p.position !== 'POR') p.pos = { x: 30, y: p.pos.y }; });
  me.pos = { x: 15, y: 20 }; nine.pos = { x: 31.4, y: 20 }; me.facing = 0;
  Object.assign(o, { ballOwnerId: me.id, controlledPlayerId: me.id, humans: ['local'], offside: true, ownerImmune: 5 });
  Object.assign(o.ball, { x: 15.5, y: 20, z: 0 });
  const frames = [];
  for (let i = 0; i < 240 && o.phase === 'en-juego'; i++) { if (i % 2 === 0) frames.push(capture(o)); stepMatch(o, { ...NO_INPUT, move: { x: 1, y: 0 }, command: i === 0 ? { type: 'pase', kind: 'raso', power: 0.5 } : null }); }
  const call = o.events.findLast((e) => e.type === 'fuera-de-juego')!;
  assert.ok(call?.offside && Math.abs(call.offside.by - 1.4) < 0.4 && Math.abs(call.offside.line - 30) < 0.4, JSON.stringify(call));
  const film = offsideFilm(o, call, frames)!;
  // La imagen parada es la del pase: los pies de cada uno, exactamente donde estaban, y la línea con su defensa.
  const shot = film.at(1.4);
  const [late, last] = [shot.players.find((p) => p.id === 'L9')!, shot.players.find((p) => p.id === shot.line!.last)!];
  assert.ok(Math.abs(late.pos.x - shot.line!.at.x) < 1e-9 && Math.abs(last.pos.x - shot.line!.x) < 1e-9);
  assert.ok(Math.abs(late.pos.x - last.pos.x - call.offside.by) < 1e-9);
  assert.match(film.text, /adelantado 1,\d\d m/);
  assert.ok(shot.line!.at.x > shot.line!.x);
  // Después se aleja y cabe quien da el pase; luego, la jugada entera, y al final pita.
  const wide = film.at(4.4);
  assert.ok(wide.focus.view > shot.focus.view && wide.text && !film.at(5).line && film.at(5).ball);
  assert.equal(film.at(film.seconds - 0.5).players.length, 1);
  assert.ok(film.whistles!.every((w) => w < film.seconds));
});

test('en el saque de centro también se pasa, y quien saca no se la da a sí mismo', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const m = createMatch({ id: 'x', competitionId: 'x', seed, home: sheet('L', 80), away: sheet('V', 80) });
    if (seed % 2) m.humans = ['local'];
    while (m.phase !== 'en-juego') stepMatch(m);
    const taker = m.ballOwnerId!;
    for (let i = 0; i < 50 && m.ballOwnerId === taker; i++) stepMatch(m, { ...NO_INPUT, move: { x: 1, y: 0 }, sprint: true });
    assert.ok(Math.hypot(m.ball.x, m.ball.y) < 1.2 || m.ballOwnerId !== taker);
    for (let i = 0; i < 600 && m.lastTouchId === taker; i++) { const loose = m.ballOwnerId === null; stepMatch(m); if (loose) assert.notEqual(m.ballOwnerId, taker, 'doble toque'); }
    assert.notEqual(m.lastTouchId, taker, 'la juega otro');
  }
});

test('tiempo añadido: depende de lo que pase, y no se pita en media jugada', () => {
  const quiet = match(3);
  const wild = match(3);
  for (const type of ['gol', 'gol', 'gol', 'cambio', 'cambio', 'amarilla', 'lesion'] as const) wild.events.push({ minute: 20, type, side: 'local', playerId: null });
  assert.ok(addedMinutes(wild) >= addedMinutes(quiet) + 3, `${addedMinutes(quiet)} y ${addedMinutes(wild)}`);

  const late = (x: number) => {
    const m = match(3);
    const me = m.players.find((p) => p.id === 'L9')!;
    m.players = m.players.filter((p) => p === me || p.position === 'POR');
    me.pos = { x, y: 0 };
    Object.assign(m, { half: 2, clock: m.halfSeconds * 1.07, added: 3, ballOwnerId: me.id, controlledPlayerId: me.id, takerId: null, humans: ['local'] });
    Object.assign(m.ball, { x, y: 0, z: 0 });
    return m;
  };
  const attack = late(35);
  for (let i = 0; i < 60; i++) stepMatch(attack);
  assert.equal(attack.phase, 'en-juego', 'deja acabar el ataque');
  const back = late(-30);
  stepMatch(back);
  assert.equal(back.phase, 'final');
  // Cumplido el tiempo, un córner se saca; un saque de banda, no.
  for (const [type, phase] of [['corner', 'balon-parado'], ['banda', 'final']] as const) {
    const m = late(35);
    Object.assign(m, { phase: 'balon-parado', phaseTimer: 1.6, staged: false, ballOwnerId: null, setPiece: { type, side: 'local', at: { x: 40, y: 44 } } });
    stepMatch(m);
    assert.equal(m.phase, phase);
  }
  // Y siempre termina.
  for (let seed = 1; seed <= 4; seed++) { const m = match(seed); let guard = 0; while (m.phase !== 'final' && guard++ < 120_000) stepMatch(m); assert.equal(m.phase, 'final'); assert.ok(m.clock < m.halfSeconds * 1.2 + 40); }
});

test('con un balón suelto, el botón de tiro carga y remata al llegar, sin barrerse', () => {
  let strikes = 0, soft = 0, hard = 0;
  for (let seed = 1; seed <= 20; seed++) for (const hold of [8, 45]) {
    const m = match(seed);
    const me = m.players.find((p) => p.id === 'L9')!;
    const L = m.pitch.length / 2;
    m.players = [me, ...m.players.filter((p) => p.side === 'visitante' && p.position === 'POR')];
    Object.assign(m, { humans: ['local'], controlledPlayerId: me.id, ballOwnerId: null, shot: null, pass: null, takerId: null });
    me.pos = { x: L - 26, y: 2 };
    Object.assign(m.ball, { x: L - 20, y: 0, z: 0, vx: 3, vy: 0.5, vz: 0, curl: 0 });
    for (let i = 0; i < 200 && !m.shot && m.phase === 'en-juego'; i++) {
      stepMatch(m, { ...NO_INPUT, move: { x: 1, y: 0 }, sprint: true, shotCharge: i < hold ? (i + 1) / 45 : 0, command: i === 0 ? { type: 'cabezazo', power: 0.3 } : null });
      assert.notEqual(me.action, 'barrida');
    }
    if (!m.shot) continue;
    strikes++;
    if (hold === 8) soft += Math.hypot(m.ball.vx, m.ball.vy); else hard += Math.hypot(m.ball.vx, m.ball.vy);
  }
  assert.ok(strikes >= 36, `${strikes} de 40`);
  assert.ok(hard > soft * 1.2, 'más barra, más fuerte');
});

test('mientras se saca, el rival no se mueve ni aunque lo lleves tú', () => {
  for (const type of ['falta', 'banda', 'corner', 'puerta', 'penalti'] as const) for (const side of ['local', 'visitante'] as const) {
    const m = match(7);
    m.humans = ['local'];
    const d = side === 'local' ? 1 : -1, L = m.pitch.length / 2, W = m.pitch.width / 2;
    stage(m, type, side, { falta: { x: d * (L - 24), y: 5 }, banda: { x: 8, y: W - 0.2 }, corner: { x: d * (L - 0.3), y: W - 0.3 }, puerta: { x: -d * (L - 5.5), y: 5 }, penalti: { x: d * (L - 11), y: 0 } }[type]);
    while (m.phase !== 'en-juego') stepMatch(m);
    const taker = m.ballOwnerId!;
    const foes = m.players.filter((p) => p.side !== side).map((p) => ({ p, at: { ...p.pos } }));
    let ticks = 0;
    while (m.ballOwnerId === taker && ticks < 900) {
      for (const f of foes) assert.ok(far(f.p.pos, f.at) < 1e-9, `${type} ${side}: ${f.p.id} se mueve`);
      stepMatch(m, { ...NO_INPUT, move: { x: -1, y: 0.4 }, sprint: true, press: true }); ticks++;
    }
    assert.ok(ticks > 20 && ticks < 900, `${type}: ${ticks}`);
    for (let i = 0; i < 60; i++) stepMatch(m);
    assert.ok(foes.some((f) => far(f.p.pos, f.at) > 0.5), 'después sí');
  }
});

test('lo que el portero saca de las manos no lo toca un rival recién salido', () => {
  for (const kind of ['raso', 'elevado'] as const) for (let seed = 1; seed <= 12; seed++) {
    const m = match(seed);
    m.humans = ['local'];
    const keeper = m.players.find((p) => p.side === 'local' && p.position === 'POR')!;
    const foe = m.players.find((p) => p.id === 'V9')!;
    const L = m.pitch.length / 2;
    keeper.pos = { x: -L + 6, y: 0 }; keeper.facing = 0; keeper.hands = true;
    Object.assign(m, { ballOwnerId: keeper.id, controlledPlayerId: keeper.id, ownerImmune: 0, takerId: null });
    Object.assign(m.ball, { x: keeper.pos.x + 0.35, y: 0, z: 1.1 });
    foe.pos = { x: keeper.pos.x + 1.3, y: 0 };
    stepMatch(m, { ...NO_INPUT, move: { x: 1, y: 0 }, command: kind === 'raso' ? { type: 'pase', kind, power: 0.5 } : { type: 'elevado', power: 0.5 } });
    assert.equal(m.ballOwnerId, null);
    for (let i = 0; i < 45; i++) { stepMatch(m); assert.notEqual(m.players.find((p) => p.id === m.lastTouchId)?.side, 'visitante', `${kind} ${seed}`); }
    assert.equal(m.teams.visitante.goals, 0);
  }
});

test('el pase al espacio tiene barra: más barra, más fuerte y más largo', () => {
  const run = (power: number) => {
    const m = match(5);
    const [me, nine] = [m.players.find((p) => p.id === 'L7')!, m.players.find((p) => p.id === 'L9')!];
    m.players = [me, nine, m.players.find((p) => p.side === 'visitante' && p.position === 'POR')!];
    Object.assign(m, { humans: ['local'], controlledPlayerId: me.id, ballOwnerId: me.id, takerId: null, ownerImmune: 3, offside: false });
    me.pos = { x: -10, y: 0 }; me.facing = 0; nine.pos = { x: 8, y: 2 }; Object.assign(m.ball, { x: -9.5, y: 0, z: 0 });
    stepMatch(m, { ...NO_INPUT, move: { x: 1, y: 0 }, command: { type: 'pase', kind: 'filtrado', power } });
    assert.equal(m.pass?.toId, nine.id);
    return Math.hypot(m.ball.vx, m.ball.vy);
  };
  assert.ok(run(0.9) > run(0.5) * 1.08 && run(0.5) > run(0.2) * 1.05, `${run(0.2)} ${run(0.5)} ${run(0.9)}`);
});

test('en la carrera, un compañero con ocasión tira él en vez de buscarte siempre', () => {
  const shots = (career: boolean) => {
    let n = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const m = match(seed);
      const [mate, me, foe] = [m.players.find((p) => p.id === 'L9')!, m.players.find((p) => p.id === 'L7')!, m.players.find((p) => p.side === 'visitante' && p.position === 'POR')!];
      const L = m.pitch.length / 2;
      m.players = [mate, me, foe];
      mate.pos = { x: L - 19, y: 7 }; me.pos = { x: L - 17, y: -8 }; foe.pos = { x: L - 1.5, y: 0 }; mate.think = 0;
      Object.assign(m, { userId: career ? me.id : null, controlledPlayerId: career ? me.id : null, humans: null, ballOwnerId: mate.id, takerId: null, ownerImmune: 1, forcedKick: null, restart: false });
      Object.assign(m.ball, { x: mate.pos.x + 0.35, y: 7, z: 0 });
      for (let i = 0; i < 20 && m.ballOwnerId === mate.id; i++) stepMatch(m);
      if (m.shot?.shooterId === mate.id) n++;
    }
    return n;
  };
  const [career, plain] = [shots(true), shots(false)];
  assert.ok(career > plain && career > 20, `${career} con persona, ${plain} sin ella`);
});

test('una falta tirada a puerta suele salvar la barrera, sin ser gol siempre', () => {
  const seen = { wall: 0, keeper: 0, goal: 0, all: 0 };
  for (const y of [0, 8]) for (const aim of [-1, 0, 1]) for (let seed = 1; seed <= 10; seed++) {
    const s = match(seed * 41 + aim);
    s.humans = ['local'];
    Object.assign(s, { phase: 'balon-parado', phaseTimer: 1.5, staged: false, ballOwnerId: null, pass: null, shot: null, setPiece: { type: 'falta', side: 'local', at: { x: s.pitch.length / 2 - Math.sqrt(22 ** 2 - y * y), y } } });
    for (let i = 0; i < 900 && s.phase !== 'en-juego'; i++) stepMatch(s);
    const taker = s.ballOwnerId!;
    const wall = [...s.wall ?? []];
    assert.equal(wall.length, BALANCE_CONFIG.match.wall.size);
    s.controlledPlayerId = taker;
    stepMatch(s, { ...NO_INPUT, move: { x: 0, y: aim }, command: { type: 'tiro', power: 0.6, curl: 0 } });
    const goals = s.teams.local.goals;
    seen.all++;
    for (let i = 0; i < 240 && s.phase === 'en-juego'; i++) {
      stepMatch(s);
      const t = s.players.find((p) => p.id === s.lastTouchId);
      if (s.teams.local.goals > goals) { seen.goal++; break; }
      if (t && t.id !== taker) { if (wall.includes(t.id)) seen.wall++; else if (t.position === 'POR') seen.keeper++; break; }
    }
  }
  if (process.env.VER) console.log(seen);
  assert.ok(seen.wall / seen.all < 0.35, `barrera ${seen.wall}/${seen.all}`);
  assert.ok((seen.keeper + seen.goal) / seen.all > 0.55, `a puerta ${seen.keeper + seen.goal}/${seen.all}`);
  assert.ok(seen.goal / seen.all < 0.4, `goles ${seen.goal}/${seen.all}`);
});

test('en el saque del medio nadie se mueve hasta que sale el balón', () => {
  const m = match(9);
  m.humans = ['local'];
  m.controlledPlayerId = m.ballOwnerId;
  m.ownerImmune = 7;
  const at = m.players.map((p) => ({ ...p.pos }));
  for (let i = 0; i < 120; i++) stepMatch(m, { ...NO_INPUT, passCharge: i / 120 });
  m.players.forEach((p, i) => assert.ok(Math.hypot(p.pos.x - at[i]!.x, p.pos.y - at[i]!.y) < 0.05, p.id));
  stepMatch(m, { ...NO_INPUT, command: { type: 'pase', kind: 'raso', power: 0.3 } });
  assert.equal(m.ballOwnerId, null);
  for (let i = 0; i < 60; i++) stepMatch(m);
  assert.ok(m.players.filter((p, i) => Math.hypot(p.pos.x - at[i]!.x, p.pos.y - at[i]!.y) > 0.5).length > 8);
});
