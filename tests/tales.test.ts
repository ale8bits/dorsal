import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Director } from '../src/app/director.ts';
import { managerSetup } from '../src/app/dt.ts';
import { Game } from '../src/app/game.ts';
import { moments, taleDt, taleMe } from '../src/app/tales.ts';
import { TALES } from '../src/data/tales.ts';
import { COACH } from '../src/data/episodes-dt.ts';
import { LIFE } from '../src/data/episodes-life.ts';
import { PITCH } from '../src/data/episodes-pitch.ts';
import { TALES_DT } from '../src/data/tales-dt.ts';
import { dt, myClub } from '../src/engine/manager/core.ts';
import type { SceneBeat } from '../src/types/index.ts';

const port = { read: () => null, write: () => true };
const look = { skin: 1, hair: 1, hairColor: 1, boots: 0 };
const player = (position: 'POR' | 'DFC' | 'DC'): Game => { const g = new Game(port); g.start({ name: 'Leo Prueba', nationId: 'es', archetype: position, position, jersey: 9, seed: 5, clubId: 'rmadrid', aliases: false, look } as Parameters<Game['start']>[0]); g.state!.story!.moments = []; return g; };
const boss = (): Game => { const g = new Game(port); assert.ok(g.startManager(managerSetup({ name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'elite', seed: 11, aliases: false, look, league: 'laliga', clubId: 'rmadrid', jobless: false } as Parameters<typeof managerSetup>[0]))); return g; };
const whole = (beats: SceneBeat[]) => { assert.ok(beats.length); for (const b of beats) { assert.ok(b.text && !/undefined|NaN|\{|\}/.test(`${b.text}${b.title ?? ''}${b.who}${(b.replies ?? []).map((r) => r.label + (r.hint ?? '')).join()}`), b.text); assert.ok(b.cast.length, `nadie en escena: ${b.text}`); assert.equal(new Set(b.cast.map((r) => r.actor.id)).size, b.cast.length); } };

test('dieciocho historias, con dos caminos y dos finales o más en cada uno', () => {
  assert.equal(TALES.length + TALES_DT.length, 18);
  for (const t of [...TALES, ...TALES_DT]) { assert.ok(t.turns.length >= 2, t.id); for (const x of t.turns) assert.ok(x.picks.length >= 2 && x.picks.every((p) => p.end && Object.keys(p.fx).length), t.id); }
  for (const role of ['POR', 'DEF', 'ATA']) assert.ok(TALES.some((t) => t.role === role), role);
});
test('jugador: cada camino de cada historia se ve entero y se cobra una sola vez', () => {
  for (const t of TALES) t.turns.forEach((turn, i) => turn.picks.forEach((pick, k) => {
    const g = player(t.role === 'POR' ? 'POR' : t.role === 'DEF' ? 'DFC' : 'DC'); const st = g.state!;
    st.phase = 'semana'; st.player.energy = 30; st.season.cursor = 3;
    st.lastReport = { minutes: 90, rating: 6.5 } as NonNullable<typeof st.lastReport>;
    if (t.when === 'bien') st.lastReport.rating = 8; if (t.when === 'mal') st.lastReport.rating = 5; if (t.when === 'banca') st.lastReport.minutes = 0;
    if (t.when === 'seco') st.player.season.appearances = 10;
    if (t.when === 'invierno') st.date.week = 51;
    if (t.when === 'final') st.season.cursor = st.season.slots.length - 1;
    if (t.when === 'derbi') { const slot = st.season.slots[3]!; st.season.fixtures = [{ ...st.season.fixtures[0]!, competitionId: 'laliga', round: slot.round, home: 'rmadrid', away: 'atletico', score: null }]; }
    if (t.when) assert.ok(moments(st).includes(t.when), t.id);
    st.asked = TALES.filter((x) => x !== t).map((x) => `t-${x.id}`);
    const was = { ...st.player.attributes };
    const s = taleMe(g)!; assert.ok(s, t.id); whole(s.beats);
    whole(s.reply!(String(i)) as SceneBeat[]);
    const end = s.reply!(String(k)) as SceneBeat[]; whole(end);
    assert.ok(end.at(-1)!.tags!.length, t.id);
    const grew = Object.entries(st.player.attributes).filter(([a, v]) => v > was[a as keyof typeof was]).length;
    assert.equal(grew > 0, Boolean(pick.fx.learn), t.id);
    if (t.role === 'POR') assert.equal(st.player.attributes.finishing, was.finishing);
    assert.deepEqual(s.reply!('0'), []);
    assert.equal(taleMe(g), null, 'hay que esperar');
  }));
});
test('mánager: cada camino se ve entero y quien aprende sube de nivel sin pasar de su techo', () => {
  const first = boss();
  for (const t of TALES_DT) t.turns.forEach((turn, i) => turn.picks.forEach((pick, k) => {
    const g = new Game(port); g.state = structuredClone(first.state); const st = g.state!; const m = dt(st);
    m.phase = 'despacho'; m.form = t.when === 'bien' ? [1, 1, 1] : t.when === 'mal' ? [-1, -1, -1] : [];
    st.season.cursor = t.when === 'final' ? st.season.slots.length - 1 : t.when === 'inicio' ? 1 : 12; if (t.when === 'invierno') st.date.week = 51;
    st.asked = TALES_DT.filter((x) => x !== t).map((x) => `t-${x.id}`);
    const sum = () => myClub(st)!.squad.reduce((n, q) => n + q.ovr, 0);
    const was = sum(); const s = taleDt(g)!; assert.ok(s, t.id); whole(s.beats);
    whole(s.reply!(String(i)) as SceneBeat[]); const end = s.reply!(String(k)) as SceneBeat[]; whole(end);
    assert.ok(end.at(-1)!.tags!.length, t.id);
    assert.equal(sum() - was, pick.fx.grow ?? 0, t.id);
    assert.ok(myClub(st)!.squad.every((q) => q.ovr <= Math.max(q.potential, q.ovr)));
  }));
});
test('«Simular 5» ya no se salta el curso: entre tanda y tanda pasa algo, sin repetirse', () => {
  const titles = [...TALES, ...TALES_DT, ...LIFE, ...PITCH, ...COACH].map((t) => t.cues[0]!.title!);
  for (const g of [player('DC'), boss()]) {
    const st = g.state!; const d = new Director(g); const seen: string[] = []; const year = st.season.year;
    for (let i = 0; i < 40 && st.season.year === year; i++) {
      const m = st.manager;
      if (m) { m.board = 90; m.ultimatum = null; if (m.phase === 'cierre') break; }
      if (!m) g.closeRun(); // ya viste los resultados
      const week = m ? m.phase === 'despacho' : st.phase === 'semana';
      if (!m) { st.story!.moments = []; if (st.pendingDecision) g.decide(0); if (st.phase === 'fin-temporada') break; }
      d.run(m ? (week ? 'dt-skip' : 'dt-next') : (week ? 'skip' : 'next'), '', () => { if (m) { if (week) g.dt.skip(5); else g.dt.next(); } else if (week) g.skip(5); else if (st.phase === 'mercado' && st.mustSign) g.accept(st.offers[0]!.id); else g.next(); });
      while (d.now) { const t = d.now.beats[0]!.title; if (t && titles.includes(t)) { seen.push(t); d.now.reply!('0'); d.now.reply!('1'); } d.finish(); }
    }
    assert.ok(seen.length >= 4, `${st.manager ? 'mánager' : 'jugador'}: ${seen.join(' · ')}`);
    assert.equal(new Set(seen).size, seen.length);
    console.log(seen.join(' · '));
  }
});
