import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createView, dtReportView, dtReviewView, deskView, goalText, headView, managerSetup, marketView, moneyView, noteText, squadView, type DtDraft } from '../src/app/dt.ts';
import { Dugout } from '../src/app/dugout.ts';
import { Game } from '../src/app/game.ts';
import { MANAGER } from '../src/config/manager.ts';
import { NOTES } from '../src/data/manager.ts';
import { SITUATIONS } from '../src/data/situation.ts';
import { runMatch } from '../src/engine/match/step.ts';
import { benches, dice, dt } from '../src/engine/manager/core.ts';
import { potOf } from '../src/engine/manager/finance.ts';
import { loadCareer } from '../src/persistence/migrations.ts';
import type { CareerState, DtStyle, FameId } from '../src/types/index.ts';

const memory = () => { const m = new Map<string, string>(); return { read: (k: string) => m.get(k) || null, write: (k: string, v: string) => { m.set(k, v); return true; } }; };
const draft = (o: Partial<DtDraft> = {}): DtDraft => ({ name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'reconocido', seed: 11, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: '', clubId: '', jobless: false, ...o });
function begin(o: Partial<DtDraft> = {}): Game { const g = new Game(memory()); assert.ok(g.startManager(managerSetup(draft(o)))); return g; }
const at = (g: Game) => dt(g.state!);
/** Sigue como lo haría una persona con prisa: simula, continúa y acepta la primera oferta. */
function season(g: Game): void {
  for (let i = 0; i < 400; i++) {
    const m = at(g);
    if (m.phase === 'despacho' && m.clubId) g.dt.simulate();
    else if (m.phase === 'despacho' && m.offers.length) g.dt.accept(m.offers[0]!.clubId);
    else { const end = m.phase === 'cierre'; if (end) return; g.dt.next(); }
    whole(g.state!);
  }
  assert.fail('la temporada no termina');
}
/** Lo que siempre tiene que ser verdad. */
function whole(st: CareerState): void {
  const m = dt(st);
  const named = m.coaches.map((c) => c.clubId).filter(Boolean);
  assert.equal(new Set(named).size, named.length, 'un entrenador por club');
  assert.ok(!m.clubId || !named.includes(m.clubId), 'tu banquillo es solo tuyo');
  for (const v of [m.board, m.fans, m.fame]) assert.ok(v >= 0 && v <= 100, `medidor fuera de sitio: ${v}`);
  for (const v of [m.money.balance, m.money.transfers, m.money.room]) assert.ok(Number.isFinite(v));
  if (m.clubId) assert.ok(st.clubs.find((c) => c.id === m.clubId)!.squad.length >= 16, 'hay plantilla para jugar');
}

test('al elegir club se ven estrellas, dinero, exigencia y dificultad, y se empieza donde se eligió', () => {
  const d = draft({ league: 'esp1' });
  const v = createView(d);
  assert.ok(v.leagues.length > 10 && v.clubs.length > 5);
  for (const c of v.clubs) { assert.ok(c.stars >= 0.5 && c.stars <= 5); assert.match(c.transfers, /€/); assert.match(c.bill, /€/); assert.ok(c.ask && c.level); }
  const small = v.clubs.at(-1)!;
  d.start = 'novato';
  const hard = createView(d).clubs[0]!.hard;
  d.start = 'elite';
  assert.ok(hard > createView(d).clubs[0]!.hard, 'para un desconocido un grande es más difícil');
  d.clubId = small.club.id;
  const g = new Game(memory());
  g.startManager(managerSetup(d));
  assert.equal(at(g).clubId, small.club.id);
  assert.equal(headView(g.state!).name, 'Vera Montes');
  assert.equal(moneyView(g.state!).transfers, small.transfers, 'el presupuesto es el que se enseñó');
  whole(g.state!);
});
test('cada estilo y cada prestigio arranca, con club o sin él', () => {
  for (const style of ['gegen', 'tiki', 'contra', 'autobus', 'bandas'] as DtStyle[]) assert.equal(at(begin({ style })).style, style);
  for (const start of ['novato', 'exjugador', 'reconocido', 'elite'] as FameId[]) {
    const g = begin({ start, jobless: true });
    assert.equal(at(g).clubId, null);
    assert.ok(at(g).offers.length > 0, 'hay alguna oferta de salida');
    for (const o of at(g).offers) assert.ok(g.state!.clubs.find((c) => c.id === o.clubId)!.reputation <= at(g).fame + 30, 'son clubes a su alcance');
    whole(g.state!);
  }
});
test('el deslizador reparte sin crear ni perder dinero, y no se sale de sus topes', () => {
  const g = begin();
  const pot = potOf(at(g).money);
  for (const share of [80, 65, 50, 72]) { assert.ok(g.dt.split(share)); assert.ok(Math.abs(potOf(at(g).money) - pot) <= pot * 0.002, `se pierde dinero con ${share}`); assert.ok(at(g).money.transfers > 0 && at(g).money.room > 0); }
  const { transfers } = at(g).money;
  g.dt.split(100);
  assert.ok(at(g).money.transfers <= pot * MANAGER.money.split.max / 100 * 1.002 && at(g).money.transfers >= transfers);
});
test('cada euro de la fecha está apuntado: el saldo se mueve lo mismo que las partidas', () => {
  const g = begin();
  for (let i = 0; i < 6; i++) {
    const was = at(g).money.balance;
    g.dt.simulate();
    const { money, swing } = at(g);
    assert.ok(Math.abs(money.balance - was - swing!.money) <= 2, 'saldo y variación');
    const sheet = money.sheets[0]!;
    assert.ok(Math.abs(Object.values(sheet.flows).reduce((n, v) => n + v, 0) - sheet.total) <= 2, 'las partidas suman');
    g.dt.next();
  }
});
test('por debajo del 35 % hay ultimátum y por debajo del 20 % te despiden y te buscan clubes menores', () => {
  const low = begin();
  at(low).stints.at(-1)!.played = 20;
  at(low).board = 30;
  low.dt.simulate();
  assert.ok(at(low).ultimatum || at(low).board >= MANAGER.board.ultimatum, 'ultimátum');
  const g = begin();
  const was = g.state!.clubs.find((c) => c.id === at(g).clubId)!;
  at(g).stints.at(-1)!.played = 20;
  at(g).board = 2;
  g.dt.simulate();
  if (at(g).phase === 'informe') g.dt.next();
  assert.equal(at(g).clubId, null);
  assert.equal(at(g).phase, 'despido');
  g.dt.next();
  assert.ok(at(g).offers.length > 0);
  for (const o of at(g).offers) { assert.notEqual(o.clubId, was.id); assert.ok(g.state!.clubs.find((c) => c.id === o.clubId)!.reputation <= was.reputation, 'de menor nivel'); }
  const to = at(g).offers[0]!.clubId;
  assert.ok(g.dt.accept(to));
  assert.equal(at(g).clubId, to);
  assert.equal(at(g).phase, 'despacho');
  assert.ok(at(g).goals.length >= 4);
  whole(g.state!);
});
test('recién llegado no te echan por un mal partido', () => {
  const g = begin();
  at(g).board = 2;
  g.dt.simulate();
  assert.notEqual(at(g).clubId, null);
});
test('los objetivos traen prioridad y son de varios tipos', () => {
  const v = deskView(begin().state!);
  assert.ok(v.goals.some((x) => x.level === 'critica'));
  assert.ok(new Set(v.goals.map((x) => x.kind)).size >= 3);
  for (const x of v.goals) assert.ok(!/[{}]|NaN|undefined/.test(x.text + x.now), x.text);
  assert.equal(goalText({ id: 'liga', target: 1 }), 'Ganar la liga');
});
test('la plantilla: fijar hasta el tope, renovar con lo que cabe y rescindir pagando', () => {
  const g = begin();
  const rows = squadView(g.state!)!.rows;
  const bench = rows.filter((r) => !r.starts && r.position !== 'POR');
  assert.ok(g.dt.pin(bench[0]!.id));
  assert.ok(squadView(g.state!)!.rows.find((r) => r.id === bench[0]!.id)!.starts, 'el fijado es titular');
  for (const r of bench.slice(1, 9)) g.dt.pin(r.id);
  assert.ok(at(g).picks.length <= MANAGER.squad.picks);
  const deal = rows.find((r) => r.renew?.fits);
  if (deal) { const { room } = at(g).money; assert.ok(g.dt.renew(deal.id)); assert.equal(at(g).deals[deal.id]!.until, deal.renew!.until); assert.ok(at(g).money.room <= room); }
  const { transfers } = at(g).money;
  assert.ok(g.dt.release(bench[1]!.id));
  assert.ok(at(g).money.transfers < transfers);
  assert.ok(!squadView(g.state!)!.rows.some((r) => r.id === bench[1]!.id));
  whole(g.state!);
});
test('se juega el partido propio y el resultado llega a la directiva, a la caja y al informe', () => {
  const g = begin();
  assert.ok(g.play());
  assert.ok(g.team, 'se lleva a todo el equipo');
  const m = g.match!;
  assert.equal(m.humans!.length, 1);
  assert.equal(m.teams[m.humans![0]!].clubId, at(g).clubId);
  runMatch(m);
  if (g.needsShootout()) { g.beginShootout(); g.skipShootout(); }
  const score = [m.teams.local.goals, m.teams.visitante.goals];
  g.finishMatch();
  assert.equal(g.match, null);
  assert.equal(at(g).phase, 'informe');
  const r = dtReportView(g.state!)!;
  assert.deepEqual([...r.report.score], score);
  assert.ok(r.swing);
  assert.equal(at(g).stints.at(-1)!.played, 1);
  g.dt.next();
  assert.equal(at(g).phase, 'despacho');
});
test('cuatro temporadas seguidas: banquillos que se mueven, cuentas sanas y textos completos', () => {
  for (const [start, jobless, seed] of [['novato', true, 3], ['elite', false, 7]] as const) {
    const g = begin({ start, jobless, seed, league: 'esp1' });
    let moves = 0;
    for (let y = 0; y < 4; y++) {
      const year = g.state!.season.year;
      season(g);
      moves += at(g).coaches.length ? at(g).notes.filter((n) => n.id === 'dt-fuera' || n.id === 'dt-robado').length : 0;
      const v = dtReviewView(g.state!)!;
      assert.ok(v);
      assert.ok(!/undefined|NaN|\{/.test(JSON.stringify([v.notes, v.goals.map((x) => x.text), v.flows.map((x) => x.name + x.text)])));
      g.dt.next();
      assert.equal(g.state!.season.year, year + 1);
      whole(g.state!);
      for (const n of at(g).notes) assert.ok(!/undefined|NaN|[{}]/.test(noteText(g.state!, n)), n.id);
      const mk = marketView(g.state!);
      assert.ok(mk.rows.length > 3);
    }
    assert.ok(moves > 0, 'el mercado de entrenadores se mueve');
    assert.ok(g.state!.clubs.length < 1000 && JSON.stringify(g.state).length < 1.6e6, 'la partida no engorda');
  }
});
test('presentarse a un banquillo vacío: contestan en la fecha siguiente', () => {
  const g = begin({ start: 'elite', jobless: true });
  at(g).offers = [];
  for (let i = 0; i < 14 && !at(g).openings.some((o) => !at(g).offers.some((x) => x.clubId === o.clubId)); i++) g.dt.next();
  const open = at(g).openings.find((o) => !at(g).offers.some((x) => x.clubId === o.clubId));
  if (!open) return assert.fail('ningún banquillo vacío en catorce fechas');
  assert.ok(g.dt.apply(open.clubId));
  assert.ok(!g.dt.apply(open.clubId), 'una sola vez');
  g.dt.next();
  assert.ok(at(g).applied.length === 0);
  assert.ok(at(g).offers.some((o) => o.clubId === open.clubId) || at(g).notes.some((n) => n.id === 'solicitud-no'));
});
test('dimitir deja el banquillo y se vuelve a empezar', () => {
  const g = begin();
  assert.ok(g.dt.resign());
  assert.equal(at(g).clubId, null);
  whole(g.state!);
  season(g);
});
test('se guarda, se carga y se valida; y una carrera de jugador sigue siendo de jugador', () => {
  const store = memory();
  const g = new Game(store);
  g.startManager(managerSetup(draft()));
  g.dt.simulate();
  const again = new Game(store);
  assert.ok(again.resume());
  assert.equal(JSON.stringify(again.state!.manager), JSON.stringify(g.state!.manager));
  assert.equal(again.slots.list().find((s) => s.active)!.card!.manager!.jobless, false);
  assert.ok(loadCareer(JSON.stringify(g.state)).ok);
  const broken = JSON.parse(JSON.stringify(g.state));
  broken.manager.board = null;
  assert.ok(!loadCareer(JSON.stringify(broken)).ok);
  assert.equal(new Dugout(() => null, () => true).on, false);
  assert.ok(NOTES.despedido.text && dice(g.state!) && benches(g.state!).length > 100);
});

test('la situación real de los clubes: todos la tienen, mueve dinero y ánimo, y se apaga con los años', () => {
  const g = begin({ clubId: '', league: 'segunda' });
  const st = g.state!;
  const missing = benches(st).filter((c) => !SITUATIONS[c.id]).map((c) => c.id);
  assert.deepEqual(missing, []);
  for (const [id, s] of Object.entries(SITUATIONS)) { assert.ok(s.mood >= -1 && s.mood <= 1 && s.purse >= 0.4 && s.purse <= 1.6, id); assert.ok(s.place <= s.teams && s.points <= s.played * 3, id); }
  const clubs = createView(draft({ league: 'laliga', nationId: 'es' })).clubs;
  const by = (id: string) => clubs.find((c) => c.club.id === id)!;
  const money = (t: string) => Number(t.replace(/[^\d,]/g, '').replace(',', '.'));
  assert.ok(money(by('sevilla').transfers) < money(by('valencia').transfers), 'el Sevilla, ahogado, tiene menos que el Valencia');
  assert.match(by('sevilla').real!.note, /más bajo/);
  const before = st.clubs.find((c) => c.id === 'cadiz')!.now!.mood;
  season(g);
  g.dt.next();
  assert.ok(Math.abs(st.clubs.find((c) => c.id === 'cadiz')!.now!.mood) < Math.abs(before) / 2);
  assert.equal(marketView(st).open.every((j) => j.real === null), true, 'al segundo curso ya no se enseña');
  const names = benches(st).map((c) => c.coachName);
  assert.ok(names.every((x) => x.trim().length > 2));
});
