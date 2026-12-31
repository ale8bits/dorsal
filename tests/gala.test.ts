import assert from 'node:assert/strict';
import { test } from 'node:test';
import { galaScript } from '../src/app/gala.ts';
import { AWARDS } from '../src/data/gala.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { holdGala, type GalaInput } from '../src/engine/career/awards.ts';
import { settleMatchday } from '../src/engine/career/matchday.ts';
import { advance } from '../src/engine/career/matchday.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { dismissMoment } from '../src/engine/career/story.ts';
import { createCareer, emptyStats } from '../src/engine/career/world.ts';
import { chooseEvent, resolveDecision } from '../src/engine/career/drama.ts';
import { DRAMA_EVENTS } from '../src/data/events.ts';
import type { CareerState } from '../src/types/index.ts';

const play = (seed: number, clubId = 'betis'): CareerState => {
  const st = createCareer(CATALOG, { name: 'Leo Prueba', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st);
  for (let i = 0; i < 400 && st.phase !== 'fin-temporada'; i++) {
    if (st.phase === 'semana') settleMatchday(st, null);
    else if (st.phase === 'decision') { chooseEvent(st, DRAMA_EVENTS); resolveDecision(st, DRAMA_EVENTS.find((x) => x.id === st.pendingDecision!.eventId)!, 0); }
    else if (st.phase === 'mercado') break;
    else advance(st);
  }
  return st;
};
const input = (o: Partial<GalaInput> = {}): GalaInput => ({ stats: { ...emptyStats(), appearances: 30, minutes: 2500, goals: 10, assists: 4, averageRating: 7 }, score: 80, golden: false, boot: false, topScorer: 18, rivalGolden: false, ...o });

test('cada curso termina con una gala completa, estés nominado o no', () => {
  for (const [seed, club] of [[3, 'betis'], [5, 'barrio-norte']] as const) {
    const st = play(seed, club);
    const m = st.story!.moments.find((x) => x.type === 'gala');
    assert.ok(m?.gala, `${club}: sin gala (${st.phase})`);
    assert.equal(m.gala.awards.length, 7);
    assert.equal(m.gala.eleven.length, 11);
    for (const a of m.gala.awards) assert.equal(new Set(a.nominees.map((n) => n.name)).size, 3, a.id);
    assert.equal(m.gala.invited, club === 'betis' && m.gala.invited);
    assert.deepEqual(JSON.parse(JSON.stringify(m)), m, 'se puede guardar');
    while (st.story!.moments[0]!.type !== 'gala') dismissMoment(st);
    const beats = galaScript(st)!;
    assert.ok(beats.length >= 20);
    assert.ok(beats.some((b) => b.peak));
    assert.ok(beats.every((b) => b.text && b.who && !/[{}]|undefined/.test(b.who + b.text + (b.title ?? ''))));
    assert.equal(beats[0]!.shot, m.gala.invited ? 'alfombra' : 'casa');
  }
});

test('los premios coinciden con lo que decidió el curso y cambian de manos', () => {
  const st = play(4); // con la 3 el Betis baja y no opta a premios
  const winner = (id: string, o: Partial<GalaInput>) => holdGala(st, input(o)).awards.find((a) => a.id === id)!.nominees[0]!;
  assert.ok(winner('balon-de-oro', { golden: true }).me);
  assert.ok(!winner('balon-de-oro', { score: 99 }).me, 'sin el premio del curso no lo ganas');
  assert.ok(winner('bota-de-oro', { boot: true, stats: { ...input().stats, goals: 40 } }).me);
  assert.ok(!winner('bota-de-oro', { stats: { ...input().stats, goals: 40 } }).me);
  assert.ok(winner('muller', { score: 104 }).me);
  assert.ok(!holdGala(st, input({ score: 60 })).awards.some((a) => a.nominees[0]!.me));
  const names = new Set<string>();
  for (let y = 0; y < 10; y++) { st.season.year = 2030 + y; for (const a of holdGala(st, input({ score: 60 })).awards) if (a.id === 'balon-de-oro') names.add(a.nominees[0]!.name); }
  assert.ok(names.size >= 2, [...names].join());
  assert.equal(Object.keys(AWARDS).length, 7);
});
