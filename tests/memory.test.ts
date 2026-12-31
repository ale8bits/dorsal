import assert from 'node:assert/strict';
import { test } from 'node:test';
import { memoryView } from '../src/app/memory.ts';
import { decisionView, EVENTS } from '../src/app/views.ts';
import { DRAMA_EVENTS } from '../src/data/events.ts';
import { ECHO_EVENTS, ECHO_OF } from '../src/data/echoes.ts';
import { befriend, memoryOf, plant, pledge, recruit, remember } from '../src/engine/career/memory.ts';
import { clubOf } from '../src/engine/career/world.ts';
import { newGame } from './game.ts';

test('cada eco apunta a un evento real y a una opción que existe', () => {
  const ids = new Set(EVENTS.map((e) => e.id));
  assert.equal(ids.size, EVENTS.length);
  for (const [id, list] of Object.entries(ECHO_OF)) {
    assert.equal(DRAMA_EVENTS.find((e) => e.id === id)?.options.length, list.length, id);
    for (const e of list) if (e) assert.ok(ids.has(e), e);
  }
});
test('una promesa se cuenta partido a partido y vuelve cumplida o rota', () => {
  for (const goals of [0, 1]) {
    const st = newGame().state!;
    assert.ok(pledge(st, 'prensa', 'Radio Grada'));
    assert.ok(!pledge(st, 'dt', 'Otro'), 'solo una a la vez');
    let n = 0;
    while (!st.pendingDecision && n++ < 9) { st.lastReport = { home: st.player.clubId, away: 'x', score: [1, 0], goals, assists: 0 } as never; remember(st); }
    assert.equal(st.pendingDecision?.eventId, goals ? 'promesa-cumplida-prensa' : 'promesa-rota-prensa');
    assert.equal(n, goals ? 2 : 5);
    assert.match(decisionView(st)!.text, /2 goles en 5 partidos/);
  }
});
test('lesionado, lo prometido espera: ni cuenta ni se da por roto', () => {
  const st = newGame().state!;
  pledge(st, 'prensa', 'Radio Grada');
  const report = (minutes: number, goals: number) => { st.lastReport = { home: st.player.clubId, away: 'x', score: [1, 0], minutes, goals, assists: 0 } as never; };
  st.player.injury = { type: 'muscular', matchdaysLeft: 8 } as never;
  report(30, 0); remember(st, false);
  assert.equal(st.pendingDecision?.eventId, 'promesa-lesion-prensa');
  assert.ok(decisionView(st)!.text.includes('Radio Grada'));
  for (let i = 0; i < 8; i++) { st.pendingDecision = null; report(0, 0); if (i === 7) st.player.injury = null; remember(st, true); assert.ok(!(st.pendingDecision as { eventId: string } | null)?.eventId.startsWith('promesa')); }
  assert.equal(memoryOf(st).pledge?.left, 5);
  assert.equal(memoryOf(st).broken, 0);
  st.pendingDecision = null;
  for (let i = 0; i < 2; i++) { report(90, 1); remember(st, false); }
  assert.equal((st.pendingDecision as { eventId: string } | null)?.eventId, 'promesa-cumplida-prensa');
});
test('lo que siembras vuelve, y solo una vez', () => {
  const st = newGame().state!;
  plant(st, 'madre-grada', 'Ana');
  let n = 0;
  while (!st.pendingDecision && n++ < 40) { st.lastReport = null; remember(st); }
  assert.ok(n >= 6 && n <= 23, String(n));
  assert.equal(memoryOf(st).queue.length, 0);
});
test('tu amigo te sigue: ficha sin duplicar ni vaciar plantillas', () => {
  const st = newGame().state!;
  const old = clubOf(st, st.player.clubId);
  const mate = old.squad.find((q) => q.id !== 'nemesis' && q.position !== 'POR')!;
  befriend(st, mate.name);
  assert.equal(memoryView(st).friend?.name, mate.name);
  st.player.clubId = 'betis';
  const sizes = [old.squad.length, clubOf(st, 'betis').squad.length];
  assert.ok(recruit(st));
  assert.deepEqual([old.squad.length, clubOf(st, 'betis').squad.length], sizes);
  assert.equal(st.clubs.filter((c) => c.squad.some((q) => q.id === mate.id)).length, 1);
  assert.ok(!recruit(st), 'ya está aquí');
});
test('una carrera entera: los textos salen completos y pasan cosas del pasado', () => {
  const seen = new Set<string>();
  for (const seed of [3, 8]) {
    const g = newGame(seed);
    const st = g.state!;
    for (let i = 0; i < 1500 && st.phase !== 'retirado' && st.season.year < 2040; i++) {
      st.story!.moments = [];
      if (st.pendingDecision) {
        const d = decisionView(st)!;
        assert.doesNotMatch(d.title + d.text, /[{}]|undefined/);
        seen.add(st.pendingDecision.eventId); g.decide(0);
      } else if (st.phase === 'semana') {
        if (i % 6 === 0 && g.beginTalk(i % 12 ? 'prensa' : 'vestuario')) while (g.talk) { const o = g.talk.rounds[g.talk.step]!.talk.options; g.answer(Math.max(0, o.findIndex((x) => x.tone === (i % 12 ? 'ambicioso' : 'humilde')))); g.nextTalk(); }
        g.simulate();
      } else if (st.phase === 'mercado' && st.offers.some((o) => !o.vetoed)) g.accept(st.offers.find((o) => !o.vetoed)!.id);
      else g.next();
    }
  }
  const echoes = ECHO_EVENTS.map((e) => e.id).filter((id) => seen.has(id));
  if (process.env.VER) console.log(echoes);
  assert.ok(echoes.length >= 8, echoes.join());
});
