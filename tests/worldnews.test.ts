import assert from 'node:assert/strict';
import { test } from 'node:test';
import { worldView } from '../src/app/story.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { DRAMA_EVENTS } from '../src/data/events.ts';
import { BALANCE_CONFIG as B } from '../src/config/balance.ts';
import { acceptOffer } from '../src/engine/career/contracts.ts';
import { chooseEvent, resolveDecision } from '../src/engine/career/drama.ts';
import { advance, leaveMarket, settleMatchday } from '../src/engine/career/matchday.ts';
import { closeReview, startSeason } from '../src/engine/career/season.ts';
import { createCareer } from '../src/engine/career/world.ts';

test('el periódico cuenta lo que pasa en otros clubes, con hechos de la partida', () => {
  const seen = new Map<string, number>();
  for (const seed of [2, 7]) {
    const st = createCareer(CATALOG, { name: 'Leo Prueba', nationId: 'es', archetype: 'MC', position: 'MC', jersey: 8, seed, clubId: 'betis', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
    startSeason(st);
    for (let i = 0; i < 700 && st.season.year < 2029; i++) {
      if (st.phase === 'semana') {
        const coaches = new Map(st.clubs.map((c) => [c.id, c.coachName]));
        settleMatchday(st, null);
        const fresh = (st.story!.world ?? []).slice(0, B.story.world.perRound);
        for (const w of fresh) if (w.id === 'destituido' && coaches.get(w.clubId) === w.who) { assert.notEqual(st.clubs.find((c) => c.id === w.clubId)!.coachName, w.who); assert.notEqual(w.clubId, st.player.clubId); }
      } else if (st.phase === 'decision') { chooseEvent(st, DRAMA_EVENTS); resolveDecision(st, DRAMA_EVENTS.find((x) => x.id === st.pendingDecision!.eventId)!, 0); }
      else if (st.phase === 'fin-temporada') closeReview(st);
      else if (st.phase === 'mercado') { const o = st.offers.find((x) => !x.vetoed); if (st.mustSign && o) acceptOffer(st, o.id); assert.ok(leaveMarket(st)); }
      else advance(st);
      const world = st.story!.world ?? [];
      assert.ok(world.length <= B.story.world.limit);
      for (const w of world) seen.set(w.id, (seen.get(w.id) ?? 0) + 1);
      for (const v of worldView(st, 8)) assert.ok(v.title && !/[{}]|undefined/.test(v.title + v.text), v.title);
      const signed = world.find((w) => w.id === 'fichaje');
      if (signed && st.phase === 'semana' && st.season.cursor === 0) assert.ok(st.clubs.find((c) => c.id === signed.clubId)!.squad.some((q) => q.name === signed.who));
      const ids = st.clubs.flatMap((c) => c.squad.map((q) => q.id));
      assert.equal(new Set(ids).size, ids.length, 'nadie está en dos clubes');
    }
  }
  if (process.env.VER) console.log(seen);
  assert.ok(seen.size >= 8, [...seen.keys()].join());
});
