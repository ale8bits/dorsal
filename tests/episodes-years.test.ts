import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Director } from '../src/app/director.ts';
import { managerSetup } from '../src/app/dt.ts';
import { Game } from '../src/app/game.ts';
import type { SceneBeat } from '../src/types/index.ts';

const port = { read: () => null, write: () => true };
const look = { skin: 1, hair: 1, hairColor: 1, boots: 0 };
const player = (position: 'POR' | 'DFC' | 'DC'): Game => { const g = new Game(port); g.start({ name: 'Leo Prueba', nationId: 'es', archetype: position, position, jersey: 9, seed: 5, clubId: 'rmadrid', aliases: false, look } as Parameters<Game['start']>[0]); g.state!.story!.moments = []; g.state!.phase = 'semana'; return g; };
const boss = (): Game => { const g = new Game(port); assert.ok(g.startManager(managerSetup({ name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'elite', seed: 11, aliases: false, look, league: 'laliga', clubId: 'rmadrid', jobless: false } as Parameters<typeof managerSetup>[0]))); return g; };
const whole = (beats: SceneBeat[], id: string) => {
  assert.ok(beats.length, id);
  for (const b of beats) {
    assert.ok(b.text && !/undefined|NaN|\{|\}/.test(`${b.text}${b.title ?? ''}${b.who}${(b.replies ?? []).map((r) => r.label + (r.hint ?? '')).join()}`), `${id}: ${b.text}`);
    assert.ok(b.cast.length, `${id}: nadie en escena`);
    const names = b.cast.map((r) => `${r.actor.look.skin}${r.actor.look.hair}${r.actor.jersey ?? r.actor.id}`);
    assert.equal(new Set(names).size, names.length, `${id}: alguien sale dos veces`);
  }
};
for (const [who, make] of [['delantero', () => player('DC')], ['portero', () => player('POR')], ['mánager', boss]] as const) test(`${who}: en tres cursos salen muchas distintas, y ninguna vuelve antes de un año`, () => {
  const g = make();
  {
    const st = g.state!; const d = new Director(g); const last = st.season.year + 3; const count: Record<string, number> = {};
    let was: Record<string, number> = {};
    for (let i = 0; i < 500 && st.season.year < last; i++) {
      const m = st.manager;
      if (m) { m.board = 90; m.ultimatum = null; }
      if (!m) g.closeRun();
      const week = m ? m.phase === 'despacho' : st.phase === 'semana';
      if (!m) { st.story!.moments = []; if (st.pendingDecision) g.decide(0); }
      d.run(m ? (week ? 'dt-sim' : 'dt-next') : (week ? 'sim' : 'next'), '', () => { if (m) { if (week) g.dt.simulate(); else g.dt.next(); } else if (week) g.simulate(); else if (st.phase === 'mercado' && st.mustSign) g.accept(st.offers[0]!.id); else g.next(); });
      for (let k = 0; d.now && k < 20; k++) { for (const b of d.now.beats) if (b.replies?.length) { const out = d.now.reply?.(b.replies[i % b.replies.length]!.id); if (Array.isArray(out) && out.length) whole(out, 'respuesta'); } d.finish(); }
      for (const [id, at] of Object.entries(st.told ?? {})) if (was[id] !== at) { count[id] = (count[id] ?? 0) + 1; if (was[id] !== undefined) assert.ok(at - was[id]! >= 55, id); }
      was = { ...st.told };
    }
    console.log(Object.entries(count).map(([k, v]) => `${k}${v > 1 ? `×${v}` : ''}`).join(' '));
    assert.ok(st.season.year >= last && Object.keys(count).length >= 10, `${Object.keys(count).length}`);
    assert.ok(g.exportText().length);
  }
});
