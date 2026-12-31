import assert from 'node:assert/strict';
import { test } from 'node:test';
import { quickMatch, quickWorld } from '../src/app/quick.ts';
import { linkedView } from '../src/app/live.ts';
import { stepMatch } from '../src/engine/match/step.ts';
import { digest, Lockstep, type Packet } from '../src/main/lockstep.ts';
import type { MatchInput, MatchState } from '../src/types/index.ts';

/** Una red con retraso variable que entrega en orden, y dos teléfonos con el dedo encima. */
function phones(ticks: number, spoil?: (s: MatchState) => void) {
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const wire: { at: number; to: number; p: Packet }[] = [];
  let now = 0;
  const make = (i: number) => {
    const box = { m: quickMatch(quickWorld(9), { home: 'rmadrid', away: 'barca', players: 2, street: true }, 9, 60, true) };
    const last = { at: 0 };
    const sync = new Lockstep(1, i === 0, { step: (a, b) => stepMatch(box.m, a, b), save: () => JSON.stringify(box.m), load: (t) => { box.m = JSON.parse(t) as MatchState; } },
      (p) => { last.at = Math.max(last.at, now + 1 + Math.floor(rnd() * 9)); wire.push({ at: last.at, to: 1 - i, p: JSON.parse(JSON.stringify(p)) as Packet }); });
    return { box, sync, done: 0 };
  };
  const two = [make(0), make(1)] as const;
  const finger = (): MatchInput => ({ move: { x: rnd() * 2 - 1, y: rnd() * 2 - 1 }, sprint: rnd() < 0.5, shield: false, press: rnd() < 0.3, command: rnd() < 0.05 ? { type: 'pase', kind: 'raso', power: rnd() } : rnd() < 0.03 ? { type: 'tiro', power: rnd(), curl: 0 } : null });
  let stalls = 0;
  for (; two.some((x) => x.done < ticks) && now < ticks * 12; now++) {
    for (let k = 0; k < wire.length;) if (wire[k]!.at <= now) { const [w] = wire.splice(k, 1); two[w!.to as 0 | 1].sync.receive(w!.p); } else k++;
    for (const x of two) { if (x.done >= ticks) continue; if (x.sync.ready) { x.sync.advance(finger()); x.done++; if (x === two[1] && x.done === 200) spoil?.(x.box.m); } else stalls++; }
  }
  for (const w of wire) two[w.to as 0 | 1].sync.receive(w.p);
  return { two, stalls };
}

test('dos celulares con la red a trompicones juegan exactamente el mismo partido', () => {
  const { two } = phones(1500);
  assert.equal(two[0].done, 1500); assert.equal(two[1].done, 1500);
  assert.equal(JSON.stringify(two[0].box.m), JSON.stringify(two[1].box.m));
  assert.equal(two[1].sync.repairs, 0);
  assert.ok(two[0].box.m.tick > 1000);
});
test('si uno se desvía, se corrige solo', () => {
  const { two } = phones(1500, (m) => { m.ball.x += 3; m.players[4]!.pos.x -= 2; });
  assert.ok(two[1].sync.repairs >= 1);
  assert.equal(digest(JSON.stringify(two[0].box.m)), digest(JSON.stringify(two[1].box.m)));
});
test('cada uno se ve como el primer jugador', () => {
  const m = quickMatch(quickWorld(3), { home: 'rmadrid', away: 'barca', players: 2, street: false }, 3, 60, true);
  m.controlledPlayerId = 'a'; m.secondPlayerId = 'b';
  const v = linkedView(m, false);
  assert.deepEqual([v.controlledPlayerId, v.secondPlayerId, v.humans], ['b', 'a', ['visitante', 'local']]);
  assert.equal(m.controlledPlayerId, 'a');
  assert.equal(linkedView(m, true), m);
});
