import { TRAIN_TEXT } from '../src/data/roles.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PLOTS, PLOT, FLOW } from '../src/config/plots.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { PLOT_TEXT, MISSION_TEXT, PREP_TEXT } from '../src/data/plots.ts';
import { advance, prepareMatch, settleMatchday, userRole } from '../src/engine/career/matchday.ts';
import { closePlot, currentPlot, missionDone } from '../src/engine/career/plot.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { doWeekAction } from '../src/engine/career/week.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { played, flowLevel, newFlow, shotEdge, dribbleRead } from '../src/engine/match/flow.ts';
import { runMatch, stepMatch } from '../src/engine/match/step.ts';
import { minuteOf } from '../src/engine/match/kicks.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import type { MatchInput, MatchState, PlotId } from '../src/types/index.ts';
import { sheet } from './team.ts';

const career = (seed = 7) => {
  const st = createCareer(CATALOG, { name: 'Prueba', seed, archetype: 'EXT', clubId: 'rmadrid', nationality: 'ES' } as never);
  startSeason(st); advance(st);
  return st;
};
const next = (st: ReturnType<typeof career>) => { for (let i = 0; i < 40 && st.phase !== 'semana'; i++) { st.pendingDecision = null; if (st.phase !== 'informe') return false; advance(st); } return st.phase === 'semana'; };

test('cada partido trae su historia, sin repetir las últimas, y muchas distintas en un curso', () => {
  const st = career();
  const seen: PlotId[] = [];
  for (let i = 0; i < 30 && next(st); i++) {
    const x = currentPlot(st);
    if (userRole(st) === 'fuera') assert.equal(x, null);
    else {
      assert.ok(x);
      if (!['derbi', 'duelo'].includes(x.id)) assert.ok(!seen.slice(-4).includes(x.id), `${x.id} repetido`);
      assert.equal(x.fits.length, 3);
      seen.push(x.id);
    }
    settleMatchday(st, null);
  }
  assert.ok(seen.length > 5 && new Set(seen).size >= Math.min(7, seen.length - 1), seen.join(' '));
});

test('lo que haces en la semana entra al campo, y si encaja vale doble', () => {
  const st = career();
  while (userRole(st) === 'fuera') { settleMatchday(st, null); next(st); }
  const x = currentPlot(st)!;
  const user = (s: typeof st) => { const m = prepareMatch(s, 60)!; return [...m.players, ...m.teams.local.bench, ...m.teams.visitante.bench].find((p) => p.id === st.player.id)!; };
  const base = structuredClone(st);
  const one = structuredClone(st);
  one.plot!.prep = ['fisico']; one.plot!.fits = [];
  const two = structuredClone(st);
  two.plot!.prep = ['fisico']; two.plot!.fits = ['fisico'];
  const [a, b, c] = [base, one, two].map((s) => user(s).skill.pace) as [number, number, number];
  assert.ok(a < b && b < c, `${a} ${b} ${c}`);
  st.player.energy = 100;
  assert.ok(doWeekAction(st, { type: 'vestuario' }).ok);
  assert.deepEqual(x.prep, ['vestuario']);
});

test('lo que te juegas se cobra o se paga', () => {
  const st = career();
  while (userRole(st) === 'fuera') { settleMatchday(st, null); next(st); }
  Object.assign(st.plot!, { id: 'examen', mission: 'nota' });
  const coach = st.player.relationships.coach;
  const bad = structuredClone(st);
  const facts = { gf: 1, ga: 0, goals: 0, assists: 0, yellow: false, red: false };
  assert.equal(closePlot(st, { ...facts, rating: 8 })!.done, true);
  assert.equal(closePlot(bad, { ...facts, rating: 5 })!.done, false);
  assert.ok(st.player.relationships.coach > coach && bad.player.relationships.coach < coach);
  const goal = { minute: 9, side: 'visitante' as const, type: 'gol' as const, who: 'Nueve' };
  assert.equal(missionDone('secar', { ...facts, rating: 7, sheet: [goal] }, 'Nueve'), false);
  assert.equal(missionDone('superar', { ...facts, goals: 1, rating: 7, sheet: [goal] }, 'Nueve'), false);
  assert.equal(missionDone('superar', { ...facts, goals: 2, rating: 7, sheet: [goal] }, 'Nueve'), true);
});

test('todas las historias tienen texto y sus tres apuestas', () => {
  for (const [id, x] of Object.entries(PLOTS)) {
    assert.ok(PLOT_TEXT[id as PlotId].done && MISSION_TEXT[x.mission], id);
    assert.equal(new Set(x.fits).size, 3, id);
    for (const f of x.fits) assert.ok(f in TRAIN_TEXT.MC || PREP_TEXT[f as keyof typeof PREP_TEXT]);
  }
});

const idle: MatchInput = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };
function live(seed: number): MatchState {
  const home = sheet('L', 78);
  home.starters[9]!.id = 'user';
  return createMatch({ id: 't', competitionId: 'x', seed, home, away: sheet('V', 78), userId: 'user', halfSeconds: 60, official: true });
}

test('encadenar jugadas distintas mejora el remate; repetir lo mismo, no', () => {
  const m = live(3);
  m.flow = newFlow();
  const me = m.players.find((p) => p.id === 'user')!;
  assert.equal(shotEdge(m, me, 30, true).tricky, -0);
  assert.ok(shotEdge(m, me, 30, true).tricky < 0, 'el segundo tiro lejano seguido ya se lo saben');
  played(m, me, 'regate'); played(m, me, 'regate');
  assert.equal(flowLevel(m), 1);
  played(m, me, 'pared');
  assert.equal(flowLevel(m), 2);
  assert.ok(shotEdge(m, me, 30, true).tricky > FLOW.keeper[1]);
  assert.equal(dribbleRead(m, me), 0);
  dribbleRead(m, me);
  assert.ok(dribbleRead(m, me) > 0);
});

test('si la sueltas, arrancas y la pides, te la devuelven; si no la pides, solo a veces', () => {
  const walls = { pides: 0, callas: 0 };
  for (const how of ['pides', 'callas'] as const) for (let seed = 1; seed <= 24; seed++) {
    const m = live(seed);
    m.phase = 'en-juego'; m.takerId = null;
    const me = m.players.find((p) => p.id === 'user')!;
    const mate = m.players.find((p) => p.side === me.side && p.position !== 'POR' && p !== me)!;
    for (const p of m.players) if (p.side !== me.side && p.position !== 'POR') p.pos = { x: 45, y: p.pos.y };
    me.pos = { x: 0, y: 0 }; mate.pos = { x: 8, y: 6 }; mate.vel = { x: 0, y: 0 };
    m.ballOwnerId = 'user'; m.ball.x = 0.4; m.ball.y = 0; m.ownerImmune = 1;
    stepMatch(m, { ...idle, move: { x: 0.8, y: 0.6 }, command: { type: 'pase', kind: 'raso', power: 0.2 } });
    for (let i = 0; i < 60 * 4 && !m.flow!.chain.includes('pared'); i++) { if (how === 'pides') m.callForBall = 1; stepMatch(m, { ...idle, move: { x: 1, y: 0 }, sprint: true }); }
    if (m.flow!.chain.includes('pared')) walls[how]++;
  }
  assert.ok(walls.pides >= 15 && walls.callas < walls.pides && walls.callas >= 5, JSON.stringify(walls));
});

test('quien te marca va pegado a ti, y el partido cambia a mitad de la segunda parte', () => {
  const gap = (marked: boolean) => {
    let sum = 0; let n = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const m = live(seed);
      const id = m.players.find((p) => p.side === 'visitante' && p.position === 'DFC')!.id;
      m.plot = { id: 'sombra', twistAt: null, ...(marked ? { marker: id } : {}) };
      m.phase = 'en-juego'; m.takerId = null;
      const user = m.players.find((p) => p.id === 'user')!;
      user.pos = { x: 15, y: -25 };
      m.players.find((p) => p.id === id)!.pos = { x: 25, y: -12 };
      for (let i = 0; i < 120 && m.phase === 'en-juego'; i++) stepMatch(m, idle);
      if (m.phase !== 'en-juego') continue;
      n++;
      const him = m.players.find((p) => p.id === id)!;
      sum += Math.hypot(user.pos.x - him.pos.x, user.pos.y - him.pos.y);
    }
    assert.ok(n > 3);
    return sum / n;
  };
  const [free, tight] = [gap(false), gap(true)];
  assert.ok(tight < 8 && tight < free * 0.6, `${tight} / ${free}`);
  const m = live(5);
  m.plot = { id: 'sombra', twistAt: PLOT.twist[0] };
  runMatch(m, (s) => minuteOf(s) >= 75);
  assert.ok(m.plot.twist, 'sin giro');
});

test('ninguna animación de los menús pisa a otra del partido', () => {
  const css = ['style', 'menu'].map((f) => readFileSync(new URL(`../src/ui/${f}.css`, import.meta.url), 'utf8')).join('');
  const names = [...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
