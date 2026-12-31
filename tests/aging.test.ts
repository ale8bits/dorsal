import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ageOneSeason } from '../src/engine/career/aging.ts';
import { attributesForOverall, overall } from '../src/engine/career/rating.ts';
import { addWeeks, ageAt, canRetire, mustRetire, stageFor } from '../src/engine/core/calendar.ts';
import { streamRng } from '../src/engine/core/rng.ts';
import type { Archetype, Attributes } from '../src/types/index.ts';

const ARCHETYPES: Archetype[] = ['DFC', 'MCD', 'MC', 'EXT', 'DC', 'POR'];
const SEEDS = Array.from({ length: 25 }, (_, i) => i + 1);

/** De los 15 al retiro obligatorio. Devuelve atributos por edad. */
function career(archetype: Archetype, seed: number, potential = 91, physicalCare = 60, minutesShare = 0.75) {
  const byAge = new Map<number, Attributes>();
  let attributes = attributesForOverall(archetype, 54);
  let age = 15;
  for (; !mustRetire(age); age++) {
    byAge.set(age, attributes);
    attributes = ageOneSeason({ attributes, archetype, potential, age, minutesShare, physicalCare }, streamRng(seed, 'career', age));
  }
  return { byAge, retiredAt: age, ovr: (a: number) => overall(byAge.get(a)!, archetype) };
}

test('attributesForOverall clava cualquier OVR en cualquier arquetipo', () => {
  for (const archetype of ARCHETYPES) {
    for (let target = 50; target <= 99; target++) assert.equal(overall(attributesForOverall(archetype, target), archetype), target);
  }
});

test('toda carrera termina, con atributos 1–99 y pico entre 24 y 33 cerca del potencial', () => {
  for (const archetype of ARCHETYPES) for (const seed of SEEDS) {
    const { byAge, retiredAt, ovr } = career(archetype, seed);
    assert.equal(retiredAt, 41);
    for (const attrs of byAge.values()) assert.ok(Object.values(attrs).every((v) => v >= 1 && v <= 99));
    const ages = [...byAge.keys()];
    const peak = Math.max(...ages.map(ovr));
    const peakAge = ages.find((a) => ovr(a) === peak)!;
    assert.ok(peakAge >= 24 && peakAge <= 33, `${archetype}/${seed}: pico a los ${peakAge}`);
    assert.ok(peak >= 84 && peak <= 93, `${archetype}/${seed}: pico ${peak}`);
  }
});

test('ocaso: ritmo y resistencia caen cada año; pase y faltas no empeoran hasta los 36', () => {
  for (const archetype of ARCHETYPES) for (const seed of SEEDS) {
    const { byAge, ovr } = career(archetype, seed);
    for (let age = 34; age <= 40; age++) {
      const [now, before] = [byAge.get(age)!, byAge.get(age - 1)!];
      assert.ok(now.pace < before.pace && now.stamina < before.stamina);
    }
    const [at33, at36] = [byAge.get(33)!, byAge.get(36)!];
    for (const key of ['passing', 'vision', 'positioning', 'setPieces'] as const) assert.ok(at36[key] >= at33[key]);
    assert.ok(ovr(38) < ovr(33), `${archetype}/${seed}: el oficio compensa, pero no detiene el declive`);
  }
});

test('cuidar el físico frena el declive y jugar minutos acelera el crecimiento', () => {
  for (const archetype of ARCHETYPES) {
    assert.ok(career(archetype, 1, 91, 100).byAge.get(37)!.pace > career(archetype, 1, 91, 0).byAge.get(37)!.pace + 5);
    assert.ok(career(archetype, 1, 91, 60, 1).ovr(20) > career(archetype, 1, 91, 60, 0).ovr(20));
  }
});

test('más potencial nunca da un pico menor', () => {
  const peak = (potential: number) => { const c = career('DC', 3, potential); return Math.max(...[...c.byAge.keys()].map(c.ovr)); };
  assert.ok(peak(78) < peak(86) && peak(86) < peak(95));
});

test('misma semilla, misma carrera; otra semilla, otra', () => {
  assert.deepEqual(career('MC', 9).byAge, career('MC', 9).byAge);
  assert.notDeepEqual(career('MC', 9).byAge, career('MC', 10).byAge);
});

test('las etapas solo avanzan y el retiro respeta los límites de edad', () => {
  const seen = Array.from({ length: 27 }, (_, i) => stageFor(15 + i, false));
  assert.deepEqual([...new Set(seen)], ['barrio', 'escaparate', 'consolidacion', 'elite', 'ocaso']);
  assert.equal(seen.lastIndexOf('elite') + 1, seen.indexOf('ocaso'));
  assert.equal(stageFor(34, true), 'epilogo');
  assert.deepEqual([canRetire(32), canRetire(33), mustRetire(40), mustRetire(41)], [false, true, false, true]);
});

test('calendario: cambia de año y cumple años en su semana', () => {
  assert.deepEqual(addWeeks({ year: 2026, week: 52 }, 1), { year: 2027, week: 1 });
  assert.deepEqual(addWeeks({ year: 2026, week: 32 }, 104), { year: 2028, week: 32 });
  assert.equal(ageAt({ year: 2008, week: 10 }, { year: 2026, week: 9 }), 17);
  assert.equal(ageAt({ year: 2008, week: 10 }, { year: 2026, week: 10 }), 18);
});
