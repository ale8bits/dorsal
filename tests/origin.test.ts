import assert from 'node:assert/strict';
import { test } from 'node:test';
import { START_DRAFT, startSetup, startView, type StartDraft } from '../src/app/origin.ts';
import { LEGENDS, ORIGIN_TEXT } from '../src/data/origins.ts';
import { momentView } from '../src/app/story.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { standings } from '../src/engine/career/schedule.ts';
import { beginCareer } from '../src/engine/career/origin.ts';
import { clubOf, userOvr } from '../src/engine/career/world.ts';
import type { OriginId, StartWhen } from '../src/types/index.ts';
import { loadCareer } from '../src/persistence/migrations.ts';

const draft = (start: Partial<StartDraft>, more: object = {}) => ({ name: 'Leo Prueba', nationId: 'es', position: 'DC' as const, roll: 77, clubId: '', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, start: { ...START_DRAFT, ...start }, ...more });
const begin = (start: Partial<StartDraft>, more: object = {}) => beginCareer(CATALOG, startSetup(draft(start, more), 11));

test('cada historia arranca con su edad, su nivel y un club donde jugar', () => {
  for (const origin of Object.keys(ORIGIN_TEXT) as OriginId[]) {
    const v = startView(draft({ origin }));
    const st = begin({ origin });
    assert.equal(st.phase, 'semana', origin);
    assert.equal(st.origin, origin);
    assert.equal(st.date.year - st.player.birth.year, v.age, origin);
    if (v.ovr) assert.ok(Math.abs(userOvr(st) - v.ovr) <= 1, `${origin}: ${userOvr(st)} y ${v.ovr}`);
    assert.ok(st.player.potential >= userOvr(st));
    assert.equal(clubOf(st, st.player.clubId).tier === 5, origin === 'barrio');
    assert.ok(!clubOf(st, st.player.clubId).squad.some((q) => q.jersey === st.player.jersey), `${origin}: dorsal repetido`);
    assert.ok(momentView(st)!.text.length > 20 && !momentView(st)!.text.includes('{'));
    assert.ok(loadCareer(JSON.stringify(st)).ok);
  }
});

test('un futbolista real sale de su plantilla y de su selección: no hay dos', () => {
  const d = draft({ origin: 'real' }, { clubId: 'barca' });
  const v = startView(d);
  const st = beginCareer(CATALOG, startSetup(d, 3));
  assert.equal(st.player.name, v.name);
  assert.equal(st.player.clubId, 'barca');
  assert.ok(st.clubs.every((c) => c.squad.every((q) => q.name !== v.name)), 'sigue en una plantilla');
  assert.equal(clubOf(st, 'barca').squad.length, 20);
  assert.ok(st.player.bank > 1000 && st.player.reputation > 40);
});

test('empezar en enero o marzo: la liga va por ahí y tú llegas nuevo', () => {
  for (const when of ['enero', 'marzo'] as StartWhen[]) {
    const st = begin({ origin: 'cero', when });
    const played = standings(st, clubOf(st, st.player.clubId).competitionId)[0]!.played;
    assert.ok(when === 'enero' ? played >= 8 && played < 12 : played >= 12, `${when}: ${played}`);
    assert.equal(st.player.season.appearances, 0);
    assert.equal(st.player.bank, 500);
    assert.equal(st.history.length + st.honours.length, 0);
    assert.equal(st.story!.moments[0]!.type, 'bienvenida');
  }
  const real = begin({ origin: 'real', when: 'enero' }, { clubId: 'rmadrid' });
  assert.ok(real.player.season.appearances > 3);
});

test('las leyendas están completas y en países que existen', () => {
  for (const l of LEGENDS) {
    assert.ok(CATALOG.nations.some((n) => n.id === l.nationId), l.name);
    const st = begin({ origin: 'leyenda', legend: l.id });
    assert.equal(st.player.name, l.name);
    assert.equal(st.player.position, l.position);
  }
});

test('en cualquier país hay club para cualquier nivel', () => {
  for (const n of CATALOG.nations) for (const ovr of [60, 90]) {
    const v = startView(draft({ origin: 'propia', age: 24, ovr }, { nationId: n.id }));
    assert.equal(new Set(v.clubs.map((c) => c.id)).size, 3);
    if (ovr === 60) assert.equal(beginCareer(CATALOG, startSetup(draft({ origin: 'propia', age: 24, ovr }, { nationId: n.id }), 5)).phase, 'semana', n.id);
  }
});
