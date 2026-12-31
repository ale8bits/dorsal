import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { PLOTS } from '../src/config/plots.ts';
import { DEED_OF, ROLES } from '../src/config/roles.ts';
import { DARE_TEXT, AIM_TEXT } from '../src/data/journey.ts';
import { MISSION_TEXT } from '../src/data/plots.ts';
import { TRAIN_TEXT } from '../src/data/roles.ts';
import { SKILLS } from '../src/data/skills.ts';
import { DRILL_TEXT, GOAL_TEXT } from '../src/data/story.ts';
import { TALKS } from '../src/data/talks.ts';
import { drillOf, missionOf, needOf, simulateDeeds } from '../src/engine/career/roles.ts';
import { mulberry32 } from '../src/engine/core/rng.ts';
import { stepClean } from '../src/engine/match/roles.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import type { AttributeKey, CareerState, MissionId, PlotId, Position, RoleId } from '../src/types/index.ts';
import { sheet } from './team.ts';

const roles = Object.keys(ROLES) as RoleId[];
const ATTACK = ['gol', 'asistencia', 'participar', 'doblete', 'doble', 'crear', 'desborde', 'repertorio'];

test('cada puesto tiene lo suyo entero: ejercicios, textos, encargos, metas y jugadas', () => {
  for (const role of roles) {
    const r = ROLES[role];
    for (const [focus, t] of Object.entries(r.train)) {
      const text = TRAIN_TEXT[role][focus as keyof typeof r.train];
      assert.ok(text.name && text.gains && text.gives, `${role} ${focus}`);
      for (const d of t.drills) assert.ok(DRILL_TEXT[d] && BALANCE_CONFIG.drills.attempts[d] > 0, d);
    }
    for (const g of [...r.goals, ...r.bench]) assert.ok(GOAL_TEXT[g], g);
    for (const a of r.aims) assert.ok(AIM_TEXT[a], a);
    for (const s of r.skills) assert.ok(SKILLS[s], s);
    for (const id of Object.keys(DEED_OF)) if (GOAL_TEXT[id as 'gol']?.includes('{n}')) assert.ok(needOf(role, id)! > 0);
  }
  assert.ok(DARE_TEXT.para.includes('{n}') && DARE_TEXT.roba.includes('{n}'));
});
test('de portero no se entrena ni se pide nada de jugador de campo', () => {
  const por = ROLES.POR;
  const drills = Object.values(por.train).flatMap((t) => t.drills);
  for (const d of drills) assert.ok(['paradas', 'penales', 'salidas', 'aereos', 'saque'].includes(d), d);
  for (const id of [...por.goals, ...por.bench, ...por.aims]) assert.ok(!ATTACK.includes(id) && id !== 'goles' && id !== 'asistencias', id);
  const rng = mulberry32(3);
  for (const [id, x] of Object.entries(PLOTS) as [PlotId, (typeof PLOTS)[PlotId]][]) {
    if (x.not?.includes('POR') || (x.only && !x.only.includes('POR'))) continue;
    for (let k = 0; k < 8; k++) for (const bench of [true, false]) {
      const m = missionOf('POR', x.mission as MissionId, bench, rng);
      assert.ok(!ATTACK.includes(m) && m !== 'superar', `${id}: ${m}`);
      assert.ok(MISSION_TEXT[m]);
    }
  }
});
test('dos puestos distintos no viven la misma semana', () => {
  const week = (r: RoleId) => Object.values(TRAIN_TEXT[r]).map((t) => t.name).join();
  assert.equal(new Set(roles.map(week)).size, roles.length);
  assert.equal(new Set(roles.map((r) => ROLES[r].goals.join())).size, roles.length);
  const st = { player: { position: 'EI' as Position }, season: { year: 2026, cursor: 0 } } as CareerState;
  const a = drillOf(st, 'balon-parado');
  st.season.cursor = 1;
  assert.notEqual(drillOf(st, 'balon-parado'), a, 'los ejercicios se turnan');
});
test('ningún entrenamiento sube el nivel mucho más deprisa que los demás', () => {
  const weights = BALANCE_CONFIG.rating.weights as Record<string, Partial<Record<AttributeKey, number>>>;
  const top = Object.fromEntries(roles.map((role) => {
    const w = weights[({ LAT: 'DFC', MCO: 'MC' } as Record<string, string>)[role] ?? role]!;
    return [role, Math.max(...Object.values(ROLES[role].train).map((t) => Object.entries(t.keys).reduce((s, [k, v]) => s + v * (w[k as AttributeKey] ?? 0), 0)))];
  }));
  for (const role of roles) assert.ok(top[role]! <= 0.66, `${role} ${top[role]}`);
});
test('las conversaciones no repiten identificador', () => {
  const ids = Object.values(TALKS).flat().map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
});
test('en simulado, cada uno hace lo suyo y no regala ni quita nota de media', () => {
  const rng = mulberry32(11);
  for (const role of roles) {
    let sum = 0;
    let total = 0;
    for (let i = 0; i < 1500; i++) { const x = simulateDeeds(rng, role, 0, 0, 90); sum += x.rating; total += x.deeds.saves; }
    assert.ok(Math.abs(sum / 1500) < 0.04, `${role} ${sum / 1500}`);
    assert.equal(total > 0, role === 'POR');
  }
});
test('no encajar da nota a quien defiende, y solo mientras dure', () => {
  const m = createMatch({ id: 't', competitionId: 'x', seed: 4, home: sheet('L', 75), away: sheet('V', 75), userId: null, halfSeconds: 60 });
  m.phase = 'en-juego';
  const keeper = m.players.find((p) => p.side === 'local' && p.position === 'POR')!;
  const nine = m.players.find((p) => p.side === 'local' && p.position === 'DC')!;
  const [a, b] = [keeper.rating, nine.rating];
  m.tick = 60; stepClean(m);
  assert.ok(keeper.rating > a && nine.rating === b);
  const c = keeper.rating;
  m.teams.visitante.goals = 1;
  stepClean(m);
  assert.equal(keeper.rating, c);
});
