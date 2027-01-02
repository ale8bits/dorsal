import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Director } from '../src/app/director.ts';
import { Game } from '../src/app/game.ts';
import { START_DRAFT, startSetup } from '../src/app/origin.ts';
import { momentView } from '../src/app/story.ts';
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { clubOf } from '../src/engine/career/world.ts';
import * as flow from '../src/ui/flow.ts';
import { lifeTab } from '../src/ui/life.ts';
import * as screens from '../src/ui/screens.ts';
import { socialTab } from '../src/ui/social.ts';
import { week } from '../src/ui/week.ts';
import type { OriginId, Position } from '../src/types/index.ts';

const BROKEN = /undefined|NaN|\[object|\{\w+\}|Infinity/;
const clean = (html: string, where: string): void => {
  const text = html.replace(/<(style|script|svg)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '|');
  assert.equal(text.match(new RegExp(`.{0,60}(?:${BROKEN.source}).{0,40}`))?.[0], undefined, where);
};

/** Juega temporadas enteras como lo haría alguien: simula, decide, ve las escenas y ficha por quien lo quiera. */
function live(origin: OriginId, position: Position, nationId: string, years: number, seed: number): Game {
  const disk = new Map<string, string>();
  const memory = { read: (k: string) => disk.get(k) ?? null, write: (k: string, v: string) => { disk.set(k, v); return true; } };
  const game = new Game(memory as never);
  const films = new Director(game);
  let n = seed;
  assert.ok(game.startNew(startSetup({ name: '', nationId, position, roll: seed, clubId: '', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 }, start: { ...START_DRAFT, origin } }, seed)));
  const first = game.state!.season.year;
  for (let turn = 0; turn < 1500 && game.state!.season.year < first + years; turn++) {
    const st = game.state!;
    films.wake();
    while (films.now) { for (const b of films.now.beats) clean(`${b.text} ${b.title ?? ''} ${b.who}`, 'escena'); films.finish(); }
    if (momentView(st)) { clean(JSON.stringify(momentView(st)), 'momento'); game.dismissMoment(); if (st.phase !== 'informe') continue; }
    if (st.pendingDecision) {
      clean(flow.decision(st), st.pendingDecision.eventId);
      game.decide(n++ % 2);
      clean(game.message, 'resultado');
      continue;
    }
    if (st.phase === 'semana') {
      if (turn % 9 === 0) for (const [name, draw] of Object.entries({ week, table: screens.table, squad: screens.squad, life: lifeTab, social: socialTab, contract: screens.contract, museum: screens.history })) clean((draw as (s: typeof st) => string)(st), name);
      films.run('sim', '', () => { game.simulate(); });
    } else if (st.phase === 'mercado') {
      clean(flow.market(st), 'mercado');
      const offer = st.offers.find((o) => !o.vetoed && (st.mustSign || o.type === 'renovacion' || o.type === 'ascenso')) ?? (st.mustSign ? st.offers[0] : undefined);
      if (offer) game.accept(offer.id);
      if (st.phase === 'mercado') game.next();
      if (game.message.startsWith('Tu contrato') && st.offers[0]) game.accept(st.offers[0].id);
    } else {
      if (st.phase === 'fin-temporada') clean(flow.review(st), 'resumen');
      films.run('next', '', () => { game.next(); });
    }
    game.message = '';
  }
  const st = game.state!;
  assert.equal(st.season.year, first + years, 'la carrera avanza hasta el final');
  assert.ok(st.player.name.includes(' '), st.player.name);
  assert.ok(st.contract.weeklyWage >= 0 && st.contract.weeklyWage <= BALANCE_CONFIG.market.wage.max * 2, `sueldo ${st.contract.weeklyWage}`);
  assert.ok((st.social?.followers ?? 0) <= BALANCE_CONFIG.social.ceiling);
  for (const c of st.clubs) { assert.ok(c.squad.length >= 11 && c.squad.length < 45, `${c.id} ${c.squad.length}`); assert.ok(c.ovr > 30 && c.ovr < 99, `${c.id} ${c.ovr}`); }
  // Lo guardado se abre y es lo mismo.
  const again = new Game(memory as never);
  again.resume();
  assert.equal(again.state?.player.name, st.player.name);
  assert.equal(clubOf(again.state!, again.state!.player.clubId).id, st.player.clubId);
  return game;
}

test('una carrera de delantero desde el barrio pasa nueve temporadas sin nada roto', () => { live('barrio', 'DC', 'pe', 9, 11); });
test('una carrera de portero profesional pasa seis temporadas sin nada roto', () => { live('cero', 'POR', 'es', 6, 23); });
