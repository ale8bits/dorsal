import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { clauseBounds, marketValue, releaseClause, settleClause, weeklyWage } from '../src/engine/career/market.ts';

const { clause, value } = BALANCE_CONFIG.market;
const base = { ovr: 80, potential: 85, age: 25, contractYearsLeft: 3, form: 0 };

test('valor y cláusula: euros enteros dentro de límites en todo el rango', () => {
  for (let ovr = 50; ovr <= 99; ovr++) {
    for (let age = 15; age <= 41; age++) {
      for (const years of [0, 1, 3, 5]) {
        const v = marketValue({ ovr, potential: 99, age, contractYearsLeft: years, form: -1 });
        assert.ok(Number.isSafeInteger(v) && v >= (age < 19 ? value.minorMin : value.min) && v <= value.max, `${ovr}/${age}: ${v}`);
        const { min, max } = clauseBounds(v);
        const [low, mid, high] = (['rebajada', 'estandar', 'blindada'] as const).map((p) => releaseClause(v, p));
        assert.ok(low! >= clause.floor && high! <= clause.cap);
        assert.ok(min <= low! && low! <= mid! && mid! <= high! && high! <= max, `${ovr}/${age}`);
        assert.ok([low, mid, high].every(Number.isSafeInteger));
      }
    }
  }
});

test('de niño se vale poco; un prodigio que ya rinde, no', () => {
  const kid = { potential: 88, contractYearsLeft: 3, form: 0 };
  assert.ok(marketValue({ ...kid, ovr: 54, age: 15 }) < 5_000);
  assert.ok(marketValue({ ...kid, ovr: 58, age: 16 }) < marketValue({ ...kid, ovr: 58, age: 18 }));
  assert.ok(marketValue({ ...kid, ovr: 78, age: 16 }) > 5_000_000);
});

test('el valor sube con el OVR, el contrato y la forma, y baja en el ocaso', () => {
  for (let ovr = 51; ovr <= 95; ovr++) {
    assert.ok(marketValue({ ...base, potential: 0, ovr }) > marketValue({ ...base, potential: 0, ovr: ovr - 1 }));
  }
  assert.ok(marketValue({ ...base, contractYearsLeft: 5 }) > marketValue({ ...base, contractYearsLeft: 1 }));
  assert.ok(marketValue({ ...base, form: 1 }) > marketValue({ ...base, form: -1 }));
  for (let age = 29; age <= 41; age++) {
    assert.ok(marketValue({ ...base, age }) < marketValue({ ...base, age: age - 1 }), `edad ${age}`);
  }
});

test('rebajar la cláusula cuesta sueldo y blindarla lo sube', () => {
  const v = marketValue(base);
  assert.ok(weeklyWage(v, 'rebajada') < weeklyWage(v, 'estandar'));
  assert.ok(weeklyWage(v, 'estandar') < weeklyWage(v, 'blindada'));
});

test('el pago de la cláusula cuadra al euro y nunca deja al jugador en negativo', () => {
  assert.deepEqual(settleClause({ clause: 100, ownFunds: 30, backing: 80 }), { ok: true, paidByPlayer: 20, paidByBacker: 80 });
  assert.deepEqual(settleClause({ clause: 100, ownFunds: 30, backing: 500 }), { ok: true, paidByPlayer: 0, paidByBacker: 100 });
  assert.deepEqual(settleClause({ clause: 100, ownFunds: 30, backing: 60 }), { ok: false, shortfall: 10 });
  assert.throws(() => settleClause({ clause: 100, ownFunds: -1, backing: 0 }), RangeError);
  assert.throws(() => settleClause({ clause: 100, ownFunds: NaN, backing: 0 }), RangeError);
});
