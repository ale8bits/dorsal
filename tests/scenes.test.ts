import assert from 'node:assert/strict';
import { HAIR_NAMES, HAIRS, SKINS } from '../src/config/looks.ts';
import { test } from 'node:test';
import { Director } from '../src/app/director.ts';
import { Game } from '../src/app/game.ts';
import { clubVoices, fill } from '../src/app/stage.ts';
import * as DT from '../src/data/scenes-dt.ts';
import * as ME from '../src/data/scenes.ts';
import { DRAMA_EVENTS } from '../src/data/events.ts';
import { EVENT_TEXT } from '../src/data/press.ts';
import type { CareerState, OriginId, SceneBeat } from '../src/types/index.ts';

const memory = () => { const box = new Map<string, string>(); return { read: (k: string) => box.get(k) ?? null, write: (k: string, v: string) => { box.set(k, v); return true; }, remove: (k: string) => { box.delete(k); } }; };
const look = { skin: 1, hair: 1, hairColor: 1, boots: 0 };
const newGame = () => new Game(memory() as unknown as ConstructorParameters<typeof Game>[0]);

/** Un plano bien hecho: texto entero, con gente que existe y quien habla en escena. */
function sound(b: SceneBeat, where: string): void {
  assert.ok(b.text.trim().length > 1, `${where}: plano sin texto`);
  for (const t of [b.text, b.who, b.title ?? '', b.note ?? '', ...(b.replies ?? []).flatMap((r) => [r.label, r.hint ?? ''])]) assert.ok(!/[{}]|undefined|NaN|\[object/.test(t), `${where}: «${t}»`);
  if (b.speaker) assert.ok(b.cast.some((r) => r.actor.id === b.speaker), `${where}: habla ${b.speaker} y no está`);
  if (b.replies) assert.equal(new Set(b.replies.map((r) => r.id)).size, b.replies.length);
}
/** Ve todo lo que haya en cola, contestando con la opción que toque. */
function watch(d: Director, pick: number, where: string, seen: Set<string>): string | null {
  for (let guard = 0; d.now; guard++) {
    assert.ok(guard < 60, `${where}: escenas sin fin`);
    const scene = d.now;
    const beats = [...scene.beats];
    let run: string | null = null;
    for (let i = 0; i < beats.length && !run; i++) {
      const b = beats[i]!;
      sound(b, where);
      seen.add(b.set);
      if (b.title) seen.add(`t:${b.title}`);
      if (!b.replies?.length) continue;
      const out = scene.reply!(b.replies[pick % b.replies.length]!.id);
      if (Array.isArray(out)) beats.splice(i + 1, 0, ...out); else run = out.run;
    }
    if (run) { d.drop(); return run; }
    d.finish();
  }
  return null;
}

test('cada imprevisto y cada decisión tienen su sitio', () => {
  for (const id of Object.keys(EVENT_TEXT)) assert.ok(DT.EVENT_STAGE[id as keyof typeof DT.EVENT_STAGE], id);
  for (const e of DRAMA_EVENTS) assert.ok(ME.EVENT_SETS[e.id], e.id);
  assert.equal(fill('{a} y {b}', { a: '1' }), '1 y ');
});

test('un mánager vive su llegada, su primera prensa y dos cursos enteros', () => {
  const game = newGame();
  const d = new Director(game);
  const seen = new Set<string>();
  const order = (cmd: string, arg: string, act: () => void, pick = 0) => { d.run(cmd, arg, act); watch(d, pick, `${cmd} ${arg}`, seen); };
  d.run('dt-start', '', () => { game.startManager({ name: 'Ada Prueba', nationId: 'es', style: 'gegen', start: 'novato', seed: 11, aliases: false, look, clubId: 'zaragoza' }); });
  assert.ok(d.now && d.now.beats.length > 10, 'la llegada es una escena larga');
  assert.deepEqual([...new Set(d.now.beats.map((b) => b.set))], ['fuera', 'pasillo', 'despacho', 'prensa']);
  const fans = game.state!.manager!.fans;
  watch(d, 1, 'llegada', seen);
  assert.ok(game.state!.manager!.fans > fans, 'lo que dices cuenta');
  for (const s of ['vestuario', 'campo']) assert.ok(seen.has(s), s);
  const m = () => game.state!.manager!;
  for (let i = 0; i < 420 && game.state!.season.year < 2028; i++) {
    if (m().phase !== 'despacho' || !m().clubId) {
      if (!m().clubId && m().phase === 'despacho' && m().offers[0]) { const id = m().offers[0]!.clubId; order('dt-accept', id, () => { game.dt.accept(id); }, i); } else order('dt-next', '', () => { game.dt.next(); });
      continue;
    }
    for (const x of m().press.inbox.filter((q) => q.left !== undefined && q.choice === undefined)) { order('ml-scene', x.key, () => {}, i); assert.ok(m().press.inbox.find((q) => q.key === x.key)!.choice !== undefined, `${x.id} queda resuelto`); }
    if (m().press.press) { order('pr-room', '', () => {}, i); assert.equal(m().press.press, null); }
    const squad = game.state!.clubs.find((c) => c.id === m().clubId)!.squad;
    const q = squad[i % squad.length]!;
    if (i % 3 === 0) { const tone = (['animar', 'exigir', 'prometer'] as const)[i % 9 / 3]!; order('dt-chat', `${tone}:${q.id}`, () => { game.dt.chat(q.id, tone); }); }
    if (i % 11 === 0) order('dt-renew', q.id, () => { game.dt.renew(q.id); });
    if (i === 14) order('dt-release', q.id, () => { game.dt.release(q.id); });
    if (i === 5 && m().hire[0]) { const h = m().hire[0]!.id; order('dt-hire', h, () => { game.dt.hire(h); }); }
    if (m().academy.kids[0] && i % 17 === 0) { const k = m().academy.kids[0]!.id; order('tr-raise', k, () => { game.dt.deal.raise(k); }); }
    if (i % 4 === 3) order('dt-skip', '', () => { game.dt.skip(5); }); else order('dt-sim', '', () => { game.dt.simulate(); });
  }
  assert.ok(game.state!.season.year >= 2028, 'llega al tercer curso');
  assert.ok(seen.has('bus') && seen.has('estadio') && seen.has('clinica') || seen.size > 14, [...seen].join());
  assert.ok([...seen].some((t) => t.startsWith('t:Pretemporada')) && seen.has('t:Fin de temporada'), [...seen].join());
});

test('sin equipo, con una dimisión y al cambiar de club también hay escena', () => {
  const game = newGame();
  const d = new Director(game);
  const seen = new Set<string>();
  d.run('dt-start', '', () => { game.startManager({ name: 'Ada', nationId: 'es', style: 'contra', start: 'exjugador', seed: 4, aliases: false, look, clubId: null }); });
  assert.equal(d.now?.beats[0]!.set, 'casa');
  watch(d, 0, 'sin equipo', seen);
  const id = game.state!.manager!.offers[0]!.clubId;
  d.run('dt-accept', id, () => { game.dt.accept(id); });
  assert.equal(d.now?.beats[0]!.set, 'fuera');
  watch(d, 2, 'aceptar', seen);
  d.run('dt-resign', '', () => { game.dt.resign(); });
  assert.equal(d.now?.beats.at(-1)!.set, 'calle');
  watch(d, 0, 'dimitir', seen);
});

const start = (game: Game, o: { origin?: OriginId; position?: 'DC' | 'POR' | 'DFC'; clubId?: string }) => game.startNew({
  name: 'Leo Prueba', nationId: 'es', archetype: o.position === 'POR' ? 'POR' : 'DC', position: o.position ?? 'DC', jersey: 9, seed: 6, clubId: o.clubId ?? 'barrio-norte', aliases: false, look,
  ...(o.origin ? { start: { id: o.origin, when: 'agosto', ...(o.origin === 'propia' ? { age: 20, ovr: 74 } : {}) } } : {}),
} as unknown as Parameters<Game['startNew']>[0]);

test('la carrera empieza viviéndola, y cada puesto oye lo suyo', () => {
  const said = new Set<string>();
  for (const position of ['DC', 'POR', 'DFC'] as const) {
    const game = newGame();
    const d = new Director(game);
    d.run('start', '', () => { start(game, { position }); });
    d.wake();
    const beats = d.now!.beats;
    said.add(beats.find((b) => b.who === 'Tu madre')!.text);
    assert.equal(watch(d, 0, position, new Set()), 'moment');
    game.dismissMoment();
  }
  assert.equal(said.size, 3);
  for (const origin of ['familia', 'humilde', 'regreso', 'cero', 'propia'] as const) {
    const game = newGame();
    const d = new Director(game);
    d.run('start', '', () => { start(game, { origin, clubId: 'betis' }); });
    d.wake();
    assert.equal(d.now?.beats[0]!.set, 'fuera', origin);
    assert.equal(watch(d, 1, origin, new Set()), 'tutorial');
  }
});

test('dos cursos de jugador con todas las escenas, sin quedarse atascado', () => {
  for (const [position, pick] of [['DC', 0], ['POR', 1]] as const) {
    const game = newGame();
    const d = new Director(game);
    const seen = new Set<string>();
    const order = (cmd: string, arg: string, act: () => void) => {
      d.run(cmd, arg, act);
      // La gala y los títulos tienen su propio escenario: la pantalla los enseña antes.
      const own = () => { while (['gala', 'campeon'].includes(game.state!.story?.moments[0]?.type ?? '')) game.dismissMoment(); d.wake(); };
      own();
      for (let k = 0; d.now && k < 30; k++) { if (watch(d, pick, `${cmd} ${arg}`, seen)) game.dismissMoment(); own(); }
    };
    order('start', '', () => { start(game, { origin: 'cero', clubId: 'betis', position }); });
    const st = () => game.state as CareerState;
    for (let i = 0; i < 260 && st().season.year < 2028; i++) {
      if (st().run) { order('run-ok', '', () => game.closeRun()); continue; }
      if (st().phase === 'semana') {
        if (st().season.actionsLeft > 0) { const kind = (['hablar-dt', 'vestuario', 'prensa', 'familia'] as const)[i % 4]!; order('act', kind, () => { game.beginTalk(kind); }); assert.equal(game.talk, null, JSON.stringify([st().phase, st().story?.moments, st().pendingDecision, !!st().run, d.now?.beats.length])); }
        if (st().story?.moments[0]?.type === 'gala' || st().story?.moments[0]?.type === 'campeon') { game.dismissMoment(); continue; }
        if (i % 5 === 4) order('skip', '', () => game.skip(5)); else order('sim', '', () => game.simulate());
      } else if (st().phase === 'mercado' && st().offers[0] && (st().mustSign || i % 2)) { const id = st().offers[0]!.id; order('accept', id, () => { if (game.accept(id)) game.next(); }); }
      else { const was = `${st().phase}${st().season.cursor}`; order('next', '', () => game.next()); if (st().phase === 'informe') assert.fail(`atascado en ${was}`); }
      assert.equal(st().pendingDecision === null || st().phase === 'informe' || !!st().run, true, 'no quedan decisiones colgando');
    }
    assert.ok(st().season.year >= 2028, `${position}: llega al tercer curso`);
    for (const s of ['prensa', 'vestuario', 'despacho', 'casa', 'estadio']) assert.ok(seen.has(s), `${position}: ${s}`);
  }
});

test('con las escenas quitadas no aparece ninguna; con las importantes, solo esas', () => {
  const play = (level: 'no' | 'clave') => {
    const game = newGame();
    const d = new Director(game);
    d.level = level;
    d.run('dt-start', '', () => { game.startManager({ name: 'Ada', nationId: 'es', style: 'gegen', start: 'novato', seed: 11, aliases: false, look, clubId: 'zaragoza' }); });
    const first = d.now;
    if (first) d.finish();
    d.run('dt-sim', '', () => { game.dt.simulate(); });
    return [first !== null, d.now !== null, game.exportText()] as const;
  };
  const [no, key] = [play('no'), play('clave')];
  assert.deepEqual([no[0], no[1], key[0], key[1]], [false, false, true, false]);
  // Mirar no cambia nada: la misma partida con y sin escenas.
  assert.equal(no[2].replace(/"savedAt":[^,}]+/, ''), key[2].replace(/"savedAt":[^,}]+/, ''));
});

test('nadie sale dos veces en el mismo plano, y todos tienen un color de piel que existe', () => {
  const game = newGame();
  game.startManager({ name: 'Ada', nationId: 'es', style: 'gegen', start: 'novato', seed: 11, aliases: false, look, clubId: 'zaragoza' });
  for (const club of game.state!.clubs) {
    // También si el brazalete lo lleva el más joven.
    const kid = [...club.squad].sort((a, b) => b.birth.year - a.birth.year)[0];
    const v = clubVoices(club, kid?.id);
    const team = [v.capi, v.joven, v.j1, v.j2].filter((x) => x);
    assert.equal(new Set(team.map((x) => x!.name + x!.jersey)).size, team.length, club.id);
    for (const [id, x] of Object.entries(v)) if (x.look) for (const [part, n, most] of [['piel', x.look.skin, SKINS.length], ['pelo', x.look.hair, HAIR_NAMES.length], ['color', x.look.hairColor, HAIRS.length]] as const) assert.ok(n >= 0 && n < most, `${club.id} ${id}: ${part} ${n}`);
  }
});
