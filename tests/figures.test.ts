import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Game } from '../src/app/game.ts';
import { START_DRAFT, startSetup, startView } from '../src/app/origin.ts';
import { honoursView } from '../src/app/views.ts';
import { momentView, nemesisView } from '../src/app/story.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { FIGURES, YOUNG_FIGURES } from '../src/data/figures.ts';
import { LEGENDS } from '../src/data/origins.ts';

const store = () => { const m = new Map<string, string>(); return { read: (k: string) => m.get(k) ?? null, write: (k: string, v: string) => { m.set(k, v); return true; }, remove: (k: string) => { m.delete(k); } }; };
const base = { name: '', nationId: 'es', position: 'DC' as const, roll: 3, clubId: '', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } };
const young = (legend: string, clubId = '') => ({ ...base, clubId, start: { ...START_DRAFT, origin: 'leyenda' as const, legend } });
const real = (clubId: string, name: string) => {
  const i = CATALOG.rosters[clubId]!.players.findIndex((p) => p.name === name);
  return { ...base, clubId, start: { ...START_DRAFT, origin: 'real' as const, real: `${clubId}-${i}` } };
};
const play = (d: ReturnType<typeof young> | ReturnType<typeof real>) => { const g = new Game(store() as never); assert.ok(g.startNew(startSetup(d as never, 7))); return g; };

test('cada leyenda tiene su ficha, y sus clubes existen', () => {
  const clubs = new Set([...CATALOG.leagues, ...Object.values(CATALOG.homes ?? {}).flat()].flatMap((l) => l.clubs).map((c) => c.id));
  for (const l of LEGENDS) assert.ok(YOUNG_FIGURES[l.id], l.id);
  for (const f of [...Object.values(FIGURES), ...Object.values(YOUNG_FIGURES)]) {
    assert.ok(f.text.length > 20 && f.rival !== f.name, f.name);
    for (const v of [f.charisma, f.care, ...Object.values(f.relations), f.caps, f.scored, ...Object.values(f.stats)]) assert.ok(Number.isFinite(v), f.name);
    for (const h of f.honours) { assert.ok(h.year > 1950 && h.year <= 2026, `${f.name} ${h.year}`); if (h.clubId) assert.ok(clubs.has(h.clubId) || CATALOG.rosters[h.clubId], `${f.name}: ${h.clubId}`); }
  }
});
test('los de hoy se pueden elegir en su club', () => {
  const missing = Object.keys(FIGURES).filter((n) => !Object.entries(CATALOG.rosters).some(([id, r]) => !id.startsWith('nat-') && r.players.some((p) => p.name === n)));
  assert.deepEqual(missing, []);
});
test('Messi joven: su rival es Cristiano, trae lo ganado y el Messi de hoy no está', () => {
  const g = play(young('Lionel Messi', 'barca'));
  const st = g.state!;
  assert.equal(st.player.name, 'Lionel Messi');
  assert.equal(nemesisView(st)!.name, 'Cristiano Ronaldo');
  assert.ok(Math.abs(nemesisView(st)!.age - 20) <= 1);
  assert.equal(st.clubs.flatMap((c) => c.squad).filter((q) => ['Lionel Messi', 'Cristiano Ronaldo'].includes(q.name)).length, 1, 'solo el rival, sin dobles');
  const mine = honoursView(st).map((h) => h.name);
  assert.ok(mine.some((n) => n.includes('Champions')) && mine.length === 3, mine.join());
  assert.equal(st.player.charisma, 36);
  assert.equal(st.memory!.mentor!.name, 'Ronaldinho');
  assert.ok(st.memory!.friend);
});
test('Mbappé de hoy: Haaland de verdad, en el City, y ningún logro llueve al empezar', () => {
  const g = play(real('rmadrid', 'Kylian Mbappé'));
  const st = g.state!;
  const n = nemesisView(st)!;
  assert.equal(n.name, 'Erling Haaland'); assert.equal(n.club.id, 'mancity');
  assert.deepEqual(st.clubs.flatMap((c) => c.squad.map((q) => ({ c: c.id, n: q.name }))).filter((q) => q.n === 'Erling Haaland').map((q) => q.c).filter((c) => !c.startsWith('nat-')), ['mancity']);
  assert.ok(!honoursView(st).some((h) => /undefined/.test(h.name + h.club)));
  assert.ok(st.honours.some((h) => h.competitionId === 'mundial'));
  assert.ok(momentView(st)?.text.length);
  for (let i = 0; i < 6; i++) { if (st.phase === 'semana') g.simulate(); g.next?.(); }
  assert.ok((st.lastReport?.notes ?? []).filter((x) => x.includes('🏅')).length <= 2);
});
test('un futbolista real sin ficha también tiene rival y amigo con nombre', () => {
  const p = CATALOG.rosters.sevilla!.players.find((q) => !FIGURES[q.name] && q.birth.year < 2004)!;
  const g = play(real('sevilla', p.name));
  const n = nemesisView(g.state!)!;
  assert.ok(Object.values(CATALOG.rosters).some((r) => r.players.some((q) => q.name === n.name)), n.name);
  assert.ok(g.state!.memory!.friend);
});
test('la ficha se enseña antes de empezar', () => {
  const v = startView(young('Ronaldo Nazário') as never);
  assert.equal(v.profile!.rival, 'Romário');
  assert.ok(v.profile!.cups.includes('Mundial'));
  assert.ok(!/undefined|NaN/.test(JSON.stringify(LEGENDS.map((l) => startView(young(l.id) as never).profile))));
});
