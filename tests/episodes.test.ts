import assert from 'node:assert/strict';
import { test } from 'node:test';
import { managerSetup } from '../src/app/dt.ts';
import { coachFacts, episodeDt, episodeMe, playerFacts } from '../src/app/episodes.ts';
import { Game } from '../src/app/game.ts';
import type { Item } from '../src/app/news.ts';
import { afterMove, before } from '../src/app/scenes.ts';
import { Stage } from '../src/app/stage.ts';
import { DT_CHOICES, MY_CHOICES } from '../src/data/choices.ts';
import { COACH } from '../src/data/episodes-dt.ts';
import { LIFE } from '../src/data/episodes-life.ts';
import { PITCH } from '../src/data/episodes-pitch.ts';
import { RETOLD } from '../src/data/retold.ts';
import * as ME from '../src/data/scenes.ts';
import * as DT from '../src/data/scenes-dt.ts';
import { myClub } from '../src/engine/manager/core.ts';
import type { Episode, News, SceneBeat, Script } from '../src/types/index.ts';

const port = { read: () => null, write: () => true };
const look = { skin: 1, hair: 1, hairColor: 1, boots: 0 };
const player = (position: 'POR' | 'DFC' | 'DC'): Game => { const g = new Game(port); g.start({ name: 'Leo Prueba', nationId: 'es', archetype: position, position, jersey: 9, seed: 5, clubId: 'rmadrid', aliases: false, look } as Parameters<Game['start']>[0]); g.state!.story!.moments = []; g.state!.phase = 'semana'; return g; };
const boss = (): Game => { const g = new Game(port); assert.ok(g.startManager(managerSetup({ name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'elite', seed: 11, aliases: false, look, league: 'laliga', clubId: 'rmadrid', jobless: false } as Parameters<typeof managerSetup>[0]))); return g; };
const whole = (beats: SceneBeat[], id: string) => {
  assert.ok(beats.length, id);
  for (const b of beats) {
    assert.ok(b.text && !/undefined|NaN|\{|\}/.test(`${b.text}${b.title ?? ''}${b.who}${(b.replies ?? []).map((r) => r.label + (r.hint ?? '')).join()}`), `${id}: ${b.text}`);
    assert.ok(!/^(\p{L}+): /u.test(b.text), `${id}: ${b.text}`);
    assert.ok(b.cast.length, `${id}: nadie en escena`);
    const names = b.cast.map((r) => `${r.actor.look.skin}${r.actor.look.hair}${r.actor.jersey ?? r.actor.id}`);
    assert.equal(new Set(names).size, names.length, `${id}: alguien sale dos veces`);
  }
};
const NEWS: readonly News[] = ['asciende', 'desciende', 'titular', 'suplente', 'capitan', 'dorsal', 'sin-final', 'triplete', 'roja', 'rival-club', 'rival-adios', 'fama', 'vuelve-cesion', 'club', 'alta', 'tanda', 'gol-tarde', 'primer-gol-tarde', 'sin-pais', 'campeon-pais', 'cae-pais', 'perfecto', 'ultimatum-ok', 'promesa-rota', 'trato-roto', 'hornada', 'salvado', 'estrella-rota', 'pasa'];
const VARS = { rivalclub: 'el Betis', honor: 'Tu canción', honortext: 'Suena tu canción.', fichaje: 'Otro', n: '9' };

/** Hace que se cumpla una estampa concreta y la ve con cada respuesta. */
function live(list: readonly Episode<never, never>[], make: (e: Episode<never, never>) => Game, run: (g: Game, news: Item[], hot: boolean) => ReturnType<typeof episodeMe>) {
  for (const real of list) real.picks.forEach((_, k) => {
    const g = make(real); const st = g.state!;
    // Sin las demás y sin esperar: solo interesa cómo se ve esta.
    const need = real.need; (real as { need: unknown }).need = () => true;
    st.told = Object.fromEntries(list.filter((x) => x !== real).map((x) => [x.id, st.season.year * 60 + st.season.cursor]));
    const names = st.manager ? myClub(st)!.squad.map((q) => q.name) : [];
    const id = NEWS.find((n) => { try { return !(need as (f: unknown) => boolean)({ ...facts(g), news: new Set() }) && (need as (f: unknown) => boolean)({ ...facts(g), news: new Set([n]), years: 2 }); } catch { return false; } });
    const vars: Record<string, string> = id === 'estrella-rota' ? { vip: names[0]!, lesionado: names[0]! } : id === 'promesa-rota' ? { vip: names[3]!, prometido: names[3]! } : VARS;
    const s = run(g, id ? [{ id, left: 3, vars }] : [], real.hot === true)!;
    (real as { need: unknown }).need = need;
    assert.ok(s, real.id); whole(s.beats, real.id);
    assert.equal(s.beats.at(-1)!.replies!.length, real.picks.length);
    for (const r of s.beats.at(-1)!.replies!) assert.ok(r.hint, `${real.id}: «${r.label}» avisa de lo que mueve`);
    const end = s.reply!(String(k)) as SceneBeat[]; whole(end, real.id);
    assert.ok(end.at(-1)!.tags!.length, `${real.id}: se ve lo que ha cambiado`);
    assert.deepEqual(s.reply!('0'), []);
  });
}
const facts = (g: Game): object => (g.state!.manager ? coachFacts(g.state!) : playerFacts(g.state!));

test('cada estampa se entiende entera y cada respuesta mueve algo', () => {
  const mine = [...LIFE, ...PITCH] as unknown as Episode<never, never>[];
  assert.ok(mine.length + COACH.length >= 94, String(mine.length + COACH.length));
  assert.equal(new Set([...mine, ...COACH].map((x) => x.id)).size, mine.length + COACH.length);
  live(mine, (e) => player(e.role === 'POR' ? 'POR' : e.role === 'DEF' ? 'DFC' : 'DC'), episodeMe);
  const first = boss();
  live(COACH as unknown as Episode<never, never>[], () => { const g = new Game(port); g.state = structuredClone(first.state); g.state!.manager!.phase = 'despacho'; return g; }, episodeDt);
});
test('una escena repetida dice otra cosa, y cada versión encaja con su guion', () => {
  const scripts: Script[] = [...Object.values(ME), ...Object.values(DT)].flatMap((x) => (Array.isArray(x) ? (Array.isArray(x[0]) ? x as Script[] : [x as Script]) : typeof x === 'object' ? Object.values(x as object).filter((y) => Array.isArray(y)) as Script[] : []));
  scripts.push(...[...LIFE, ...PITCH, ...COACH].map((x) => x.cues));
  for (const [line, others] of RETOLD) {
    const script = scripts.find((s) => s[0]?.say === line);
    assert.ok(script, line);
    for (const o of others) {
      assert.ok(o.length <= script.length, `${line}: sobran líneas`);
      const vars = new Set(script.flatMap((c) => c.say.match(/\{\w+\}/g) ?? []));
      o.forEach((say, i) => { for (const v of say.match(/\{\w+\}/g) ?? []) assert.ok(vars.has(v) || ['{me}', '{club}', '{who}', '{from}', '{to}', '{until}'].includes(v), `${say}: ${v}`); if (say && script[i]!.say.includes('{goal}')) assert.ok(say.includes('{goal}')); });
    }
  }
  const g = player('DC');
  const club = g.state!.clubs.find((c) => c.id === 'rmadrid')!;
  const said = new Set([0, 1, 2, 3].map(() => new Stage(club, { yo: { name: 'Leo', look } }, { year: '2026/27' }).play(ME.NEW_YEAR)[0]!.text));
  assert.equal(said.size, 4);
  for (const sets of [...Object.values(MY_CHOICES), ...Object.values(DT_CHOICES)]) for (const s of sets) { assert.ok(s.length >= 2); for (const p of s) assert.ok(p.label && p.end && Object.keys(p.fx).length); }
});
test('el final también se vive: homenaje antes del último partido y tres escenas después', () => {
  const g = player('DC'); const st = g.state!;
  for (const [phase, n] of [['despedida', 2], ['retirado', 4]] as const) {
    const was = before(st); st.phase = phase;
    const list = afterMove(g, was, 'next', '').now.slice(-n); assert.equal(list.length, n);
    for (const s of list) { whole(s.beats, phase); const ask = s.beats.at(-1)!.replies; if (ask) for (let i = 0; i < 1; i++) whole(s.reply!(ask[i]!.id) as SceneBeat[], phase); }
  }
});
