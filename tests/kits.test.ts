import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchVisuals } from '../src/app/views.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { createCareer } from '../src/engine/career/world.ts';
import type { KitColors, MatchState } from '../src/types/index.ts';

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const visible = (k: KitColors) => k.pattern === 'liso' ? [k.primary] : [k.primary, k.secondary];

test('en cualquier cruce las camisetas no comparten ningún color visible', () => {
  const st = createCareer(CATALOG, { name: 'X', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed: 1, clubId: 'la-loma', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  for (const h of st.clubs) for (const a of st.clubs) {
    if (h === a) continue;
    const { local, visitante } = matchVisuals(st, { seed: 1, competitionId: 'x', players: [], teams: { local: { clubId: h.id, bench: [], replaced: [] }, visitante: { clubId: a.id, bench: [], replaced: [] } }, pitch: { boundary: 'lineas' } } as unknown as MatchState).kits;
    for (const x of visible(local)) for (const y of visible(visitante)) {
      const gap = rgb(x).reduce((n, v, i) => n + Math.abs(v - rgb(y)[i]!), 0);
      assert.ok(gap > 180, `${h.id} ${x} contra ${a.id} ${y}: ${gap}`);
    }
  }
});
