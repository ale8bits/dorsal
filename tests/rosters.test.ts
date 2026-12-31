import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATALOG } from '../src/data/catalog.ts';
import { buildClubs } from '../src/engine/career/world.ts';

test('todo equipo tiene 20 fichas, portero, entrenador y dorsales sin repetir; los clubes grandes, plantilla real', () => {
  for (const club of buildClubs(CATALOG, 1, 2026, false)) {
    const size = 20 + (CATALOG.extras?.[club.id]?.length ?? 0);
    assert.equal(club.squad.length, size, club.id);
    assert.ok(club.squad.some((p) => p.position === 'POR'), `${club.id} sin portero`);
    assert.ok(club.coachName.trim(), `${club.id} sin entrenador`);
    assert.equal(new Set(club.squad.map((p) => p.jersey)).size, size, `${club.id} repite dorsal`);
    for (const p of club.squad) assert.ok(p.ovr >= 50 && p.ovr <= 97 && p.potential >= p.ovr && 2026 - p.birth.year >= 15 && 2026 - p.birth.year <= 45, `${club.id}: ${p.name}`);
    if (club.tier <= 2 && club.competitionId !== 'seleccion') assert.ok(CATALOG.rosters[club.id]!.players.length >= 18, `${club.id} incompleto`);
  }
});
test('con nombres ficticios no aparece ningún jugador real', () => {
  const real = new Set(Object.values(CATALOG.rosters).flatMap((r) => r.players.map((p) => p.name)));
  const madrid = buildClubs(CATALOG, 1, 2026, true).find((c) => c.id === 'rmadrid')!;
  assert.ok(madrid.squad.every((p) => !real.has(p.name)));
  assert.notEqual(madrid.identity.name, 'Real Madrid');
});
