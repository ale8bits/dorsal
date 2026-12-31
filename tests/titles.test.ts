import assert from 'node:assert/strict';
import { test } from 'node:test';
import { galaScript } from '../src/app/gala.ts';
import { titleOf, titleScript } from '../src/app/titles.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { TITLES } from '../src/data/titles.ts';
import { startSeason } from '../src/engine/career/season.ts';
import { openAcademy } from '../src/engine/career/academy.ts';
import { clubOf, createCareer } from '../src/engine/career/world.ts';
import type { CareerState, Moment, TitleId } from '../src/types/index.ts';

const career = (clubId = 'betis'): CareerState => {
  const st = createCareer(CATALOG, { name: 'Leo Prueba', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 9, seed: 6, clubId, aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } });
  startSeason(st);
  return st;
};
const script = (st: CareerState, competitionId: string, clubId: string) => {
  const m: Moment = { type: 'campeon', competitionId, clubId, year: st.season.year + 1 };
  st.story!.moments = [m];
  return { id: titleOf(st, m), beats: titleScript(st)! };
};
const CASES: [string, string, TitleId][] = [
  ['juvenil', 'barrio-norte', 'juvenil'], ['copa', 'barrio-norte', 'copa-juvenil'], ['laliga', 'betis', 'liga'], ['premier', 'liverpool', 'liga'], ['segunda', 'zaragoza', 'segunda'], ['copa', 'betis', 'copa'],
  ['europa', 'barca', 'europa'], ['libertadores', 'flamengo', 'libertadores'], ['uel', 'betis', 'uel'], ['uecl', 'betis', 'uecl'], ['clubes', 'rmadrid', 'clubes'], ['mundial', 'nat-es', 'mundial'], ['continental', 'nat-es', 'continental'],
];

test('cada título tiene su celebración, sin huecos por rellenar', () => {
  const st = career();
  const seen = new Set<string>();
  for (const [competition, club, expected] of CASES) {
    const { id, beats } = script(st, competition, club);
    assert.equal(id, expected);
    seen.add(id);
    assert.ok(beats.length >= 5, `${id}: ${beats.length}`);
    assert.ok(beats.every((b) => b.who && b.text && !/[{}]|undefined|NaN/.test(b.who + b.text + b.heading)), JSON.stringify(beats.map((b) => b.text)));
    assert.equal(beats[0]!.holder, 'nadie');
    assert.ok(beats.some((b) => b.holder === 'yo' && b.cheer === 'ovacion'), `${id}: tú también la levantas`);
    assert.equal(beats.at(-1)!.replies!.length, 3);
    assert.equal(new Set(beats[0]!.team.map((m) => m.jersey)).size, beats[0]!.team.length, 'sin dorsales repetidos');
    assert.equal(beats[0]!.shot, club === 'barrio-norte' ? 'barrio' : 'cesped');
  }
  assert.equal(seen.size, Object.keys(TITLES).length - 1, 'todas menos la del filial, que va aparte');
});

test('el filial celebra en su campo, con el DT del primer equipo y sin autobús', () => {
  const st = career();
  const own = openAcademy(st, clubOf(st, 'betis'));
  for (const competition of [own.competitionId, 'copa']) {
    const { id, beats } = script(st, competition, own.id);
    assert.equal(id, 'filial');
    assert.ok(beats.every((b) => b.shot === 'campo' && !/[{}]|undefined|NaN/.test(b.who + b.text + b.heading)));
    assert.ok(beats.some((b) => b.who.startsWith(clubOf(st, 'betis').coachName)));
    assert.equal(beats.at(-1)!.replies!.length, 3);
  }
  assert.equal(script(st, 'copa', 'betis').id, 'copa');
});

test('el capitán la alza primero y el lesionado también celebra', () => {
  const st = career();
  st.player.squadStatus = 'titular';
  assert.ok(script(st, 'laliga', 'betis').beats.some((b) => b.holder === 'capitan'));
  st.player.injury = { type: 'muscular', severity: 'moderada', cause: 'partido', matchdaysLeft: 4 } as unknown as NonNullable<CareerState['player']['injury']>;
  assert.ok(script(st, 'laliga', 'betis').beats.some((b) => /lesionado/.test(b.text)));
  st.player.squadStatus = 'capitan';
  assert.ok(!script(st, 'laliga', 'betis').beats.some((b) => b.holder === 'capitan'));
});

test('dice el resultado de la final y cuenta los títulos del curso', () => {
  const st = career();
  st.season.fixtures.push({ competitionId: 'copa', round: 9, home: 'barca', away: 'betis', score: [1, 2], penalties: null });
  const year = st.season.year + 1;
  st.honours.push({ type: 'liga', competitionId: 'laliga', clubId: 'betis', year }, { type: 'copa', competitionId: 'copa', clubId: 'betis', year }, { type: 'bota-de-oro', competitionId: 'laliga', clubId: 'betis', year });
  const { beats } = script(st, 'copa', 'betis');
  assert.match(beats[0]!.text, /2–1 ante FC Barcelona/);
  assert.ok(beats.some((b) => /Doblete/.test(b.text)));
  st.story!.moments = [{ type: 'debut', clubId: 'betis', year }];
  assert.equal(titleScript(st), null);
  assert.equal(galaScript(st), null);
});
