import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDrill, drillQuality, stepDrill, type Drill } from '../src/engine/match/drills.ts';
import type { DrillType, MatchInput, Vec2 } from '../src/types/index.ts';
import { sheet } from './team.ts';

const idle: MatchInput = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };
const GLOVES = ['paradas', 'penales', 'salidas', 'aereos', 'saque', 'tutorial-portero'];
const unit = (v: Vec2): Vec2 => { const k = Math.hypot(v.x, v.y); return k < 0.15 ? { x: 0, y: 0 } : { x: v.x / k, y: v.y / k }; };

/** Alguien que ha entendido el ejercicio, sin ser un robot perfecto. */
function skilled(d: Drill, tick: number): MatchInput {
  const m = d.match;
  const me = m.players.find((p) => p.id === 'user')!;
  const owns = m.ballOwnerId === 'user';
  const owner = m.players.find((p) => p.id === m.ballOwnerId);
  const to = (x: number, y: number) => unit({ x: x - me.pos.x, y: y - me.pos.y });
  const b = m.ball;
  const input: MatchInput = { ...idle, sprint: true };
  const kind = d.type === 'tutorial-portero' ? ['paradas', 'salidas', 'aereos', 'saque'][d.results.length] : d.type;
  const guard = () => {
    const at = b.y + b.vy / Math.abs(b.vx || 1) * (b.x - me.pos.x);
    input.move = { x: 0, y: Math.max(-1, Math.min(1, (at - me.pos.y) * 2)) };
    if (m.shot && Math.abs(b.x - me.pos.x) < 8) input.command = { type: 'entrada' };
  };
  switch (kind) {
    case 'paradas': if (m.shot) guard(); else input.move = { x: 0, y: Math.max(-1, Math.min(1, b.y * 0.12 - me.pos.y)) }; break;
    case 'penales': {
      if (m.shot) guard();
      break;
    }
    case 'salidas': if (m.shot) guard(); else if (owner) input.move = to(owner.pos.x - 2.5, owner.pos.y * 0.85); else input.move = to(b.x, b.y); break;
    case 'aereos': case 'despejes': case 'remates': {
      if (d.cue && !owner) { input.move = to(d.target!.x, d.target!.y); if (Math.hypot(d.target!.x - me.pos.x, d.target!.y - me.pos.y) < 0.9) input.move = { x: 0, y: 0 }; }
      if (kind !== 'aereos' && d.cue && !owner && !me.heading && Math.hypot(b.x - me.pos.x, b.y - me.pos.y) < (kind === 'remates' ? 11 : 99) && tick % 10 === 0) input.command = { type: 'cabezazo', power: 0.6 };
      if (kind === 'remates' && me.heading && Math.hypot(b.x - me.pos.x, b.y - me.pos.y) < 5) input.move = to(m.pitch.length / 2, me.pos.y > 0 ? -1.5 : 1.5);
      if (owns) { input.move = kind === 'remates' ? { x: 1, y: -me.pos.y * 0.05 } : { x: 1, y: Math.sign(me.pos.y || 1) }; if (tick % 20 === 0) input.command = { type: 'tiro', power: 0.7, curl: 0 }; }
      break;
    }
    case 'saque': case 'hueco': {
      const t = m.players.find((p) => p.id === d.targetId)!;
      const lead = kind === 'hueco' ? 9 : 0;
      input.move = to(t.pos.x + lead, t.pos.y);
      input.sprint = false;
      if (kind === 'hueco' && owns && t.vel.x < 2.5) input.move = { x: 0, y: 0 };
      else if (owns && tick % 10 === 0) input.command = { type: 'pase', kind: kind === 'hueco' ? 'filtrado' : 'raso', power: kind === 'hueco' ? 0.45 : 0.5 };
      break;
    }
    case 'robos':
      // Aguantar delante, entre él y la portería, y meter el pie cuando está cerca.
      if (!owner || owns) { input.move = to(b.x, b.y); break; }
      input.press = true;
      input.move = to(b.x - 1.6, b.y - Math.sign(b.y) * 0.3);
      input.sprint = b.x < me.pos.x + 3;
      if (Math.hypot(b.x - me.pos.x, b.y - me.pos.y) < 1.3 && me.pos.x < b.x && tick % 12 === 0) input.command = { type: 'entrada' };
      break;
    case 'anticipar': {
      const lean = owner && !owns ? Math.sign(Math.sin(owner.facing)) : 0;
      if (m.pass) input.move = to(b.x + b.vx * 0.45, b.y + b.vy * 0.45); else input.move = to(-3, lean * 4);
      break;
    }
    case 'centros': input.move = { x: 1, y: 0 }; if (owns && b.x > m.pitch.length / 2 - 20) { const t = m.players.find((p) => p.id === d.targetId)!; input.move = to(t.pos.x, t.pos.y); input.command = { type: 'elevado', power: 0.5 }; } break;
    case 'definicion': input.move = to(m.pitch.length / 2, 0); if (owns && b.x > m.pitch.length / 2 - 14) { input.move = { x: 0.6, y: me.pos.y > 0 ? -0.8 : 0.8 }; input.command = { type: 'tiro', power: 0.55, curl: 0 }; } break;
  }
  return input;
}
function play(type: DrillType, seed: number, able: boolean) {
  const own = sheet('L', 75);
  own.starters[GLOVES.includes(type) ? 0 : 9]!.id = 'user';
  const d = createDrill(type, own, sheet('V', 72), seed);
  let ticks = 0;
  for (; d.stage !== 'fin' && ticks < 60 * 200; ticks++) stepDrill(d, able && d.stage !== 'resultado' ? skilled(d, ticks) : { ...idle });
  return { hits: d.results.filter(Boolean).length, done: d.stage === 'fin', total: d.total, quality: drillQuality(d), seconds: ticks / 60 };
}

for (const type of ['penales', 'salidas', 'aereos', 'saque', 'robos', 'despejes', 'anticipar', 'hueco', 'centros', 'definicion', 'remates', 'tutorial-portero'] as DrillType[]) {
  test(`ejercicio de puesto ${type}: se puede hacer bien, premia saber y termina`, () => {
    let good = 0, none = 0, total = 0, seconds = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const a = play(type, seed, true);
      const b = play(type, seed, false);
      assert.ok(a.done && b.done, 'no termina');
      good += a.hits; none += b.hits; total += a.total; seconds += a.seconds / 8;
    }
    if (process.env.VER) console.log(`${type}: hábil ${good}/${total}, quieto ${none}/${total}, ${seconds.toFixed(0)} s`);
    assert.ok(good > none * 1.2 && good / total > 0.3, `${good} frente a ${none} de ${total}`);
    assert.ok(seconds < 75);
  });
}
