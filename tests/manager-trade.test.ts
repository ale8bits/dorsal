import assert from 'node:assert/strict';
import { test } from 'node:test';
import { managerSetup, noteText, goalText, type DtDraft } from '../src/app/dt.ts';
import { academyView, dealsView, newFilter, scoutsView, searchView, tradeHead } from '../src/app/dt-trade.ts';
import { Game } from '../src/app/game.ts';
import { MANAGER } from '../src/config/manager.ts';
import { TRADE } from '../src/config/trade.ts';
import { benches, dt, myClub } from '../src/engine/manager/core.ts';
import { billOf } from '../src/engine/manager/finance.ts';
import { findPlayer, interestOf, priceOf, windowOf } from '../src/engine/manager/trade.ts';

const memory = () => { const m = new Map<string, string>(); return { read: (k: string) => m.get(k) || null, write: (k: string, v: string) => { m.set(k, v); return true; } }; };
const draft = (o: Partial<DtDraft> = {}): DtDraft => ({ name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'reconocido', seed: 11, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: 'laliga', clubId: '', jobless: false, ...o });
function begin(o: Partial<DtDraft> = {}, store = memory()): Game { const g = new Game(store); assert.ok(g.startManager(managerSetup(draft(o)))); return g; }
const at = (g: Game) => dt(g.state!);
const clean = (x: unknown) => assert.ok(!/undefined|NaN|\{[a-z]/.test(JSON.stringify(x).replace(/\{"/g, '')), 'textos completos');
/** Nadie está en dos sitios, nadie repite dorsal y las plantillas caben. */
function sound(g: Game): void {
  const seen = new Set<string>();
  const m = at(g);
  for (const c of g.state!.clubs) { for (const q of c.squad) { assert.ok(!seen.has(q.id), `${q.name} repetido`); seen.add(q.id); } assert.ok(c.ovr >= 50 && c.ovr <= 97); }
  for (const q of [...m.trade.free, ...m.trade.loans.map((l) => l.player), ...m.academy.kids]) { assert.ok(!seen.has(q.id), `${q.name} repetido fuera`); seen.add(q.id); }
  const mine = myClub(g.state!);
  if (!mine) return;
  assert.equal(new Set(mine.squad.map((q) => q.jersey)).size, mine.squad.length, 'dorsales');
  assert.ok(mine.squad.length >= MANAGER.squad.min && mine.squad.length <= TRADE.maxSquad);
  assert.ok(mine.squad.filter((q) => q.position === 'POR').length >= 1);
  assert.deepEqual(Object.keys(m.deals).sort(), mine.squad.map((q) => q.id).sort(), 'un contrato por jugador');
  for (const c of benches(g.state!)) if (c.id !== mine.id) assert.ok(c.squad.length >= 14, c.identity.name);
}
/** Alguien que quiera venir y se pueda pagar. */
function target(g: Game, min = 0): string {
  const st = g.state!;
  const m = at(g);
  for (const c of benches(st)) if (c.id !== m.clubId) for (const q of c.squad) if (q.ovr >= min && interestOf(st, { q, club: c }) > 0 && priceOf(st, c, q) < m.money.transfers * 0.5) return q.id;
  throw new Error('nadie');
}
test('fichar: el club pide, se regatea, el jugador firma y todo cuadra', () => {
  const g = begin();
  const st = g.state!;
  const m = at(g);
  assert.ok(windowOf(st).open);
  const id = target(g, 70);
  const from = findPlayer(st, id)!.club!;
  const [cash, bill, size] = [m.money.transfers, billOf(st), myClub(st)!.squad.length];
  assert.ok(g.dt.deal.open(id, 'compra'));
  assert.ok(!g.dt.deal.open(id, 'compra'), 'una por jugador');
  const b = m.trade.bids[0]!;
  const least = priceOf(st, from, findPlayer(st, id)!.q);
  assert.ok(b.fee > least, 'abren por encima');
  assert.ok(g.dt.deal.fee(id, least * 0.9));
  assert.equal(b.stage, 'club'); assert.equal(b.tries, 1);
  assert.ok(g.dt.deal.fee(id, least * 1.01));
  assert.equal(b.stage, 'jugador');
  clean(dealsView(st, {}));
  assert.ok(g.dt.deal.wage(id, b.wage * 1.2, 3));
  assert.ok(myClub(st)!.squad.some((q) => q.id === id));
  assert.equal(myClub(st)!.squad.length, size + 1);
  assert.ok(!from.squad.some((q) => q.id === id));
  assert.ok(m.money.transfers < cash && billOf(st) > bill);
  assert.equal(m.deals[id]!.until, st.season.year + 3);
  sound(g);
});
test('si ofreces una miseria se levantan, y no vuelven a sentarse por un tiempo', () => {
  const g = begin();
  const id = target(g);
  g.dt.deal.open(id, 'compra');
  g.dt.deal.fee(id, 1000);
  assert.equal(at(g).trade.bids.length, 0);
  assert.ok(!g.dt.deal.open(id, 'compra'));
  assert.ok(at(g).notes.some((n) => n.id === 'trato-roto'));
});
test('cesiones: llega hasta el verano, se puede comprar, y si no, se vuelve a su club', () => {
  const g = begin({ seed: 3 });
  const st = g.state!;
  const m = at(g);
  const pool = benches(st).filter((c) => c.id !== m.clubId).flatMap((c) => [...c.squad].sort((a, b) => a.ovr - b.ovr).slice(0, 5).map((q) => ({ q, club: c }))).filter((x) => interestOf(st, x) > 5 && x.q.position !== 'POR');
  const loan = pool.filter((x) => { if (m.trade.bids.length >= 2) return false; return g.dt.deal.open(x.q.id, 'cesion'); }).slice(0, 2);
  assert.equal(loan.length, 2);
  for (const x of loan) assert.ok(g.dt.deal.wage(x.q.id, m.trade.bids.find((b) => b.playerId === x.q.id)!.wage, 1));
  assert.ok(m.deals[loan[0]!.q.id]!.loan);
  assert.ok(!g.dt.release(loan[0]!.q.id) && !g.dt.renew(loan[0]!.q.id) && !g.dt.deal.list(loan[0]!.q.id, 'venta'), 'no es tuyo');
  m.money.transfers += 5e7; m.money.room += 5e5;
  assert.ok(g.dt.deal.keep(loan[1]!.q.id));
  sound(g);
  for (let i = 0; i < 150 && m.phase !== 'cierre'; i++) { m.board = Math.max(60, m.board); if (m.phase === 'despacho') g.dt.simulate(); else g.dt.next(); }
  assert.ok(!myClub(st)!.squad.some((q) => q.id === loan[0]!.q.id), 'el cedido se fue');
  sound(g);
});
test('vender: el escaparate trae ofertas, el dinero entra y los tuyos cedidos vuelven', () => {
  const g = begin({ seed: 8 });
  const st = g.state!;
  const m = at(g);
  const bench = [...myClub(st)!.squad].filter((q) => q.position !== 'POR').sort((a, b) => a.ovr - b.ovr);
  assert.ok(g.dt.deal.list(bench[0]!.id, 'venta'));
  assert.ok(g.dt.deal.list(bench[1]!.id, 'cesion'));
  let sold = false; let lent = false;
  for (let i = 0; i < 160 && m.phase !== 'cierre'; i++) {
    m.board = Math.max(60, m.board);
    for (const b of [...m.trade.buyers]) {
      clean(dealsView(st, {}));
      if (b.playerId === bench[0]!.id && !sold) { const cash = m.money.transfers; if (!b.pushed) g.dt.deal.push(b.playerId, b.clubId); if (m.trade.buyers.includes(b)) { assert.ok(g.dt.deal.accept(b.playerId, b.clubId)); assert.ok(m.money.transfers > cash); sold = true; sound(g); } }
      else if (b.playerId === bench[1]!.id && !lent) { lent = g.dt.deal.accept(b.playerId, b.clubId); assert.equal(m.trade.loans.length, 1); sound(g); }
    }
    if (m.phase === 'despacho') g.dt.simulate(); else g.dt.next();
  }
  assert.ok(sold && lent, `vendido ${sold}, cedido ${lent}`);
  assert.equal(m.trade.loans.length, 0);
  assert.ok(m.trade.sold > 0);
  sound(g);
});
test('ventanas: verano e invierno abiertas, el resto solo libres', () => {
  const g = begin();
  const m = at(g);
  const states: string[] = [];
  let free = false;
  for (let i = 0; i < 150 && m.phase !== 'cierre'; i++) {
    m.board = Math.max(60, m.board);
    const w = windowOf(g.state!);
    const s = w.open ? w.which : 'cerrado';
    if (states.at(-1) !== s) states.push(s);
    clean(tradeHead(g.state!));
    if (!w.open && !free) { assert.ok(!g.dt.deal.open(target(g), 'compra')); const q = m.trade.free.find((x) => interestOf(g.state!, { q: x, club: null }) > 0)!; assert.ok(g.dt.deal.open(q.id, 'libre')); const b = m.trade.bids[0]!; m.money.transfers += b.fee; m.money.room += b.wage * 2; assert.ok(g.dt.deal.wage(q.id, b.wage * 1.3, 2)); free = myClub(g.state!)!.squad.some((x) => x.id === q.id); assert.ok(free); }
    if (m.phase === 'despacho') g.dt.simulate(); else g.dt.next();
  }
  assert.deepEqual(states, ['verano', 'cerrado', 'invierno', 'cerrado']);
});
test('buscador y ojeadores: filtran bien, tardan, y enseñan el techo', () => {
  const g = begin();
  const st = g.state!;
  const m = at(g);
  const f = { ...newFilter(), line: 'DEF' as const, age: '21' as const, shown: 20 };
  const v = searchView(st, f);
  assert.ok(v.rows.length > 5 && v.rows.every((r) => r.age <= 21 && ['DFC', 'LI', 'LD'].includes(r.position)));
  assert.equal(searchView(st, { ...newFilter(), text: 'zzzz' }).total, 0);
  assert.ok(searchView(st, { ...newFilter(), text: v.rows[0]!.name, afford: false }).rows.some((r) => r.id === v.rows[0]!.id));
  assert.ok(searchView(st, { ...newFilter(), league: 'libres', afford: false }).rows.every((r) => !r.club));
  clean(v);
  assert.ok(g.dt.deal.scout('mundo', 'todas', 'promesa'));
  assert.ok(!g.dt.deal.scout('marte', 'todas', 'promesa'));
  for (let i = 0; i < 14 && !m.trade.reports.length; i++) { g.dt.simulate(); g.dt.next(); }
  const s = scoutsView(st, { region: 'mundo', line: 'todas', profile: 'promesa' });
  clean(s);
  assert.ok(s.reports[0]!.rows.length >= 3 && s.reports[0]!.rows.every((r) => r.potential !== null && r.age <= 22));
  m.money.transfers += 1e7;
  const kids = m.academy.kids.length;
  assert.ok(g.dt.deal.scout('ES', 'todas', 'juvenil'));
  for (let i = 0; i < 14 && m.trade.reports.length < 2; i++) { g.dt.simulate(); g.dt.next(); }
  assert.ok(m.academy.kids.length > kids);
});
test('cantera: aprenden, suben, se amplía, y cada verano llega otra hornada', () => {
  const g = begin({ seed: 21 });
  const st = g.state!;
  const m = at(g);
  assert.ok(m.academy.kids.length >= 6);
  clean(academyView(st));
  const kid = m.academy.kids[0]!;
  const others = new Map(m.academy.kids.slice(1).map((k) => [k.id, k.ovr]));
  assert.ok(g.dt.deal.raise(kid.id));
  assert.ok(m.deals[kid.id] && myClub(st)!.squad.some((q) => q.id === kid.id));
  const { level } = m.academy;
  m.money.transfers += 5e7;
  assert.ok(g.dt.deal.build());
  assert.equal(m.academy.level, level + 1);
  assert.ok(!g.dt.deal.build(), 'una obra por curso');
  const first = new Set(m.academy.kids.map((k) => k.id));
  for (let i = 0; i < 150 && m.phase !== 'cierre'; i++) { m.board = Math.max(60, m.board); if (m.phase === 'despacho') g.dt.simulate(); else g.dt.next(); }
  assert.ok(m.academy.kids.some((k) => (others.get(k.id) ?? 99) < k.ovr), 'mejoran');
  assert.ok(m.academy.kids.some((k) => !first.has(k.id)), 'llega gente');
  sound(g);
});
test('seis cursos seguidos con mercado: nadie se duplica, nadie se queda sin gente y las ligas no se inflan', () => {
  const g = begin({ seed: 4 });
  const st = g.state!;
  const m = at(g);
  const mean = () => { const c = benches(st); return c.reduce((n, x) => n + x.ovr, 0) / c.length; };
  const start = mean();
  const goals = new Set<string>();
  for (let y = 0, i = 0; y < 6 && i < 1200; i++) {
    m.board = Math.max(60, m.board);
    if (m.phase === 'cierre') { y++; sound(g); }
    for (const x of m.goals) { goals.add(x.id); clean(goalText(x)); }
    for (const n of m.notes.slice(0, 5)) clean(noteText(st, n));
    for (const b of [...m.trade.buyers]) if (i % 3 === 0) g.dt.deal.accept(b.playerId, b.clubId);
    if (m.phase === 'despacho' && m.clubId) g.dt.simulate(); else g.dt.next();
  }
  assert.ok(Math.abs(mean() - start) < 4, `nivel medio ${start} → ${mean()}`);
  assert.ok(m.clubId);
  assert.ok(['ventas', 'estrella', 'subir'].filter((id) => goals.has(id)).length >= 1);
  assert.ok(JSON.stringify(st).length < 3_500_000);
});
test('una partida de la primera fase recibe mercado y cantera', () => {
  const g = begin();
  const raw = JSON.parse(JSON.stringify(g.state));
  for (const k of ['press', 'trade', 'academy', 'plan', 'shape', 'staff', 'hire', 'talks']) delete raw.manager[k];
  assert.ok(g.load(JSON.stringify(raw)));
  assert.ok(at(g).academy.kids.length > 0 && at(g).trade.free.length > 0);
  sound(g);
});
