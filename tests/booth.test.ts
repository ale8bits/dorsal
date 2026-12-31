import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Booth, spoken, type Call } from '../src/app/booth.ts';
import { CALLS } from '../src/data/commentary.ts';
import { stepMatch } from '../src/engine/match/step.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { sheet } from './team.ts';

/** Un partido entero narrado: cada frase ocupa lo que se tarda en decirla y no se corta. */
function narrate(seed: number): { at: number; call: Call }[] {
  const m = createMatch({ id: 'x', competitionId: 'x', seed, home: sheet('L', 82), away: sheet('V', 78), userId: null, halfSeconds: 90 });
  const booth = new Booth(m, { local: 'Real Madrid', visitante: 'Barcelona' });
  const out: { at: number; call: Call }[] = [];
  let free = 0;
  for (let t = 0; t < 60 * 400 && m.phase !== 'final'; t++) {
    stepMatch(m);
    if (t % 6) continue;
    booth.watch(m, 0.1);
    if (t / 60 < free) continue;
    const call = booth.next();
    if (call) { out.push({ at: t / 60, call }); free = t / 60 + call.text.length / 14 + 0.3; }
  }
  booth.watch(m, 0.1);
  const end = booth.next();
  if (end) out.push({ at: 999, call: end });
  return out;
}
test('un partido narrado: empieza, acaba, canta los goles y no se queda mudo ni sin parar', () => {
  const kinds = new Set<string>();
  for (const seed of [3, 8, 21]) {
    const said = narrate(seed);
    if (process.env.VER) for (const s of said) console.log(s.at.toFixed(1), s.call.id, '·', s.call.text);
    assert.equal(said[0]!.call.id, 'inicio');
    assert.match(said.at(-1)!.call.id, /^final/);
    assert.ok(said.length >= 12 && said.length <= 90, `${said.length} frases`);
    for (const { call } of said) {
      kinds.add(call.id);
      assert.ok(!/undefined|\{|\}|NaN| ,|\.\./.test(call.text), call.text);
      assert.ok(call.text.length < 110, `demasiado larga: ${call.text}`);
    }
    for (let i = 1; i < said.length; i++) assert.notEqual(said[i]!.call.text, said[i - 1]!.call.text, 'no se repite seguida');
  }
  for (const id of ['parada', 'toca', 'descanso']) assert.ok(kinds.has(id), id);
});
test('los nombres se dicen como los diría una persona', () => {
  assert.equal(spoken('Kylian Mbappé'), 'Embapé');
  assert.equal(spoken('Frenkie de Jong'), 'de Jong');
  assert.equal(spoken('Pedri'), 'Pedri');
  assert.equal(spoken('Marc-André ter Stegen'), 'ter Stegen');
  assert.equal(spoken('Ángel Di María'), 'Di María');
  assert.equal(spoken('Vinícius Júnior'), 'Vinícius');
  for (const list of Object.values(CALLS)) assert.equal(new Set(list).size, list.length);
});
