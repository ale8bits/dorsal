import assert from 'node:assert/strict';
import { test } from 'node:test';
import { managerSetup, noteText, squadView, type DtDraft } from '../src/app/dt.ts';
import { benchView, staffView, tacticsView } from '../src/app/dt-team.ts';
import { Game } from '../src/app/game.ts';
import { TEAM } from '../src/config/team.ts';
import { dt, myClub } from '../src/engine/manager/core.ts';
import { clash, edgeOf, lineupBoost, pickEleven } from '../src/engine/manager/lineup.ts';
import { levelOf } from '../src/engine/manager/week.ts';
import { FORMATIONS } from '../src/engine/match/formations.ts';
import { minuteOf } from '../src/engine/match/kicks.ts';
import { runMatch, stepMatch } from '../src/engine/match/step.ts';
import type { Formation, PlayStyle } from '../src/types/index.ts';

const memory = () => { const m = new Map<string, string>(); return { read: (k: string) => m.get(k) || null, write: (k: string, v: string) => { m.set(k, v); return true; } }; };
const draft = (o: Partial<DtDraft> = {}): DtDraft => ({ name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'reconocido', seed: 11, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: 'laliga', clubId: '', jobless: false, ...o });
function begin(o: Partial<DtDraft> = {}, store = memory()): Game { const g = new Game(store); assert.ok(g.startManager(managerSetup(draft(o)))); return g; }
const at = (g: Game) => dt(g.state!);
const idle = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };
const clean = (x: unknown) => assert.ok(!/undefined|NaN|\{[a-z]/.test(JSON.stringify(x).replace(/\{"/g, '')), 'textos completos');

test('todos los dibujos tienen once puestos y un portero, y el equipo cabe en ellos', () => {
  const g = begin();
  for (const f of Object.keys(FORMATIONS) as Formation[]) {
    assert.equal(FORMATIONS[f].length, 11, f);
    assert.equal(FORMATIONS[f].filter((s) => s.position === 'POR').length, 1);
    assert.ok(g.dt.plan({ formation: f }));
    const eleven = pickEleven(at(g), myClub(g.state!)!);
    assert.equal(new Set(eleven.map((q) => q.id)).size, 11);
    assert.equal(eleven[0]!.position, 'POR');
    clean(tacticsView(g.state!, 3));
  }
  assert.ok(!g.dt.plan({ formation: '9-0-1' as Formation }));
});
test('poner a un jugador: entra en su puesto, los que ya estaban se cambian y el asistente puede volver a elegir', () => {
  const g = begin();
  const club = myClub(g.state!)!;
  const eleven = pickEleven(at(g), club).map((q) => q.id);
  assert.ok(g.dt.place(5, eleven[8]!));
  const now = pickEleven(at(g), club).map((q) => q.id);
  assert.equal(now[5], eleven[8]); assert.equal(now[8], eleven[5]);
  const spare = club.squad.find((q) => !now.includes(q.id) && q.position !== 'POR')!;
  assert.ok(g.dt.place(9, spare.id));
  assert.equal(pickEleven(at(g), club)[9]!.id, spare.id);
  assert.ok(g.play()); const mine = g.match!.humans![0]!;
  assert.ok(g.match!.players.some((p) => p.id === spare.id && p.side === mine), 'sale al campo quien tú pones');
  g.match = null;
  g.dt.plan({ formation: '3-5-2' });
  assert.ok(pickEleven(at(g), club).some((q) => q.id === spare.id), 'al cambiar de dibujo siguen los mismos');
  g.dt.plan({ auto: true });
  assert.ok(tacticsView(g.state!, null)!.auto);
  at(g).shape[eleven[3]!]!.out = { left: 2, what: 'golpe' };
  assert.ok(!pickEleven(at(g), club).some((q) => q.id === eleven[3]), 'un lesionado no juega');
  assert.ok(!g.dt.place(3, eleven[3]!));
});
test('la táctica cuenta: estilos que se comen entre sí, dibujo dominado, cansancio y ánimo', () => {
  for (const a of Object.keys(TEAM.beats) as PlayStyle[]) for (const b of Object.keys(TEAM.beats) as PlayStyle[]) assert.equal(clash(a, b) + clash(b, a), 0, `${a}-${b}`);
  const g = begin();
  const club = myClub(g.state!)!;
  const m = at(g);
  const base = edgeOf(m, club, { ovr: club.ovr, style: 'equilibrio' });
  g.dt.plan({ formation: '5-3-2' });
  assert.ok(edgeOf(m, club, { ovr: club.ovr, style: 'equilibrio' }).known < base.known, 'un dibujo nuevo cuesta');
  g.dt.plan({ formation: '4-3-3' });
  const fresh = lineupBoost(m, club);
  for (const s of Object.values(m.shape)) s.energy = 45;
  const tired = lineupBoost(m, club);
  assert.ok(tired < fresh - 1.5, `cansados rinden menos: ${tired} y ${fresh}`);
  for (const s of Object.values(m.shape)) { s.energy = 100; s.morale = 95; s.form = 0.8; }
  assert.ok(lineupBoost(m, club) > fresh + 1);
  assert.ok(Number.isFinite(levelOf(g.state!, club.id, g.state!.clubs.find((c) => c.id !== club.id && c.competitionId === club.competitionId)!.id)));
});
test('jugar cansa, no jugar molesta, y las promesas se cobran', () => {
  const g = begin();
  const m = at(g);
  const club = myClub(g.state!)!;
  const starters = pickEleven(m, club).map((q) => q.id);
  const star = [...club.squad].filter((q) => !['POR'].includes(q.position)).sort((a, b) => b.ovr - a.ovr)[0]!;
  // Se deja al mejor en el banquillo a propósito.
  const other = club.squad.find((q) => !starters.includes(q.id) && q.position !== 'POR')!;
  g.dt.place(starters.indexOf(star.id), other.id);
  const mood = m.shape[star.id]!.morale;
  assert.ok(g.dt.chat(star.id, 'prometer'));
  assert.ok(m.shape[star.id]!.morale > mood);
  assert.ok(!g.dt.chat(star.id, 'prometer'), 'no se promete dos veces');
  let broke = false;
  for (let i = 0; i < 6; i++) { g.dt.simulate(); if (m.phase === 'despido') return; g.dt.next(); if (m.plan.auto) assert.fail('sigue mandando tu once'); broke ||= m.notes.some((n) => n.id === 'promesa-rota'); }
  if (m.shape[star.id]!.apps === 0) assert.ok(broke, 'la promesa rota se nota');
  const v = squadView(g.state!)!;
  assert.ok(v.rows.some((r) => r.shape.apps >= 4));
  assert.ok(v.rows.reduce((n, r) => n + r.shape.goals, 0) >= 0);
  for (const s of Object.values(m.shape)) for (const k of [s.energy, s.morale]) assert.ok(k >= 0 && k <= 100);
  clean(v.rows);
});
test('una temporada entera: hay lesiones, sanciones y altas, y siempre salen once', () => {
  const g = begin({ seed: 5 });
  const m = at(g);
  g.dt.plan({ work: 'fuerte', dial: ['press', 2] });
  const seen = new Set<string>();
  for (let i = 0; i < 120 && m.phase !== 'cierre' && m.clubId; i++) {
    if (m.phase === 'despacho') { assert.equal(new Set(pickEleven(m, myClub(g.state!)!).map((q) => q.id)).size, 11); m.board = Math.max(m.board, 60); g.dt.simulate(); } else g.dt.next();
    for (const n of m.notes) { seen.add(n.id); clean(noteText(g.state!, n)); }
  }
  assert.ok(m.clubId && m.phase === 'cierre');
  for (const id of ['lesion', 'alta', 'sancion']) assert.ok(seen.has(id), id);
  assert.ok((m.plan.known['4-3-3'] ?? 0) > 95, 'el dibujo se domina jugando');
});
test('los ayudantes se contratan con el presupuesto y sus sueldos salen de la caja', () => {
  const g = begin();
  const m = at(g);
  const v = staffView(g.state!)!;
  clean(v);
  assert.equal(v.roles.length, 6);
  const role = v.roles.find((r) => r.hire.some((h) => h.can))!;
  const who = role.hire.find((h) => h.can)!;
  const { transfers } = m.money;
  assert.ok(g.dt.hire(who.id));
  assert.ok(m.money.transfers < transfers);
  assert.equal(m.staff.filter((x) => x.role === role.role).length, 1);
  assert.equal(m.staff.find((x) => x.role === role.role)!.id, who.id);
  m.money.transfers = 0;
  assert.ok(!g.dt.hire(m.hire[0]!.id), 'sin dinero no se contrata');
});
test('desde la banda: el partido se juega solo, los cambios entran al pararse y el dibujo cambia', () => {
  const g = begin();
  assert.ok(g.play(true));
  const m = g.match!;
  assert.equal(m.humans, undefined);
  const side = m.teams.local.clubId === at(g).clubId ? 'local' : 'visitante';
  while (minuteOf(m) < 20 && m.phase !== 'final') stepMatch(m, idle);
  const v = benchView(g.state!, m, null);
  const [out, sub] = [v.field.find((p) => p.position !== 'POR')!, v.bench.find((p) => p.position !== 'POR')!];
  assert.equal(g.dt.order(m, { sub: [out.id, sub.id] }), null);
  assert.equal(benchView(g.state!, m, null).left, v.left - 1);
  assert.equal(g.dt.order(m, { sub: ['nadie', sub.id] }), 'Ese jugador ya no está en el campo.');
  assert.equal(g.dt.order(m, { formation: '5-3-2', mentality: 'bus', style: 'cierre' }), null);
  assert.equal(m.teams[side].formation, '5-3-2'); assert.equal(m.teams[side].mentality, 'bus');
  assert.equal(m.players.filter((p) => p.side === side && ['DFC', 'LI', 'LD'].includes(p.position)).length, 5);
  runMatch(m);
  assert.ok([...m.players, ...m.teams[side].replaced].some((p) => p.id === sub.id), 'el cambio entró');
  assert.ok(m.events.filter((e) => e.type === 'cambio' && e.side === side && !e.hurt).length <= 1, 'sin cambios que no pediste');
  if (g.needsShootout()) { g.beginShootout(); g.skipShootout(); }
  g.finishMatch();
  assert.equal(at(g).phase, 'informe');
  assert.equal(at(g).shape[sub.id]?.apps, 1);
});
test('una partida de la primera fase se abre y recibe pizarra, estado y ayudantes', () => {
  const store = memory();
  const g = begin({}, store);
  const raw = JSON.parse(JSON.stringify(g.state));
  for (const k of ['plan', 'shape', 'staff', 'hire', 'talks']) delete raw.manager[k];
  assert.ok(g.load(JSON.stringify(raw)));
  assert.ok(at(g).plan.formation && at(g).staff.length === 6 && Object.keys(at(g).shape).length === myClub(g.state!)!.squad.length);
  g.dt.simulate();
  assert.equal(at(g).phase, 'informe');
});
