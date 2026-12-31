import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { skillsView } from '../src/app/skills.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { skillSlots, skillsOf, useSkill } from '../src/engine/career/skills.ts';
import { createCareer } from '../src/engine/career/world.ts';
import { dribbleMove } from '../src/engine/match/flair.ts';
import { shoot } from '../src/engine/match/kicks.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { stepMatch } from '../src/engine/match/step.ts';
import type { MatchState, SkillId } from '../src/types/index.ts';
import { sheet } from './team.ts';

test('aprender cuesta un punto, pide nivel y los huecos tienen tope', () => {
  const st = createCareer(CATALOG, { name: 'P', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed: 4, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  for (const k of Object.keys(st.player.attributes) as (keyof typeof st.player.attributes)[]) st.player.attributes[k] = 50;
  assert.ok(!useSkill(st, 'ruleta').ok);
  for (const k of Object.keys(st.player.attributes) as (keyof typeof st.player.attributes)[]) st.player.attributes[k] = 66;
  assert.ok(useSkill(st, 'ruleta').ok);
  assert.ok(!useSkill(st, 'rosca').ok, 'sin puntos');
  skillsOf(st).points = 3;
  for (const id of ['rosca', 'misil', 'robo']) assert.ok(useSkill(st, id).ok);
  assert.equal(skillsOf(st).on.length, skillSlots(st));
  assert.ok(!useSkill(st, 'robo').ok);
  assert.ok(useSkill(st, 'ruleta').ok && useSkill(st, 'robo').ok);
  // Salen las de tu puesto y las que ya sabías de otro.
  const ids = skillsView(st).list.map((x) => x.id);
  assert.ok(ids.length >= 8 && ids.includes('robo') && !ids.includes('muralla') && ids.includes('cabezazo'));
});

const scene = (seed: number, perks: SkillId[]): MatchState => {
  const home = sheet('L', 74);
  home.starters[9]!.id = 'user';
  const m = createMatch({ id: 'x', competitionId: 'x', seed, home, away: sheet('V', 74), userId: 'user', perks });
  const me = m.players.find((p) => p.id === 'user')!;
  const keeper = m.players.find((p) => p.side === 'visitante' && p.position === 'POR')!;
  m.players = [me, keeper];
  m.still = [];
  Object.assign(m, { phase: 'en-juego', ballOwnerId: 'user' });
  return m;
};
/** Goles en `n` tiros iguales. */
function goals(perks: SkillId[], from: number, power: number, keeperOut: number, n = 400): number {
  let total = 0;
  for (let seed = 1; seed <= n; seed++) {
    const m = scene(seed * 7919, perks);
    const [me, keeper] = m.players;
    me!.pos = { x: BALANCE_CONFIG.match.pitches.oficial.length / 2 - from, y: 4 };
    keeper!.pos = { x: BALANCE_CONFIG.match.pitches.oficial.length / 2 - keeperOut, y: 0.5 };
    Object.assign(m.ball, { x: me!.pos.x + 0.4, y: 4, z: 0 });
    shoot(m, me!, power);
    for (let i = 0; i < 180 && m.phase === 'en-juego' && !m.ballOwnerId; i++) stepMatch(m);
    if (m.phase === 'gol') total++;
  }
  return total / n;
}
test('rosca, vaselina y misil marcan más que sin ellas', () => {
  const r = { rosca: [goals([], 22, 0.6, 1), goals(['rosca'], 22, 0.6, 1)], vaselina: [goals([], 20, 0.25, 6), goals(['vaselina'], 20, 0.25, 6)], misil: [goals([], 19, 1, 1), goals(['misil'], 19, 1, 1)] };
  if (process.env.VER) console.log(JSON.stringify(r));
  for (const [name, [plain, with_]] of Object.entries(r)) { assert.ok(with_! > plain! + 0.02, `${name}: ${plain} → ${with_}`); assert.ok(with_! < 0.75, `${name} no debe ser infalible: ${with_}`); }
});
test('la ruleta mejora el regate sin asegurarlo', () => {
  const rate = (perks: SkillId[]) => {
    let ok = 0;
    for (let seed = 1; seed <= 500; seed++) {
      const m = scene(seed * 104729, perks);
      const [me, rival] = m.players;
      rival!.position = 'DFC'; rival!.skill = { ...rival!.skill, tackling: 76 };
      me!.pos = { x: 0, y: 0 }; rival!.pos = { x: 1.5, y: 0 };
      dribbleMove(m, me!, { x: 1, y: 0 }, false);
      if (m.ballOwnerId === 'user') ok++;
    }
    return ok / 500;
  };
  const [plain, better] = [rate([]), rate(['ruleta'])];
  assert.ok(better > plain + 0.08 && better < 0.96, `${plain} → ${better}`);
});
