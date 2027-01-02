import test from 'node:test';
import assert from 'node:assert/strict';
import { managerSetup, offersView } from '../src/app/dt.ts';
import { Game } from '../src/app/game.ts';
import { loadCareer, serializeCareer } from '../src/persistence/migrations.ts';
import { dt } from '../src/engine/manager/core.ts';
import { coachable, isNation } from '../src/engine/manager/nation.ts';
import { clubOf } from '../src/engine/career/world.ts';
import { competitionName } from '../src/app/labels.ts';
import { dtReport, dtReview, dtShell } from '../src/ui/dt.ts';

const memory = () => { const m = new Map<string, string>(); return { read: (k: string) => m.get(k) ?? null, write: (k: string, v: string) => { m.set(k, v); return true; } }; };
const start = (o: object) => {
  const g = new Game(memory() as never);
  g.startManager(managerSetup({ name: 'V M', nationId: 've', style: 'tiki', start: 'reconocido', seed: 5, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: 'seleccion', clubId: 'nat-ve', jobless: false, ...o } as never));
  return g;
};
const screens = (g: Game): string => {
  const st = g.state!;
  const html = ['semana', 'mensajes', 'finanzas', 'plantilla', 'tabla', 'banquillos', 'tactica', 'club', 'fichajes', 'ayudantes'].map((t) => dtShell(st, t, () => '', true)).join('') + dtReport(st, true) + dtReview(st);
  assert.ok(!/undefined|NaN|\{\w+\}/.test(html), html.match(/.{60}(undefined|NaN|\{\w+\}).{40}/)?.[0]);
  return html;
};

test('se dirigen las selecciones de Europa y América, con Venezuela y Perú, y ninguna más', () => {
  const ids = coachable(start({}).state!).map((c) => c.id);
  for (const id of ['nat-ve', 'nat-pe', 'nat-ar', 'nat-br', 'nat-es', 'nat-fr', 'nat-en', 'nat-us']) assert.ok(ids.includes(id), id);
  for (const id of ['nat-jp', 'nat-ma', 'nat-sa']) assert.ok(!ids.includes(id), id);
});

test('de seleccionador: clasificación, torneo de verano y Liga de Naciones, sin fichajes ni cuentas', () => {
  const played = new Set<string>();
  for (const [clubId, years] of [['nat-ve', 2], ['nat-fr', 4]] as const) {
    const g = start({ clubId });
    const st = g.state!; const m = dt(st);
    assert.ok(isNation(st) && !screens(g).includes('Saldo del club'));
    const from = st.season.year;
    for (let i = 0; i < 140 && st.season.year < from + years; i++) {
      m.board = 80;
      if (i % 7 === 0) screens(g);
      if (m.phase === 'despacho') g.dt.simulate(); else {
        if (m.phase === 'informe') { const r = st.lastReport!; assert.ok([r.home, r.away].includes(clubId)); played.add(r.competitionId); assert.notEqual(competitionName(st, r.competitionId), r.competitionId); }
        if (m.phase === 'cierre') { assert.ok(m.goals.length >= 3 && m.goals.every((x) => x.state !== 'abierto')); screens(g); }
        g.dt.next();
      }
    }
    assert.equal(st.season.year, from + years);
    assert.equal(m.clubId, clubId);
    assert.ok(clubOf(st, clubId).squad.length >= 20 && m.money.balance === 0 && m.trade.buyers.length === 0);
  }
  for (const id of ['clasificacion', 'naciones', 'mundial', 'continental']) assert.ok(played.has(id), id);
});

test('desde un club: en verano llama una selección y aceptarla te da sus fechas', () => {
  const g = start({ nationId: 'es', league: 'laliga', clubId: '' });
  const st = g.state!; const m = dt(st);
  for (let i = 0; i < 90 && m.phase !== 'cierre'; i++) { m.board = 80; if (m.phase === 'despacho') g.dt.simulate(); else g.dt.next(); }
  const call = offersView(st).find((o) => o.nation);
  assert.ok(call, 'nadie llama');
  assert.ok(dtReview(st).includes(call.club.name));
  assert.ok(g.dt.accept(call.club.id));
  assert.ok(isNation(st) && m.phase === 'despacho');
  screens(g);
  g.dt.simulate();
  assert.ok([st.lastReport!.home, st.lastReport!.away].includes(call.club.id));
  // Y se puede volver a un club.
  g.dt.resign();
  assert.ok(!isNation(st) && m.offers.length > 0 && g.dt.accept(m.offers[0]!.clubId));
  screens(g);
});

test('recargar con una selección: la partida abre en cada paso y vuelve igual', () => {
  for (const clubId of ['nat-fr', 'nat-pe']) {
    const disk = new Map<string, string>();
    const port = { read: (k: string) => disk.get(k) ?? null, write: (k: string, v: string) => { disk.set(k, v); return true; } };
    let g = new Game(port as never);
    g.startManager(managerSetup({ name: 'V M', nationId: 'pe', style: 'tiki', start: 'novato', seed: 5, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: 'seleccion', clubId, jobless: false } as never));
    for (let i = 0; i < 30; i++) {
      const was = JSON.parse(serializeCareer(g.state!));
      g = new Game(port as never);
      assert.ok(g.resume(), `${clubId} paso ${i}: ${g.message}`);
      const now = JSON.parse(serializeCareer(g.state!));
      for (const s of [was, now]) { delete s.rngSteps; delete s.manager.trade.free; }
      assert.deepEqual(now, was);
      dt(g.state!).board = 80;
      if (dt(g.state!).phase === 'despacho') g.dt.simulate(); else g.dt.next();
    }
  }
});

test('una selección que no existe sigue siendo una partida dañada', () => {
  const raw = JSON.parse(serializeCareer(start({ clubId: 'nat-fr' }).state!));
  raw.manager.clubId = 'nat-zz';
  assert.ok(!loadCareer(JSON.stringify(raw)).ok);
  raw.manager.clubId = raw.clubs.find((c: { id: string }) => !c.id.startsWith('nat-') && c.id !== raw.player.clubId).id;
  assert.ok(!loadCareer(JSON.stringify(raw)).ok);
});
