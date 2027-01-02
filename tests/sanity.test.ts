import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crashReport, worthTelling } from '../src/main/crash.ts';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { LOCAL_NAMES } from '../src/config/localnames.ts';
import { VERSION } from '../src/config/version.ts';
import { anyName } from '../src/app/origin.ts';
import { CATALOG } from '../src/data/catalog.ts';
import { DRAMA_EVENTS } from '../src/data/events.ts';
import { resolveDecision } from '../src/engine/career/drama.ts';
import { marketValue, payValue } from '../src/engine/career/market.ts';
import { ageClubs } from '../src/engine/career/season.ts';
import { publish, socialOf } from '../src/engine/career/social.ts';
import { clubOf, createCareer, isNationId } from '../src/engine/career/world.ts';
import { ageAt } from '../src/engine/core/calendar.ts';

const career = (seed = 5) => createCareer(CATALOG, { name: 'Ana Ruiz', nationId: 'es', position: 'DC', archetype: 'DC', jersey: 9, seed, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 } } as never);

test('el sueldo de un veterano baja poco a poco, no se desploma con su valor de traspaso', () => {
  const star = (age: number) => ({ ovr: 89, potential: 91, age, contractYearsLeft: 1, form: 0 });
  assert.ok(payValue(star(33)) > payValue(star(28)) * 0.7);
  assert.ok(payValue(star(40)) > payValue(star(28)) * 0.3);
  assert.ok(marketValue(star(40)) < payValue(star(40)) / 3, 'el traspaso sí se hunde');
  for (let age = 30; age <= 41; age++) assert.ok(payValue(star(age)) <= payValue(star(age - 1)), `edad ${age}`);
});

test('nadie pasa del techo de seguidores, ni quien ya lo había pasado', () => {
  const st = career();
  socialOf(st).followers = 8e9;
  publish(st, 'grada');
  assert.ok(socialOf(st).followers <= BALANCE_CONFIG.social.ceiling);
});

test('lo que se cuenta al decidir no deja huecos sin rellenar', () => {
  for (const event of DRAMA_EVENTS) for (let i = 0; i < event.options.length; i++) {
    const st = career();
    st.pendingDecision = { eventId: event.id, who: 'Leo Paz', where: clubOf(st, st.player.clubId).identity.name } as never;
    const said = resolveDecision(st, event, i);
    assert.doesNotMatch(`${said} ${JSON.stringify(st.log.slice(-2))}`, /\{\w+\}|undefined/, event.id);
  }
});

test('catorce años después, cada seleccionado es el mismo que en su club y nadie mezcla países al nacer', () => {
  const st = career();
  for (let y = 0; y < 14; y++) { st.date = { ...st.date, year: st.date.year + 1 }; ageClubs(st); }
  const men = new Map(st.clubs.filter((c) => !isNationId(c.id)).flatMap((c) => c.squad.map((q) => [`${q.name}/${q.birth.year}`, q] as const)));
  const nations = st.clubs.filter((c) => isNationId(c.id));
  let same = 0;
  for (const n of nations) {
    assert.ok(n.ovr > 50 && n.ovr < 97, `${n.id} ${n.ovr}`);
    assert.equal(new Set(n.squad.map((q) => q.name)).size, n.squad.length, `repetidos en ${n.id}`);
    assert.equal(new Set(n.squad.map((q) => q.id)).size, n.squad.length, `fichas repetidas en ${n.id}`);
    for (const q of n.squad) {
      assert.ok(ageAt(q.birth, st.date) <= 38, `${q.name} ${ageAt(q.birth, st.date)}`);
      const twin = men.get(`${q.name}/${q.birth.year}`);
      if (twin) { same++; assert.equal(q.ovr, twin.ovr, q.name); }
    }
  }
  assert.ok(same > 300, `${same} con club`);
  const names = st.clubs.filter((c) => !isNationId(c.id) && c.tier !== 5).flatMap((c) => c.squad).filter((q) => q.nation);
  assert.ok(names.length > 500);
  for (const q of names) {
    const from = LOCAL_NAMES[q.nation!]!;
    assert.ok(from.firstNames.some((f) => q.name.startsWith(`${f} `)) && from.lastNames.some((l) => q.name.endsWith(` ${l}`)), `${q.name} (${q.nation})`);
  }
  const spain = st.clubs.filter((c) => c.competitionId === 'laliga').flatMap((c) => c.squad).filter((q) => q.nation);
  assert.ok(spain.filter((q) => q.nation === 'es').length > spain.length * 0.7, 'la cantera es sobre todo de casa');
});

test('quien no escribe su nombre recibe uno de su país, y el aviso de fallos no cuenta nada personal', () => {
  const name = anyName('pe', 12345);
  assert.ok(LOCAL_NAMES.pe!.firstNames.includes(name.split(' ')[0]!), name);
  const text = crashReport(new TypeError('x no existe'), 'career / semana', 'Móvil');
  assert.match(text, new RegExp(`v${VERSION}[\\s\\S]*career / semana[\\s\\S]*x no existe`));
  assert.equal(worthTelling(new Error('uno')), true);
  assert.equal(worthTelling(new Error('uno')), false, 'el mismo fallo no avisa dos veces');
  assert.equal(worthTelling('ResizeObserver loop limit exceeded'), false);
});
