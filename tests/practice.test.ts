import assert from 'node:assert/strict';
import test from 'node:test';
import { aimBall, changePractice, createPractice, PRACTICE_START, stepPractice, type Practice } from '../src/engine/match/practice.ts';
import { stepBall } from '../src/engine/match/ball.ts';
import { NO_INPUT } from '../src/engine/match/step.ts';
import type { MatchInput, PracticeSetup } from '../src/types/index.ts';
import { sheet } from './team.ts';

const own = () => { const t = sheet('a', 78); t.starters[9] = { ...t.starters[9]!, id: 'user', name: 'Yo' }; return t; };
const make = (setup: Partial<PracticeSetup>, seed = 5) => createPractice({ ...PRACTICE_START, ...setup }, own(), sheet('b', 78), seed);
const user = (p: Practice) => p.match.players.find((x) => x.id === 'user')!;
const say = (x: Partial<MatchInput>): MatchInput => ({ ...NO_INPUT, ...x });
/** Juega intentos hasta `n` resultados o hasta cansarse. */
function play(p: Practice, n: number, brain: (p: Practice) => MatchInput): string[] {
  const out: string[] = [];
  let tries = p.tries;
  for (let i = 0; i < 60 * 40 * n && out.length < n; i++) { stepPractice(p, brain(p)); if (p.tries > tries) { tries = p.tries; out.push(p.last!); } }
  return out;
}

test('el centro cae donde estás, a la altura pedida', () => {
  const pitch = make({}).match.pitch;
  for (const [z, time] of [[2.35, 1.55], [1.05, 1.15], [0, 1]] as const) {
    let b = { x: 39, y: 27, z: 0, ...aimBall(pitch, { x: 39, y: 27 }, { x: 40, y: 1 }, z, time), curl: 0 };
    for (let t = 0; t < time; t += 1 / 240) b = stepBall(b, pitch, 1 / 240).ball;
    assert.ok(Math.hypot(b.x - 40, b.y - 1) < 0.6 && Math.abs(b.z - z) < 0.35, `${z}: ${b.x} ${b.y} ${b.z}`);
  }
});
test('se elige quién hay en el campo', () => {
  for (const mode of ['libre', 'centros', 'faltas', 'corners'] as const) for (const keeper of ['no', 'crack'] as const) for (const rivals of [0, 3, 5]) for (const mates of [0, 4]) {
    const p = make({ mode, keeper, rivals, mates });
    const all = p.match.players;
    assert.equal(all.filter((x) => x.side === 'visitante').length, rivals + Number(keeper !== 'no'), `${mode} rivales`);
    assert.equal(all.filter((x) => x.side === 'local').length, 1 + mates + Number(mode === 'centros'), `${mode} compañeros`);
  }
});
test('faltas, penaltis y córners los saca siempre quien practica, y sin prisa', () => {
  for (const mode of ['faltas', 'penaltis', 'corners'] as const) for (let spot = 0; spot < 9; spot++) {
    const p = make({ mode, mates: 4, rivals: 4, spot });
    for (let i = 0; i < 60 * 25; i++) stepPractice(p, NO_INPUT);
    assert.equal(p.tries, 0, `${mode} ${spot}: se jugó sola`);
    assert.ok(p.match.ballOwnerId === 'user' || p.match.penalty?.takerId === 'user', `${mode} ${spot}`);
  }
});
test('todos los modos acaban sus intentos y vuelven a empezar', () => {
  for (const mode of ['libre', 'centros', 'faltas', 'penaltis', 'corners', 'mano', 'porteria', 'penales', 'salidas', 'aereos', 'saque'] as const) for (const rivals of [0, 3]) {
    const p = make({ mode, rivals, mates: 2 });
    const ends = play(p, 5, () => {
      const m = p.match;
      const mine = m.ballOwnerId === 'user';
      const me = user(p);
      if (mode === 'penaltis') return say({ move: { x: 0, y: 1 }, command: m.penalty?.stage === 'apunta' && m.penalty.timer > 0.4 ? { type: 'tiro', power: 0.6, curl: 0 } : null });
      if (mode === 'corners' && m.cornerAim) return say({ command: { type: 'elevado', power: 0.5 } });
      if (mode === 'centros' && !m.ballOwnerId) return say({ command: { type: 'cabezazo', power: 0.6 }, move: { x: 0.2, y: 0 } });
      if (mine) return say({ move: { x: 1, y: 0.1 }, command: me.pos.x > 34 || mode === 'faltas' ? { type: 'tiro', power: 0.6, curl: 0 } : null });
      return NO_INPUT;
    });
    assert.equal(ends.length, 5, `${mode}/${rivals}: ${ends.join(' ')}`);
  }
});
test('la cuenta se guarda al cambiar un detalle y empieza de cero al cambiar de ejercicio', () => {
  const p = make({ mode: 'penaltis', keeper: 'no' });
  const shoot = () => (p.match.ballOwnerId === 'user' ? say({ command: { type: 'tiro', power: 0.5, curl: 0 } }) : NO_INPUT);
  play(p, 3, shoot);
  assert.ok(p.good >= 1, 'a puerta vacía entra');
  changePractice(p, { ...p.setup, keeper: 'suave' });
  assert.equal(p.tries, 3);
  changePractice(p, { ...p.setup, mode: 'faltas' });
  assert.equal(p.tries, 0);
});
test('con un centro alto y la palanca hacia atrás sale la chilena', () => {
  const p = make({ mode: 'centros', height: 'alto', keeper: 'no' });
  let seen = 0;
  play(p, 8, () => { if (user(p).action === 'chilena') seen++; return !p.match.ballOwnerId && p.stage === 'juego' ? say({ command: { type: 'cabezazo', power: 0.7 }, move: { x: -0.5, y: 0 } }) : NO_INPUT; });
  assert.ok(seen > 30, `chilenas: ${seen}`);
});
test('quien practica no sale de su mitad', () => {
  const p = make({ mode: 'libre' });
  for (let i = 0; i < 900; i++) { stepPractice(p, say({ move: { x: -1, y: 0 } })); assert.ok(user(p).pos.x >= 0.5); }
});
