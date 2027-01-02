import assert from 'node:assert/strict';
import { test } from 'node:test';
import { managerSetup, type DtDraft } from '../src/app/dt.ts';
import { cardFilm, warnFilm } from '../src/app/films.ts';
import { Game } from '../src/app/game.ts';
import { breakView } from '../src/app/half.ts';
import { speechesFor, speechView } from '../src/app/teamtalk.ts';
import { SPEECH } from '../src/config/teamtalk.ts';
import { AT_THE_BACK, MY_GOAL } from '../src/data/match-questions-loss.ts';
import { MATCH_ROWS } from '../src/data/match-questions.ts';
import { questionOf } from '../src/data/press.ts';
import { matchStory } from '../src/engine/career/matchstory.ts';
import { dt, myClub } from '../src/engine/manager/core.ts';
import { findPlayer, gateOf, interestOf, windowOf } from '../src/engine/manager/trade.ts';
import { sign } from '../src/engine/manager/papers.ts';
import { dice, benches } from '../src/engine/manager/core.ts';
import { awardFoul } from '../src/engine/match/rules.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { TALKS } from '../src/data/talks.ts';
import { startTalk } from '../src/engine/career/talk.ts';
import { advance } from '../src/engine/career/matchday.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { stepMatch } from '../src/engine/match/step.ts';
import { lowest, speechOdds, teamTalk } from '../src/engine/match/teamtalk.ts';
import type { MatchState, SheetEvent, SpeechId } from '../src/types/index.ts';

const memory = () => { const m = new Map<string, string>(); return { read: (k: string) => m.get(k) || null, write: (k: string, v: string) => { m.set(k, v); return true; } }; };
const draft = (seed = 11): DtDraft => ({ name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'reconocido', seed, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: 'laliga', clubId: '', jobless: false });
function begin(seed = 11): Game { const g = new Game(memory()); assert.ok(g.startManager(managerSetup(draft(seed)))); return g; }
const idle = { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null };
/** Un partido de entrenador, llevado hasta el descanso. */
function half(seed = 11): { g: Game; m: MatchState; side: 'local' | 'visitante' } {
  const g = begin(seed);
  assert.ok(g.play(true));
  const m = g.match!;
  while (m.phase !== 'descanso' && m.phase !== 'final') stepMatch(m, idle);
  assert.equal(m.phase, 'descanso');
  return { g, m, side: m.teams.local.clubId === dt(g.state!).clubId ? 'local' : 'visitante' };
}
const goals = (text: string): SheetEvent[] => text.split(' ').filter(Boolean).map((x) => ({ minute: Number(x.slice(1)), side: x[0] === 'L' ? 'local' as const : 'visitante' as const, type: 'gol' as const, who: 'Alguien' }));
const story = (text: string, pens: boolean | null = null) => { const s = goals(text); const n = (side: string) => s.filter((e) => e.side === side).length; return matchStory(s, [n('local'), n('visitante')], 'local', pens); };

test('prensa: cada forma de acabar un partido tiene diez preguntas con tres respuestas, y ninguna se repite', () => {
  const asks = new Set<string>();
  const check = (row: string, id: string) => { const p = row.split('|'); assert.equal(p.length, 4, `${id}: ${row}`); assert.equal(new Set(p).size, 4, row); assert.ok(!asks.has(p[0]!), p[0]); asks.add(p[0]!); assert.ok(!/\{(?!when|score|rival)/.test(row), row); };
  for (const [id, rows] of Object.entries(MATCH_ROWS)) { assert.equal(rows.length, 10, id); rows.forEach((r) => check(r, id)); }
  assert.equal(Object.keys(MATCH_ROWS).length, 23);
  assert.equal(MY_GOAL.length, 10);
  for (const r of [...MY_GOAL, ...Object.values(AT_THE_BACK).flat()]) check(r, 'propias');
  assert.notEqual(questionOf({ id: 'victoria', story: 'ultimo', n: 0 }).ask, questionOf({ id: 'victoria', story: 'ultimo', n: 9 }).ask);
});
test('prensa: el mismo resultado se cuenta distinto según cuándo cayeron los goles', () => {
  for (const [list, id] of [['L12', 'minima'], ['L90', 'ultimo'], ['V3 L40 L60', 'remontada'], ['L3 V40 L60', 'gana'], ['L5 L30', 'solida'], ['L5 L30 V70', 'susto'], ['L1 L2 L3 L4', 'goleada'], ['L1 V2 L3 V4 L5 L6', 'locura'],
    ['', 'ceros'], ['L5 V40', 'escapa'], ['V5 L40', 'rescata'], ['V5 L89', 'rescate'], ['L5 V93', 'robado'], ['L1 V2 L3 V4 L5 V6', 'empate-loco'],
    ['V12', 'minima-cae'], ['V88', 'cae-final'], ['L3 V40 V60', 'remontado'], ['V5 V30', 'seca'], ['V5 V30 L70', 'casi-cae'], ['V1 V2 V3 V4', 'paliza'], ['V1 L2 V3 V4', 'cae']] as const) assert.equal(story(list).id, id, list);
  assert.equal(story('L5 V40', true).id, 'penales-gana');
  assert.equal(story('L5 V40', false).id, 'penales-cae');
  assert.equal(story('L93').when, 'en el descuento');
  assert.equal(matchStory([], [2, 1], 'local').id, null);
  // No hay marcador sin sus preguntas.
  for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) for (let k = 0; k < 12; k++) {
    const list = [...Array(a).fill('L'), ...Array(b).fill('V')].map((s, i) => `${s}${1 + (i * 37 + k * 29 + a * 11) % 94}`).join(' ');
    assert.ok(MATCH_ROWS[story(list).id!], list);
  }
});
test('faltas: hasta que el árbitro decide no se cuenta nada, y a veces solo avisa', () => {
  const { m } = half();
  m.phase = 'en-juego';
  const [by, on] = [m.players.find((p) => p.side === 'local' && p.position !== 'POR')!, m.players.find((p) => p.side === 'visitante' && p.position !== 'POR')!];
  by.yellow = false;
  for (let i = 0; i < 2; i++) { m.phase = 'en-juego'; awardFoul(m, by, on, false, null); }
  const warned = m.events.filter((e) => e.warn && e.playerId === by.id);
  assert.equal(warned.length, 1, 'a la segunda avisa, y una sola vez');
  m.phase = 'en-juego';
  awardFoul(m, by, on, false, 'amarilla');
  const card = m.events.findLast((e) => e.type === 'amarilla')!;
  for (const f of [warnFilm(m, warned[0]!)!, cardFilm(m, card)!]) {
    assert.ok(f.reveal! > 1.3 && f.reveal! < f.seconds - 1);
    assert.ok(!/amarilla|roja|aviso|expuls|libra/i.test(f.before!), f.before);
    const props = (t: number) => f.at(t).players.some((p) => p.prop?.kind === 'amarilla' || p.prop?.kind === 'roja');
    assert.ok(!props(f.reveal! - 0.05), 'la tarjeta no asoma antes');
    assert.equal(props(f.reveal! + 0.1), f.tone === 'amarilla');
    for (let t = 0; t < f.seconds; t += 0.1) assert.ok(f.at(t).players.every((p) => Number.isFinite(p.pos.x)));
  }
});
test('charla del entrenador: cambia el segundo tiempo para bien o para mal, una sola vez', () => {
  const { g, m, side } = half();
  const st = g.state!;
  const options = speechesFor(st, m, side);
  assert.equal(new Set(options.map((o) => o.id)).size, 4);
  const view = speechView(st, m);
  assert.equal(view.options.length, 4);
  const before = JSON.stringify(m);
  const seen = new Set<boolean>();
  for (const id of Object.keys(SPEECH) as SpeechId[]) for (let k = 0; k < 24; k++) {
    const x = JSON.parse(before) as MatchState;
    x.rngStep = (x.rngStep + k * 7919) | 0;
    const weak = lowest(x, side).id;
    const good = teamTalk(x, side, id)!;
    seen.add(good);
    const sum = (s: MatchState, who?: string) => s.players.filter((p) => p.side === side && (!who || p.id === who)).reduce((n, p) => n + Object.values(p.skill).reduce((a, b) => a + b, 0) + p.energy / 10, 0);
    const was = JSON.parse(before) as MatchState;
    const d = sum(x, id === 'confianza' ? weak : undefined) - sum(was, id === 'confianza' ? weak : undefined);
    assert.ok(good ? d > 0 : d < 0, `${id} ${good} ${d}`);
    assert.equal(sum(x) === sum(was), false);
    assert.equal(teamTalk(x, side, id), null);
  }
  assert.equal(seen.size, 2);
  assert.ok(speechOdds(m, side, 'bronca', ['bronca', 'bronca']) < speechOdds(m, side, 'bronca'), 'repetirse cansa');
  view.say(0);
  const after = view.after(0);
  assert.ok(after.length === 3 && !/undefined|\{[a-z]/.test(JSON.stringify(after)), JSON.stringify(after));
  assert.ok(after[1]!.tags, 'se ve qué ha cambiado');
  assert.equal(dt(st).spoke!.length, 1);
  const v = breakView(st, m, false);
  assert.ok(v.boss && !v.talk && v.tags);
});
test('descanso: los cambios que pides entran antes de que empiece el segundo tiempo', () => {
  const { g, m, side } = half(23);
  const out = m.players.find((p) => p.side === side && p.position !== 'POR')!, sub = m.teams[side].bench.find((p) => p.position !== 'POR')!;
  assert.equal(g.dt.order(m, { sub: [out.id, sub.id] }), null);
  for (let i = 0; i < 1200 && m.phase !== 'en-juego'; i++) stepMatch(m, idle);
  assert.ok(m.players.some((p) => p.id === sub.id));
  assert.ok(!m.players.some((p) => p.id === out.id));
});
test('fichajes: con el mercado cerrado nadie llega ni se va hasta que abre', () => {
  const g = begin();
  const st = g.state!;
  const m = dt(st);
  const turn = () => { m.board = 90; if (m.phase === 'despacho') g.dt.simulate(); else g.dt.next(); };
  for (let i = 0; i < 60 && (windowOf(st).open || m.phase !== 'despacho'); i++) turn();
  assert.ok(!windowOf(st).open);
  assert.equal(gateOf(st), 'invierno');
  m.money.transfers = 9e8; m.money.room = 9e7;
  const lead = benches(st).filter((c) => c.id !== m.clubId).flatMap((c) => c.squad.map((q) => ({ q, club: c }))).find((x) => interestOf(st, x) > 0)!;
  const size = myClub(st)!.squad.length;
  sign(st, { playerId: lead.q.id, kind: 'cesion', fee: 0 } as never, findPlayer(st, lead.q.id)!, { wage: 1000, years: 1, bonus: 0 }, dice(st));
  assert.equal(myClub(st)!.squad.length, size);
  assert.ok(!myClub(st)!.squad.some((q) => q.id === lead.q.id), 'aún no');
  for (let i = 0; i < 60 && !windowOf(st).open; i++) turn();
  assert.equal(windowOf(st).which, 'invierno');
  assert.ok(myClub(st)!.squad.some((q) => q.id === lead.q.id), 'llega al abrir el mercado');
});
test('prensa de jugador: tras un partido te preguntan por cómo fue, con los datos puestos', () => {
  const st = createCareer(CATALOG, { name: 'Pat', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed: 4, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st); advance(st);
  const rival = st.clubs.find((c) => c.id !== st.player.clubId)!;
  const seen = new Set<string>();
  for (let i = 0; i < 5; i++) {
    st.lastReport = { competitionId: 'x', home: st.player.clubId, away: rival.id, score: [1, 0], penalties: null, minutes: 90, goals: 1, assists: 0, rating: 8, sheet: [{ minute: 92, side: 'local', type: 'gol', who: 'Pat', me: true }] } as never;
    const own = startTalk(st, 'prensa', TALKS).rounds.map((r) => r.talk).filter((t) => t.after);
    assert.equal(own.length, 2);
    for (const t of own) { assert.ok(t.after === 'ultimo' || t.after === 'mio', t.after); assert.ok(!/[{}]/.test(JSON.stringify([t.text, t.options.map((o) => o.label)]).replace(/[{}]?"/g, '')), t.text); seen.add(t.id); }
  }
  assert.equal(seen.size, 10, 'en cinco partidos no se repite ninguna');
});
