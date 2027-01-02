import { openSeason } from '../src/engine/career/continental.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dailyDt, dailyMe, groupScene, groupView, turnOf } from '../src/app/daily.ts';
import { Director } from '../src/app/director.ts';
import { managerSetup } from '../src/app/dt.ts';
import { Game } from '../src/app/game.ts';
import { myDraw } from '../src/app/scenes.ts';
import { GROUP } from '../src/config/group.ts';
import { DAILY } from '../src/data/daily.ts';
import { DAILY_DT } from '../src/data/daily-dt.ts';
import { dt } from '../src/engine/manager/core.ts';
import type { GroupPlanId, SceneBeat } from '../src/types/index.ts';

const port = { read: () => null, write: () => true };
const look = { skin: 1, hair: 1, hairColor: 1, boots: 0 };
const boss = (clubId = 'rmadrid'): Game => { const g = new Game(port); assert.ok(g.startManager(managerSetup({ name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'elite', seed: 11, aliases: false, look, league: 'laliga', clubId, jobless: false } as Parameters<typeof managerSetup>[0]))); return g; };
const player = (position: 'POR' | 'DFC' | 'DC'): Game => { const g = new Game(port); g.start({ name: 'Leo Prueba', nationId: 'es', archetype: position, position, jersey: 9, seed: 5, clubId: 'rmadrid', aliases: false, look } as Parameters<Game['start']>[0]); return g; };
const whole = (beats: SceneBeat[]) => { assert.ok(beats.length); for (const b of beats) { assert.ok(b.text && !/undefined|NaN|\{|\}/.test(`${b.text}${b.title ?? ''}${b.who}`), b.text); assert.ok(b.cast.length, `nadie en escena: ${b.text}`); } };

test('el día a día está completo: cada respuesta tiene final y efectos', () => {
  for (const d of [...DAILY, ...DAILY_DT]) {
    const ask = d.cues.at(-1)!.ask;
    assert.ok(ask && ask.length >= 2, d.id);
    assert.deepEqual([ask.length, ask.length], [d.ends.length, d.fx.length], d.id);
    assert.deepEqual(ask.map((a) => a.id), ask.map((_, i) => String(i)), d.id);
  }
  assert.equal(new Set([...DAILY, ...DAILY_DT].map((d) => d.id)).size, DAILY.length + DAILY_DT.length);
  for (const role of ['POR', 'DEF', 'ATA']) assert.ok(DAILY.filter((d) => d.role === role).length >= 3, role);
  // Pasan todas antes de repetirse.
  assert.equal(new Set(DAILY_DT.map((_, i) => turnOf(DAILY_DT, 7, i)!.id)).size, DAILY_DT.length);
});
test('mánager: las estampas salen enteras y contestar mueve algo una sola vez', () => {
  const g = boss();
  const m = dt(g.state!);
  const seen = new Set<string>();
  for (let i = 0; i < 60; i++) {
    m.clock = i * 3 + 1; m.phase = 'despacho'; m.form = i % 3 === 0 ? [1, 1, 1] : i % 3 === 1 ? [-1, -1, -1] : [];
    const s = dailyDt(g)!;
    whole(s.beats); seen.add(s.beats[0]!.title!);
    const out = s.reply!('1') as SceneBeat[];
    whole(out);
    assert.deepEqual(s.reply!('1'), []);
  }
  assert.ok(seen.size >= DAILY_DT.length - 1, `${seen.size}`);
  m.clock = 5; assert.equal(dailyDt(g), null);
});
test('jugador: portero, defensa y delantero viven cosas distintas', () => {
  const lived = (['POR', 'DFC', 'DC'] as const).map((p) => {
    const g = player(p); const st = g.state!; const seen = new Set<string>();
    st.phase = 'semana';
    for (let i = 0; i < 40; i++) { st.season.cursor = i * 3 + 2; const s = dailyMe(g)!; whole(s.beats); whole(s.reply!('0') as SceneBeat[]); seen.add(s.beats[0]!.title!); }
    return seen;
  });
  assert.ok(lived[0]!.has('Los guantes viejos') && !lived[1]!.has('Los guantes viejos') && !lived[2]!.has('Los guantes viejos'));
  assert.ok(lived[1]!.has('Un encargo') && lived[2]!.has('¿Quién la tira?'));
});
test('planes con el grupo: uno por fecha, repetir rinde menos y los caros se pagan', () => {
  const g = boss();
  const m = dt(g.state!);
  m.money.transfers = 1e9;
  for (const id of Object.keys(GROUP.plans) as GroupPlanId[]) {
    m.clock += 20;
    whole(groupScene(g, id)!.beats);
    assert.equal(groupScene(g, id), null); assert.match(g.message, /esta fecha/);
    assert.ok(groupView(g.state!).done);
  }
  assert.ok(m.money.transfers < 1e9, 'la montaña cuesta');
  m.clock += 20; m.board = 50; groupScene(g, 'cantera'); const full = m.board - 50;
  m.clock++; m.board = 50; groupScene(g, 'cantera'); assert.equal(m.board - 50, full / 2);
  m.clock++; m.money.transfers = 0; assert.equal(groupScene(g, 'montana'), null); assert.match(g.message, /dinero/);
});
test('el sorteo enseña a tus rivales de verdad, en las dos carreras', () => {
  const g = player('DC');
  const st = g.state!;
  const s = myDraw(g)!;
  whole(s.beats);
  const board = s.beats.find((b) => b.draw)!.draw!;
  const mine = st.season.fixtures.filter((f) => f.group && f.competitionId === 'europa' && [f.home, f.away].includes('rmadrid'));
  assert.equal(board.groups.flatMap((x) => x.teams).length, mine.length); assert.equal(mine.length, 6);
  whole(s.reply!('ambicion') as SceneBeat[]);
  // Y en el Modo Mánager: tras la llegada al club, la gala.
  const h = new Game(port); const d = new Director(h);
  d.run('dt-start', '', () => { h.startManager(managerSetup({ name: 'Vera', nationId: 'es', style: 'tiki', start: 'elite', seed: 3, aliases: false, look, league: 'laliga', clubId: 'rmadrid', jobless: false } as Parameters<typeof managerSetup>[0])); });
  d.finish();
  assert.match(d.now!.beats[0]!.title!, /Sorteo de la/);
});
test('un curso entero simulado: salen eliminatorias con su sorteo y nada se rompe', () => {
  // Según el sorteo puedes caer pronto: basta con que en alguno de tres cursos haya eliminatoria.
  const titles = new Set<string>();
  const tie = () => [...titles].some((t) => /final|Eliminatoria/i.test(t));
  for (let go = 0; go < 3 && !tie(); go++) {
  const g = boss(); const d = new Director(g);
  g.state!.seed += go;
  if (go) openSeason(g.state!);
  for (let i = 0; i < 260 && dt(g.state!).phase !== 'cierre' && dt(g.state!).phase !== 'despido'; i++) {
    dt(g.state!).board = 100;
    const cmd = dt(g.state!).phase === 'informe' ? 'dt-next' : 'dt-sim';
    d.run(cmd, '', () => { if (cmd === 'dt-next') g.dt.next(); else g.dt.simulate(); });
    while (d.now) { whole(d.now.beats); for (const b of d.now.beats) if (b.title) titles.add(b.title); d.finish(); }
  }
  }
  assert.ok(tie(), [...titles].join(' · '));
});
