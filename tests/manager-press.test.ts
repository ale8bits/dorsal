import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deskView, managerSetup, type DtDraft } from '../src/app/dt.ts';
import { inboxView } from '../src/app/dt-press.ts';
import { Game } from '../src/app/game.ts';
import { EVENTS, PRESS } from '../src/config/press.ts';
import { EVENT_TEXT, POSTS, QUESTIONS } from '../src/data/press.ts';
import { dice, dt, myClub } from '../src/engine/manager/core.ts';
import { maybeEvent, waiting } from '../src/engine/manager/events.ts';
import { shapeOf } from '../src/engine/manager/lineup.ts';
import type { EventId, QuestionId, Tone } from '../src/types/index.ts';

const memory = () => { const m = new Map<string, string>(); return { read: (k: string) => m.get(k) || null, write: (k: string, v: string) => { m.set(k, v); return true; } }; };
const draft = (o: Partial<DtDraft> = {}): DtDraft => ({ name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'reconocido', seed: 11, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: 'laliga', clubId: '', jobless: false, ...o });
function begin(o: Partial<DtDraft> = {}): Game { const g = new Game(memory()); assert.ok(g.startManager(managerSetup(draft(o)))); return g; }
const at = (g: Game) => dt(g.state!);
const clean = (x: unknown) => assert.ok(!/undefined|NaN|\{[a-z]/.test(JSON.stringify(x).replace(/\{"/g, '')), JSON.stringify(x).match(/.{40}(undefined|NaN|\{[a-z]).{40}/)?.[0]);
const ids = Object.keys(EVENTS) as EventId[];

test('cada imprevisto tiene un texto por respuesta y cada respuesta hace algo', () => {
  assert.ok(ids.length >= 24);
  for (const id of ids) { assert.equal(EVENT_TEXT[id].options.length, EVENTS[id].options.length, id); assert.ok(EVENTS[id].quiet < EVENTS[id].options.length); }
  for (const q of Object.keys(QUESTIONS) as QuestionId[]) assert.equal(new Set(Object.values(QUESTIONS[q].say)).size, 3);
  for (const list of Object.values(POSTS)) assert.ok(list.length >= 3);
});
test('todas las respuestas de todos los imprevistos se pueden dar y dejan todo dentro de sus límites', () => {
  const g = begin();
  const st = g.state!;
  const m = at(g);
  m.money.transfers = 9e7;
  let done = 0;
  for (const id of ids) for (let n = 0; n < EVENTS[id].options.length; n++) {
    m.press.inbox = [];
    // El del médico necesita a alguien cansado.
    for (const s of Object.values(m.shape)) { s.energy = 60; delete s.out; }
    if (!maybeEvent(st, undefined, dice(st), id)) continue;
    const mail = waiting(st)[0]!;
    clean(inboxView(st));
    assert.ok(g.dt.mail(mail.key, n), `${id} ${n}`);
    assert.ok(!g.dt.mail(mail.key, n), 'solo una vez');
    clean(inboxView(st));
    done++;
    for (const v of [m.board, m.fans, m.fame]) assert.ok(v >= 0 && v <= 100);
    for (const s of Object.values(m.shape)) assert.ok(s.morale >= 0 && s.morale <= 100 && s.energy >= 0 && s.energy <= 100);
    assert.ok(m.money.transfers >= 0 && m.money.room >= 0 && Number.isFinite(m.money.balance));
  }
  assert.ok(done >= 50, `respuestas probadas: ${done}`);
});
test('un permiso quita al jugador del once, y lo que no contestas se decide solo', () => {
  const g = begin();
  const st = g.state!;
  const m = at(g);
  m.press.inbox = [];
  assert.ok(maybeEvent(st, undefined, dice(st), 'familia'));
  const mail = waiting(st)[0]!;
  assert.ok(g.dt.mail(mail.key, 0));
  assert.equal(shapeOf(m, mail.who[0]!).out?.what, 'permiso');
  m.press.inbox = [];
  assert.ok(maybeEvent(st, undefined, dice(st), 'puertas'));
  for (let i = 0; i < PRESS.wait; i++) { g.dt.simulate(); g.dt.next(); }
  assert.equal(m.press.inbox.find((x) => x.id === 'puertas')!.choice, EVENTS.puertas.quiet);
});
test('la rueda de prensa: contestar cambia algo y lo dicho antes se mide después', () => {
  const g = begin({ seed: 7 });
  const st = g.state!;
  const m = at(g);
  const kinds = new Set<string>();
  let vows = 0;
  const tones: Tone[] = ['calma', 'ambicion', 'pulla'];
  for (let i = 0; i < 160 && m.phase !== 'cierre'; i++) {
    m.board = Math.max(60, m.board);
    if (m.press.press) {
      kinds.add(m.press.press.id);
      clean(inboxView(st).press);
      const before = JSON.stringify([m.board, m.fans, Object.values(m.shape).map((s) => s.morale)]);
      const when = m.press.press.when;
      assert.ok(g.dt.press(tones[i % 3]!));
      assert.notEqual(JSON.stringify([m.board, m.fans, Object.values(m.shape).map((s) => s.morale)]), before);
      if (when === 'previa') { assert.ok(m.press.vow); vows++; }
      assert.ok(!g.dt.press('calma'));
    }
    if (m.phase === 'despacho') { g.dt.simulate(); assert.equal(m.press.vow, null); } else g.dt.next();
  }
  assert.ok(vows > 4 && kinds.size >= 6, `${vows} previas, ${[...kinds]}`);
});
test('un curso llena el buzón, las redes y las noticias sin repetirse ni crecer sin fin', () => {
  const g = begin({ seed: 2 });
  const st = g.state!;
  const m = at(g);
  assert.ok(m.press.inbox.some((x) => x.id === 'bienvenida'));
  let events = 0; const seen = new Set<string>(); const world = new Set<string>();
  for (let i = 0; i < 400 && st.season.year < 2028; i++) {
    m.board = Math.max(60, m.board); m.ultimatum = null; // aquí no se mira el despido: conserva el puesto
    for (const x of waiting(st)) { if (!seen.has(x.key)) { seen.add(x.key); events++; } if (i % 2) g.dt.mail(x.key, 0); }
    assert.ok(waiting(st).length <= 1);
    for (const x of m.press.world) world.add(x.id);
    clean(inboxView(st)); clean(deskView(st));
    if (m.phase === 'despacho') g.dt.simulate(); else g.dt.next();
  }
  assert.ok(events >= 6 && events <= 40, `${events} imprevistos en dos cursos`);
  assert.ok(m.press.inbox.length <= PRESS.inbox && m.press.feed.length === PRESS.feed && m.press.world.length <= PRESS.world);
  for (const id of ['goleada', 'sorpresa', 'lider', 'fichaje', 'campeon']) assert.ok(world.has(id), id);
  assert.ok(myClub(st));
});
