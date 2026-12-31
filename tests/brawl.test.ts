import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brawlFilm } from '../src/app/brawl.ts';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { ECHO_EVENTS } from '../src/data/echoes.ts';
import { settleMatchday, type Performance } from '../src/engine/career/matchday.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { advance } from '../src/engine/career/matchday.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { tension } from '../src/engine/match/brawl.ts';
import { awardFoul } from '../src/engine/match/rules.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { stepMatch } from '../src/engine/match/step.ts';
import type { MatchState } from '../src/types/index.ts';
import { sheet } from './team.ts';

const match = (seed: number, spicy = false): MatchState => {
  const m = createMatch({ id: 'x', competitionId: 'x', seed, home: sheet('L', 78), away: sheet('V', 78), spicy, halfSeconds: 120 });
  while (m.phase !== 'en-juego') stepMatch(m);
  return m;
};
const at = (m: MatchState, minute: number) => { m.half = 2; m.clock = (minute - 45) / 45 * m.halfSeconds; return m; };

test('solo saltan chispas con el partido caliente', () => {
  assert.equal(tension(at(match(1), 60)), 0);
  const tied = tension(at(match(1), 88));
  assert.ok(tied > 0.1);
  const open = at(match(1), 88);
  open.teams.local.goals = 3;
  assert.equal(tension(open), 0, 'con el partido resuelto no');
  const derby = at(match(1, true), 60);
  const calm = tension(derby);
  derby.teams.local.stats.fouls = derby.teams.visitante.stats.fouls = 8;
  assert.ok(tension(derby) > calm && calm > 0, 'cada falta calienta más un derbi');
  assert.ok(tension(at(match(1, true), 88)) > tied);
});

test('una riña trae tarjetas, no se repite y el partido sigue', () => {
  let fights = 0, cards = 0, reds = 0;
  for (let seed = 1; seed <= 200 && fights < 25; seed++) {
    const m = at(match(seed, true), 85);
    const by = m.players.find((p) => p.id === 'V5')!, on = m.players.find((p) => p.id === 'L8')!;
    by.pos = { x: 5, y: 3 }; on.pos = { x: 4, y: 3 };
    awardFoul(m, by, on, false);
    const e = m.events.find((x) => x.type === 'rina');
    if (!e) continue;
    fights++;
    cards += m.events.filter((x) => x.type === 'amarilla' || x.type === 'roja').length;
    reds += m.events.filter((x) => x.type === 'roja').length;
    assert.equal(tension(m), 0);
    const film = brawlFilm(m, e)!;
    for (let t = 0; t < film.seconds; t += 0.2) for (const p of film.at(t).players) assert.ok(Number.isFinite(p.pos.x) && Number.isFinite(p.pos.y));
    for (let i = 0; i < 600; i++) stepMatch(m);
    assert.ok(m.players.every((p) => !p.sentOff), 'el expulsado se va');
  }
  assert.ok(fights >= 25, `${fights}`);
  assert.ok(cards / fights > 1.2 && reds / fights < 0.8, `${cards} tarjetas, ${reds} rojas en ${fights}`);
});

test('meterte en una riña se nota después: sanción, relaciones y una charla pendiente', () => {
  const after = (brawl: boolean, red: boolean) => {
    const st = createCareer(CATALOG, { name: 'P', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed: 4, clubId: 'betis', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
    startSeason(st); advance(st);
    const perf: Performance = { score: [1, 1], minutes: 90, goals: 0, assists: 0, rating: 6.4, yellow: !red, red, injured: false, energy: 60, cleanSheet: false, ...(brawl ? { brawl: true } : {}) };
    settleMatchday(st, perf);
    return st;
  };
  const [calm, fight, out] = [after(false, false), after(true, false), after(true, true)];
  assert.ok(fight.player.relationships.coach < calm.player.relationships.coach && fight.player.relationships.dressingRoom > calm.player.relationships.dressingRoom);
  assert.equal(out.player.discipline.suspended, BALANCE_CONFIG.discipline.redSuspensionMatches.violent);
  assert.equal(fight.pendingDecision?.eventId, 'rina');
  assert.equal(out.pendingDecision?.eventId, 'rina-expulsado');
  for (const id of ['rina', 'rina-expulsado']) assert.ok(ECHO_EVENTS.some((e) => e.id === id));
});

test('no hay bronca en todos los partidos', () => {
  const rate = (spicy: boolean) => { let n = 0; for (let seed = 1; seed <= 8; seed++) { const m = match(seed * 31, spicy); while (m.phase !== 'final') stepMatch(m); n += Number(m.events.some((e) => e.type === 'rina')); } return n; };
  const [normal, derby] = [rate(false), rate(true)];
  if (process.env.VER) console.log({ normal, derby });
  assert.ok(normal <= 4 && derby <= 7, `${normal} ${derby}`);
});
