import type { Choice, DramaEffects, SceneBeat, Tag } from '../types/index.ts';
import type { Effect } from '../config/press.ts';
import { applyEffect } from '../engine/manager/events.ts';
import type { AttributeKey, CareerState, SquadPlayer } from '../types/index.ts';
import type { Game } from './game.ts';
import { dt, myClub } from '../engine/manager/core.ts';
import { shapeOf } from '../engine/manager/lineup.ts';
import { pickBy, plus, type Scene, type Stage } from './stage.ts';
import { effectList } from './story.ts';
import { ATTRIBUTE_NAMES } from './views.ts';

/** Cómo se anuncia y cómo se cobra lo que eliges. */
export interface Price<E> { hint(e: E): string; pay(e: E): Tag[] }

/** El ánimo medio del vestuario: para contar qué cambia lo que dices. */
const teamMood = (st: CareerState): number => { const squad = myClub(st)?.squad ?? []; return squad.reduce((n, q) => n + shapeOf(dt(st), q.id).morale, 0) / Math.max(1, squad.length); };
/** Hace algo y cuenta lo que ha cambiado. */
export function measured(st: CareerState, act: () => void): Tag[] {
  const m = dt(st);
  const was = { board: m.board, fans: m.fans, fame: m.fame, team: teamMood(st) };
  act();
  return [...plus('Directiva', m.board - was.board), ...plus('Afición', m.fans - was.fans), ...plus('Prestigio', m.fame - was.fame), ...plus('Vestuario', teamMood(st) - was.team)];
}

const mark = (name: string, v = 0): Tag[] => (v ? [{ text: `${name} ${v > 0 ? '▲' : '▼'}`, good: v > 0 }] : []);
const texts = (list: Tag[]): string => list.map((t) => t.text).join(' · ');
/** Lo que un portero aprende cuando los demás aprenden a tirar, regatear o entrar. */
const seat = (k: AttributeKey, keeper: boolean): AttributeKey => (keeper && ['finishing', 'dribbling', 'tackling'].includes(k) ? 'goalkeeping' : k);

export function myPrice(game: Game): Price<DramaEffects> {
  const { player } = game.state!;
  const moods = (e: DramaEffects): Tag[] => effectList(e).map((x) => ({ text: `${x.name} ${x.up ? '▲' : '▼'}`, good: x.up }));
  return {
    hint: (e) => texts([...(Object.keys(e.learn ?? {}) as AttributeKey[]).flatMap((k) => mark(ATTRIBUTE_NAMES[seat(k, player.position === 'POR')], 1)), ...moods(e)]),
    pay: (e) => {
      const was = { ...player.attributes };
      game.react(e);
      const learnt = (Object.keys(was) as AttributeKey[]).map((k) => ({ k, by: player.attributes[k] - was[k] })).filter((x) => x.by > 0.01);
      return [...learnt.map(({ k, by }) => ({ text: `${ATTRIBUTE_NAMES[k]} +${by.toFixed(1).replace('.', ',')}`, good: true })), ...moods(e)];
    },
  };
}
const DT_NAMES: Partial<Record<keyof Effect, string>> = { board: 'Directiva', fans: 'Afición', team: 'Vestuario', known: 'Dibujo', legs: 'Energía', fame: 'Prestigio', pot: 'Presupuesto' };
/** `he` y `other`: de quiénes se habla. */
export function dtPrice(game: Game, he?: SquadPlayer, other?: SquadPlayer): Price<Effect> {
  const st: CareerState = game.state!;
  return {
    hint: (e) => texts([...(Object.keys(DT_NAMES) as (keyof Effect)[]).flatMap((k) => mark(DT_NAMES[k]!, e[k] as number | undefined)), ...(he ? mark(he.name, e.grow ?? e.who) : []), ...(other ? mark(other.name, e.other) : [])]),
    pay: (e) => {
      const was = he?.ovr ?? 0;
      const tags = measured(st, () => applyEffect(st, e, [he, other].flatMap((q) => (q ? [q.id] : []))));
      game.keep();
      const up = (he?.ovr ?? 0) - was;
      return [...(up > 0 ? [{ text: `${he!.name}: nivel +${up}`, good: true }] : []), ...tags, ...mark('Dibujo', e.known), ...mark('Energía', e.legs), ...mark('Presupuesto', e.pot), ...(he ? mark(he.name, e.who) : []), ...(other ? mark(other.name, e.other) : [])];
    },
  };
}
/** La escena acaba en una pregunta tuya: contestas una vez, y se ve qué pasa y qué cambia. */
export function decide<E>(scene: Scene, stage: Stage, picks: readonly Choice<E>[], price: Price<E>): Scene {
  const beats = [...scene.beats];
  // Si la última palabra era tuya, ahora la eliges tú.
  while (beats.length > 1 && beats.at(-1)!.speaker === 'yo') beats.pop();
  beats.push({ ...beats.pop()!, replies: picks.map((p, i) => { const hint = price.hint(p.fx); return { id: String(i), label: stage.say(p.label), ...(hint ? { hint } : {}) }; }) });
  let done = false;
  return {
    ...scene, beats,
    reply: (id) => {
      const pick = picks[Number(id)];
      if (done || !pick) return [];
      done = true;
      const tags = price.pay(pick.fx);
      const [a, b] = stage.play([{ by: 'yo', shot: 'cerca', say: `${pick.label}.`.replace(/([?!»])\.$/, '$1') }, { shot: 'general', say: pick.end }]) as [SceneBeat, SceneBeat];
      return [a, tags.length ? { ...b, tags } : b];
    },
  };
}
/** Lo mismo con varias tandas de respuestas: cada curso, una. */
export const decideBy = <E>(scene: Scene, stage: Stage, sets: readonly (readonly Choice<E>[])[], n: number, price: Price<E>): Scene => decide(scene, stage, pickBy(sets, n), price);
