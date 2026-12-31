import assert from 'node:assert/strict';
import { test } from 'node:test';
import { managerSetup, type DtDraft } from '../src/app/dt.ts';
import { Game } from '../src/app/game.ts';
import { dt } from '../src/engine/manager/core.ts';
import { credit, settleDues, tooDear } from '../src/engine/manager/papers.ts';
import * as T from '../src/engine/manager/table.ts';
import { takeJob } from '../src/engine/manager/jobs.ts';
import type { DealTerms } from '../src/types/index.ts';

const draft: DtDraft = { name: 'Vera Montes', nationId: 'es', style: 'tiki', start: 'reconocido', seed: 11, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, league: 'laliga', clubId: '', jobless: false };
/** El Barça con 20 millones, sentado con el club de Salah y dispuesto a pagar lo que pidan. */
function barcelona(cash: number): { g: Game; id: string; ask: (parts: 1 | 2 | 3) => DealTerms } {
  const g = new Game({ read: () => null, write: () => true });
  assert.ok(g.startManager(managerSetup(draft)));
  const st = g.state!;
  const barca = st.clubs.find((c) => /Barcelona$/.test(c.identity.name) && c.competitionId === 'laliga')!;
  takeJob(st, barca.id, Math.random);
  const salah = st.clubs.filter((c) => !c.id.startsWith('nat-')).flatMap((c) => c.squad).find((q) => /^Mohamed Salah$/.test(q.name))!;
  const m = dt(st);
  m.fame = 95; m.money.transfers = cash; m.money.room = 5e6;
  assert.ok(g.dt.deal.sit(salah.id, 'compra'), g.message);
  return { g, id: salah.id, ask: (parts) => { const t: DealTerms = { ...T.newTerms('compra'), parts }; t.fee = Math.round(T.askNow(st, T.bidAt(st, salah.id)!, t)!.fee * 1.05); return t; } };
}
test('con 20 millones el Barça no puede fichar a Salah si cuesta más, ni al contado ni con cuotas que no pueda pagar', () => {
  const { g, id, ask } = barcelona(2e7);
  const st = g.state!;
  const m = dt(st);
  const whole = { ...ask(1), fee: Math.max(ask(1).fee, 6e7) };
  const no = T.propose(st, id, whole, Math.random);
  assert.equal(no.how, 'sube'); assert.match(no.reason!, /No tienes tanto dinero/);
  // La primera cuota sí cabe en los 20 millones; las otras dos, no en lo que el club tendrá si ya debe otras.
  m.trade.dues = [{ name: 'Otro', amount: -1e7, left: 2 }];
  const slow = T.propose(st, id, { ...whole, parts: 3, fee: 6e7 }, Math.random);
  assert.equal(slow.how, 'sube'); assert.match(slow.reason!, /cuotas/);
  assert.equal(m.money.transfers, 2e7); assert.equal(m.trade.dues.length, 1); assert.equal(T.bidAt(st, id)!.stage, 'club');
});
test('con dinero de sobra se firma, y sale de la cuenta', () => {
  const { g, id, ask } = barcelona(5e8);
  const st = g.state!;
  const t = ask(1);
  assert.equal(T.propose(st, id, t, Math.random).how, 'trato');
  const pay = { years: 3, bonus: 0 as const, wage: Math.round(T.wageAsk(st, T.bidAt(st, id)!, { years: 3, bonus: 0 }) * 1.2) };
  // Entre medias te gastas el dinero en otro: ya no se puede firmar.
  dt(st).money.transfers = t.fee - 1;
  assert.match(T.proposePay(st, id, pay, Math.random).reason!, /Ya no te alcanza/);
  dt(st).money.transfers = t.fee;
  assert.equal(T.proposePay(st, id, pay, Math.random).how, 'trato');
  assert.equal(dt(st).money.transfers, 0);
});
test('las cuotas que ya debes gastan crédito, y en verano se cobran enteras', () => {
  const { g } = barcelona(2e7);
  const st = g.state!;
  const free = credit(st);
  assert.ok(free > 0);
  dt(st).trade.dues = [{ name: 'Otro', amount: -free, left: 2 }];
  assert.equal(credit(st), 0);
  assert.equal(tooDear(st, 2.1e7, 3), 'cuotas');
  assert.equal(tooDear(st, 1.9e7, 3), null, 'si lo tienes todo, aplazar no endeuda');
  assert.equal(settleDues(st), -free);
  assert.deepEqual(dt(st).trade.dues, [{ name: 'Otro', amount: -free, left: 1 }]);
});
