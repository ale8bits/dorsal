import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCE_CONFIG as B } from '../src/config/balance.ts';

test('los pesos de OVR suman 1 en cada arquetipo', () => {
  for (const [archetype, weights] of Object.entries(B.rating.weights)) {
    const sum = Object.values(weights).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-9, `${archetype}: ${sum}`);
  }
});

test('las etapas van en orden y el retiro cae dentro del ocaso', () => {
  const ages = Object.values(B.career.stageStartAge);
  assert.deepEqual(ages, [...ages].sort((a, b) => a - b));
  assert.ok(B.career.retirement.voluntaryFromAge >= B.career.stageStartAge.ocaso);
  assert.ok(B.career.retirement.mandatoryAge > B.career.retirement.voluntaryFromAge);
});

test('las mentalidades están ordenadas de bus a ultraofensiva', () => {
  const m = B.match.mentalities;
  const order = [m.bus, m.defensiva, m.equilibrada, m.ofensiva, m.ultraofensiva];
  for (const key of ['lineHeight', 'pressing', 'risk'] as const) {
    order.slice(1).forEach((x, i) => assert.ok(x[key] > order[i]![key], key));
  }
});

test('blindar siempre cuesta más que rebajar, y las lesiones tienen rangos válidos', () => {
  const { multiplier, minMultiple, maxMultiple } = B.market.clause;
  assert.ok(minMultiple < multiplier.rebajada && multiplier.rebajada < multiplier.estandar);
  assert.ok(multiplier.estandar < multiplier.blindada && multiplier.blindada < maxMultiple);
  for (const { matchdays: [min, max] } of Object.values(B.injuries.types)) assert.ok(min >= 1 && max >= min);
});
