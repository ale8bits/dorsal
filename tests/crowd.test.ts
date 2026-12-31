import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CrowdBrain, crowdSize } from '../src/app/crowd.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { stepMatch } from '../src/engine/match/step.ts';
import type { MatchEvent, MatchState } from '../src/types/index.ts';
import { sheet } from './team.ts';

const game = (): MatchState => {
  const m = createMatch({ id: 'x', competitionId: 'x', seed: 4, home: sheet('L', 76), away: sheet('V', 76), userId: null });
  while (m.phase !== 'en-juego') stepMatch(m);
  return m;
};
const add = (m: MatchState, type: MatchEvent['type'], side: MatchEvent['side']) => m.events.push({ minute: 10, type, side, playerId: null });

test('la grada celebra lo suyo y enmudece con el gol visitante', () => {
  const m = game(); const c = new CrowdBrain(m);
  add(m, 'gol', 'local'); m.teams.local.goals = 1;
  const party = c.read(m, 0, 0.1);
  assert.deepEqual(party.shouts, ['gol']); assert.equal(party.humor, 'canto'); assert.equal(party.heat, 1);
  assert.deepEqual(c.read(m, 0, 0.1).shouts, [], 'cada cosa se grita una vez');
  add(m, 'gol', 'visitante'); m.teams.visitante.goals = 1;
  const hush = c.read(m, 0, 0.1);
  assert.deepEqual(hush.shouts, ['gol-visita']); assert.equal(hush.humor, 'silencio'); assert.ok(hush.level <= 0.1);
  for (let i = 0; i < 60; i++) c.read(m, 0, 0.1);
  assert.notEqual(c.read(m, 0, 0.1).humor, 'silencio');
});
test('pita al rival, protesta las tarjetas propias y aplaude a su portero', () => {
  const m = game(); const c = new CrowdBrain(m);
  add(m, 'falta', 'visitante'); add(m, 'amarilla', 'local'); add(m, 'parada', 'local'); add(m, 'parada', 'visitante');
  assert.deepEqual(c.read(m, 0, 0.1).shouts, ['pitos', 'bronca', 'aplauso', 'uy']);
});
test('perdiendo al final empuja con palmas; goleada en contra, murmullo; ganando de dos, olés', () => {
  const m = game(); const c = new CrowdBrain(m);
  m.ball.x = 0; m.half = 2; m.clock = m.halfSeconds * 0.9; m.teams.visitante.goals = 1;
  assert.equal(c.read(m, 0, 0.1).humor, 'palmas');
  m.teams.visitante.goals = 3;
  assert.equal(c.read(m, 0, 0.1).humor, 'murmullo');
  m.teams.local.goals = 5;
  const mates = m.players.filter((p) => p.side === 'local');
  const heard = Array.from({ length: 8 }, (_, i) => { m.ballOwnerId = mates[i]!.id; return c.read(m, 0, 0.1).shouts; }).flat();
  assert.ok(heard.filter((x) => x === 'ole').length >= 3);
});
test('en el barrio hay cuatro gatos', () => { assert.ok(crowdSize(5) < crowdSize(4) && crowdSize(4) < crowdSize(1)); });
