import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Director } from '../src/app/director.ts';
import { managerSetup } from '../src/app/dt.ts';
import { Game } from '../src/app/game.ts';
import { MANAGER } from '../src/config/manager.ts';
import { dt, myClub, rankOf, standing } from '../src/engine/manager/core.ts';
import { dtReview, dtShell } from '../src/ui/dt.ts';

const BROKEN = /.{0,60}(?:undefined|NaN|\[object|\{\w+\}|Infinity).{0,40}/;
const clean = (html: string, where: string): void => assert.equal(html.replace(/<(style|script|svg)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '|').match(BROKEN)?.[0], undefined, where);
const start = (seed: number): Game => {
  const g = new Game({ read: () => null, write: () => true } as never);
  g.startManager(managerSetup({ name: '', nationId: 'nl', style: 'tiki', start: 'novato', seed, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: 'eredivisie', clubId: 'pec', jobless: false } as never));
  return g;
};

test('dejar caer la plantilla no baja lo que te piden', () => {
  const g = start(3);
  const st = g.state!;
  const club = myClub(st)!;
  const before = rankOf(st, club);
  const level = club.ovr;
  club.ovr -= 8;
  assert.equal(standing(st, club), level - MANAGER.board.slip);
  assert.ok(rankOf(st, club) <= before + 4, `${before} → ${rankOf(st, club)}`);
});

/** Dirige hasta que acaba el curso o lo echan. */
function play(g: Game, safe: boolean): void {
  const films = new Director(g);
  const st = g.state!;
  const m = dt(st);
  for (let turn = 0; turn < 160 && m.phase !== 'cierre' && m.phase !== 'despido'; turn++) {
    films.wake();
    while (films.now) { for (const b of films.now.beats) clean(`${b.text} ${b.who}`, 'escena'); films.finish(); }
    if (m.phase === 'informe') g.dt.next();
    else { if (turn % 20 === 0) for (const t of ['semana', 'mensajes', 'finanzas', 'plantilla', 'tabla', 'tactica', 'club', 'fichajes', 'ayudantes']) clean(dtShell(st, t, () => '', false), t); g.dt.simulate(); }
    if (safe) { m.board = 100; m.ultimatum = null; }
  }
}

test('dos temporadas enteras de entrenador sin nada roto', () => {
  const g = start(8);
  const m = dt(g.state!);
  for (let year = 0; year < 2; year++) {
    play(g, true);
    assert.equal(m.phase, 'cierre');
    clean(dtReview(g.state!), 'cierre');
    assert.ok(Number.isFinite(m.fame) && Number.isFinite(m.money.balance));
    g.dt.next();
  }
});

test('hundir al club cuesta el puesto o, como poco, la confianza y la fama', () => {
  const g = start(5);
  const m = dt(g.state!);
  for (const q of myClub(g.state!)!.squad) q.ovr -= 16;
  myClub(g.state!)!.ovr -= 16;
  const fame = m.fame;
  play(g, false);
  assert.ok(m.phase === 'despido' || m.board < 35, `${m.phase} con ${m.board}`);
  assert.ok(m.fame < fame, `fama ${fame} → ${m.fame}`);
});
