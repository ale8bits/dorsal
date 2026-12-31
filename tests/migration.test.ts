import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { overall } from '../src/engine/career/rating.ts';
import { ageAt } from '../src/engine/core/calendar.ts';
import { loadCareer, serializeCareer } from '../src/persistence/migrations.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { hydrateCareer } from '../src/engine/career/hydrate.ts';
import { clubOf } from '../src/engine/career/world.ts';
import type { CareerState } from '../src/types/index.ts';

/** El estado inicial sale del propio código v5, no de una copia escrita a mano. */
const html = readFileSync(new URL('../reference/ballszn-fc-v5.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('function createInitialState'), html.indexOf('let state = loadState()'));
const v5Text: string = runInNewContext(`${source}; JSON.stringify(createInitialState("DC", 777))`);

type V5 = { round: number; player: Record<string, unknown>; clubs: Record<string, unknown>[] } & Record<string, unknown>;
const v5 = (edit: (s: V5) => void = () => {}): string => { const s = JSON.parse(v5Text) as V5; edit(s); return JSON.stringify(s); };
function load(text: string): { state: CareerState; warnings: string[]; migratedFrom: number | null } {
  const result = loadCareer(text);
  assert.ok(result.ok, JSON.stringify(result));
  return result;
}

test('una partida v5 real conserva lo ganado por el jugador', () => {
  const { state, migratedFrom } = load(v5((s) => {
    s.round = 12;
    Object.assign(s.player, { ovr: 74, goals: 9, assists: 2, bank: 180, sponsor: 20, clubId: 'betis', tactic: 'Ofensiva', jersey: 9, stamina: 40 });
    Object.assign(s.clubs[1]!, { g: 5, e: 2, p: 1, pj: 8, pts: 17 });
  }));
  assert.equal(migratedFrom, 5);
  assert.equal(state.schemaVersion, 6);
  assert.equal(state.seed, 777);
  const { player } = state;
  assert.equal(overall(player.attributes, player.archetype), 74);
  assert.deepEqual(
    [player.archetype, player.clubId, player.bank, player.sponsors[0]!.pay, player.jersey, player.energy],
    ['DC', 'betis', 180_000, 20_000, 9, 40],
  );
  assert.deepEqual([player.career.goals, player.career.assists, player.career.appearances], [9, 2, 11]);
  assert.equal(state.clubs.find((c) => c.id === 'betis')!.mentality, 'ofensiva');
  assert.ok(state.needsHydration);
  hydrateCareer(state, CATALOG);
  assert.equal(state.needsHydration, false);
  assert.equal(overall(state.player.attributes, state.player.archetype), 74);
  assert.equal(clubOf(state, 'betis').squad.length, 20);
  assert.equal(state.phase, 'semana');
});

test('la edad se deduce de las jornadas y nunca obliga a retirarse', () => {
  const ageAtRound = (round: number) => { const { state } = load(v5((s) => { s.round = round; })); return ageAt(state.player.birth, state.date); };
  assert.deepEqual([1, 38, 39, 77, 5000].map(ageAtRound), [18, 18, 19, 20, 33]);
});

test('migrar y volver a cargar no cambia nada (ida y vuelta)', () => {
  const { state } = load(v5());
  const again = load(serializeCareer(state));
  assert.deepEqual(again.state, state);
  assert.equal(again.migratedFrom, null);
});

test('valores imposibles se acotan; no aparecen NaN ni null inesperados', () => {
  const { state, warnings } = load(v5((s) => {
    Object.assign(s.player, { ovr: 9999, bank: -50, jersey: 'x', morale: null, clubId: 'fantasma', releaseClause: 'mucho', archetype: 'constructor' });
    s.round = -3;
  }));
  const { player } = state;
  assert.equal(overall(player.attributes, player.archetype), 99);
  assert.deepEqual([player.bank, player.jersey, player.morale, player.clubId], [0, 4, 75, 'pec']);
  assert.ok(Number.isSafeInteger(state.contract.releaseClause));
  assert.ok(warnings.some((w) => w.includes('fantasma')));
});

test('lesión de v5: se traduce, y una desconocida no bloquea al jugador', () => {
  const injured = (injury: unknown) => load(v5((s) => { s.player.injury = injury; })).state.player.injury;
  assert.partialDeepStrictEqual(injured({ name: 'Rotura fibrilar', remaining: 3 }), { type: 'rotura-fibrilar', matchdaysLeft: 3 });
  assert.equal(injured({ name: '???', remaining: 3 }), null);
});

test('un save ilegible se rechaza con motivo, nunca se sustituye por una partida nueva', () => {
  const reason = (text: string) => { const r = loadCareer(text); return r.ok ? 'ok' : r.reason; };
  assert.equal(reason('{roto'), 'json-invalido');
  assert.equal(reason('[]'), 'formato-desconocido');
  assert.equal(reason('{"hola":1}'), 'formato-desconocido');
  assert.equal(reason('{"schemaVersion":99}'), 'version-futura');
  assert.equal(reason('{"schemaVersion":3}'), 'formato-desconocido');
  assert.equal(reason('{"schemaVersion":6,"player":{}}'), 'datos-corruptos');
  assert.equal(reason(v5((s) => { s.clubs = []; })), 'datos-corruptos');
});
