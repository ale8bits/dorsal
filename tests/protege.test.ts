import assert from 'node:assert/strict';
import test from 'node:test';
import { BONDS } from '../src/config/bonds.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { ECHO_EVENTS } from '../src/data/echoes.ts';
import { PROTEGE_EVENTS } from '../src/data/protege.ts';
import { applyEffects } from '../src/engine/career/drama.ts';
import { advance } from '../src/engine/career/matchday.ts';
import { memoryOf } from '../src/engine/career/memory.ts';
import { growProtege, protegeCall } from '../src/engine/career/protege.ts';
import { ageClubs, startSeason } from '../src/engine/career/season.ts';
import { storyOf } from '../src/engine/career/story.ts';
import { createCareer } from '../src/engine/career/world.ts';
import type { CareerState } from '../src/types/index.ts';

function veteran(seed: number): CareerState {
  const st = createCareer(CATALOG, { name: 'Leo', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed, clubId: 'rmadrid', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st); advance(st);
  return st;
}
/** Vive la historia entera eligiendo siempre el consejo que más (o menos) confianza da. */
function live(seed: number, kind: boolean): { st: CareerState; seen: string[] } {
  const st = veteran(seed);
  assert.equal(protegeCall(st, null), null);
  st.player.birth.year -= 14; st.player.career.appearances = 200; storyOf(st).nemesis.clubId = 'barca';
  const seen: string[] = [];
  for (let year = 0; year < 5; year++) {
    for (let i = 0; i < 25; i++) {
      memoryOf(st).turn++;
      const c = protegeCall(st, null);
      if (!c) continue;
      seen.push(c.id);
      const e = PROTEGE_EVENTS.find((x) => x.id === c.id);
      assert.ok(e, c.id);
      const best = [...e.options].sort((a, b) => ((b.effects.mentor?.bond ?? 0) - (a.effects.mentor?.bond ?? 0)) * (kind ? 1 : -1))[0]!;
      applyEffects(st, best.effects);
    }
    st.date.year++; st.season.year++;
    ageClubs(st);
    growProtege(st);
  }
  return { st, seen };
}
test('con buen trato debuta contigo; con mal trato se va con tu rival', () => {
  let [with_, rival] = [0, 0];
  for (let seed = 1; seed <= 6; seed++) {
    const good = live(seed, true);
    assert.equal(good.seen[0], 'juvenil-conoce');
    assert.ok(good.seen.includes('juvenil-debut'));
    assert.ok(new Set(good.seen).size === good.seen.length, 'no se repite nada');
    if (good.st.protege!.state === 'contigo') { with_++; assert.ok(good.st.clubs.find((c) => c.id === 'rmadrid')!.squad.some((q) => q.id === good.st.protege!.id)); }
    const st = live(seed, false).st;
    if (st.protege!.state === 'rival') { rival++; assert.ok(st.clubs.find((c) => c.id === storyOf(st).nemesis.clubId || c.id === st.protege!.clubId)); }
    assert.ok(good.st.protege!.ovr <= good.st.protege!.potential);
  }
  assert.ok(with_ >= 5, `${with_}`);
  assert.ok(rival >= 3, `${rival}`);
});
test('todas las situaciones tienen texto y nadie se queda sin plantilla', () => {
  for (const id of BONDS.protege.daily) assert.ok(PROTEGE_EVENTS.some((e) => e.id === id), id);
  assert.equal(new Set([...PROTEGE_EVENTS, ...ECHO_EVENTS].map((e) => e.id)).size, PROTEGE_EVENTS.length + ECHO_EVENTS.length);
  const { st } = live(9, true);
  const plain = veteran(9);
  st.clubs.forEach((c, i) => assert.equal(c.squad.length, plain.clubs[i]!.squad.length));
  assert.doesNotThrow(() => JSON.stringify(st));
});
