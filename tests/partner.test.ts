import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOG } from '../src/data/catalog.ts';
import { advance, prepareMatch } from '../src/engine/career/matchday.ts';
import { memoryOf } from '../src/engine/career/memory.ts';
import { levelOf, partnerFor, partnerOf, playTogether, togetherIn } from '../src/engine/career/partner.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { duoOf } from '../src/engine/match/flair.ts';
import { runMatch, stepMatch } from '../src/engine/match/step.ts';
import type { MatchState } from '../src/types/index.ts';

const career = (seed = 4) => {
  const st = createCareer(CATALOG, { name: 'Leo', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'rmadrid', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st); advance(st);
  st.player.squadStatus = 'estrella';
  return st;
};
test('la química sube con partidos y goles a medias, y solo con quien sigue en el equipo', () => {
  const st = career();
  const { squad } = st.clubs.find((c) => c.id === 'rmadrid')!;
  const [a, b] = squad.filter((q) => q.id !== 'user').slice(3, 5) as [typeof squad[number], typeof squad[number]];
  const mates = [a, b].map((q) => ({ id: q.id, name: q.name }));
  assert.deepEqual(partnerFor(st), {});
  const notes: string[] = [];
  for (let i = 0; i < 14; i++) notes.push(...playTogether(st, { mates, links: i % 3 ? [] : [b.id] }, 90));
  assert.equal(partnerOf(st)!.id, b.id);
  assert.equal(levelOf(partnerOf(st)!), 2);
  assert.equal(notes.length, 2);
  assert.deepEqual(playTogether(st, { mates, links: [] }, 5), []);
  st.clubs.find((c) => c.id === 'rmadrid')!.squad = squad.filter((q) => q.id !== b.id);
  assert.equal(partnerOf(st)!.id, a.id);
  for (let i = 0; i < 80; i++) playTogether(st, { mates: squad.map((q) => ({ id: q.id, name: q.name })), links: [] }, 90);
  assert.ok(memoryOf(st).partners!.length <= 30);
});
test('en el campo, tu socio te la da más', () => {
  // La misma jugada muchas veces, y solo cambia el azar: un partido entero depende de demasiadas cosas.
  // Varias veces en las que recibe el balón, en varios partidos.
  const moments: { s: MatchState; mate: string }[] = [];
  for (const seed of [1, 2, 3]) {
    const m = prepareMatch(career(seed), 120, true)!;
    m.controlledPlayerId = null;
    const me = m.players.find((p) => p.id === m.userId)!;
    const mate = m.players.find((p) => p.side === me.side && p !== me && p.position === 'MC')!.id;
    let had = false;
    runMatch(m, (s) => { const has = s.phase === 'en-juego' && s.ballOwnerId === mate; if (has && !had) moments.push({ s: structuredClone(s), mate }); had = has; return false; });
  }
  const passes = (level: number): number => {
    let n = 0;
    for (const [k, at] of moments.entries()) for (let seed = 1; seed <= 12; seed++) {
      const s = structuredClone(at.s);
      const { mate } = at;
      s.rngStep = (seed + k * 12) * 7919;
      if (level) s.partner = { id: mate, level };
      for (let i = 0; i < 240 && s.ballOwnerId === mate && s.phase === 'en-juego'; i++) stepMatch(s);
      if (s.pass?.fromId === mate && s.pass.toId === s.userId) n++;
    }
    return n;
  };
  const [without, withIt] = [passes(0), passes(3)];
  assert.ok(withIt > without, `${withIt} pases con socio y ${without} sin él, de ${moments.length * 12}`);
});
test('el gol a medias se celebra en pareja', () => {
  const m = prepareMatch(career(), 60, true)!;
  const me = m.players.find((p) => p.id === m.userId)!;
  const mate = m.players.find((p) => p.side === me.side && p !== me && p.position === 'MC')!;
  m.partner = { id: mate.id, level: 2 };
  while (m.phase !== 'en-juego') stepMatch(m);
  me.celebration = 'avion';
  me.pos = { x: 40 * (me.side === 'local' ? 1 : -1), y: 5 };
  mate.pos = { x: me.pos.x - 6, y: 0 };
  m.events.push({ minute: 5, type: 'gol', side: me.side, playerId: me.id, assistId: mate.id });
  m.phase = 'gol'; m.phaseTimer = 6; m.ballOwnerId = null;
  assert.equal(duoOf(m, m.events.at(-1)!), mate.id);
  for (let i = 0; i < 270; i++) { stepMatch(m); }
  assert.ok(Math.hypot(me.pos.x - mate.pos.x, me.pos.y - mate.pos.y) < 3);
  assert.equal(mate.celebration, 'avion');
  assert.deepEqual(togetherIn(m, me.id).links, [mate.id]);
});
