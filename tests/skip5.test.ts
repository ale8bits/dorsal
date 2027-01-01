import test from 'node:test';
import assert from 'node:assert/strict';
import { managerSetup } from '../src/app/dt.ts';
import { Game } from '../src/app/game.ts';
import { dt } from '../src/engine/manager/core.ts';

const memory = () => { const m = new Map<string, string>(); return { read: (k: string) => m.get(k) ?? null, write: (k: string, v: string) => { m.set(k, v); return true; } }; };
const LOOK = { skin: 1, hair: 1, hairColor: 1, boots: 0 };

test('«Simular 5» juega cinco, aunque por el medio se abra el mercado', () => {
  let whole = 0; let cut = 0;
  for (const seed of [3, 8]) {
    const g = new Game(memory() as never);
    g.start({ name: 'P', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'barrio-norte', aliases: false, look: LOOK } as never);
    const st = g.state!;
    for (let i = 0; i < 60 && st.season.year < st.date.year + 2; i++) {
      if (st.story) st.story.moments = [];
      if (st.pendingDecision) { g.decide(0); continue; }
      if (st.run) g.closeRun();
      if (st.phase === 'mercado' && st.mustSign) { if (!st.offers[0] || !g.accept(st.offers[0].id)) break; }
      if (st.phase !== 'semana') { g.next(); if (st.run) cut++; continue; }
      const last = st.season.cursor;
      g.skip(5);
      assert.notEqual((st.pendingDecision as { eventId: string } | null)?.eventId, '', 'suceso a medias');
      if ((st.phase as string) === 'informe') { assert.equal(st.run?.length, 5); whole++; } else assert.ok(st.toPlay || (st.phase as string) === 'fin-temporada' || (st.phase as string) === 'mercado', `${st.phase} ${last}`);
    }
  }
  assert.ok(whole > 8, `${whole} tandas enteras, ${cut} retomadas`);
});

test('de mánager también son cinco y nada vence mientras', () => {
  const g = new Game(memory() as never);
  g.startManager(managerSetup({ name: 'V M', nationId: 'es', style: 'tiki', start: 'reconocido', seed: 2, aliases: false, look: LOOK, league: 'laliga', clubId: '', jobless: false } as never));
  const st = g.state!; const m = dt(st);
  let whole = 0;
  for (let i = 0; i < 40 && m.clubId; i++) {
    m.board = 80;
    if (m.phase !== 'despacho') { g.dt.next(); continue; }
    const before = m.stints.at(-1)!.played;
    g.dt.skip(5);
    assert.equal(m.rush, undefined);
    if ((m.phase as string) === 'informe') { assert.equal(m.stints.at(-1)!.played - before, 5); whole++; }
  }
  assert.ok(whole > 6, String(whole));
});
