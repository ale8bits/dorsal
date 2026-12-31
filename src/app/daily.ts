import { DAILY_EVERY, GROUP } from '../config/group.ts';
import { DAILY } from '../data/daily.ts';
import { DAILY_DT, GROUP_END, GROUP_PLANS } from '../data/daily-dt.ts';
import { dt, myClub } from '../engine/manager/core.ts';
import { applyEffect } from '../engine/manager/events.ts';
import { groupPlan, planBlocked, stale } from '../engine/manager/group.ts';
import { dice } from '../engine/manager/core.ts';
import type { CareerState, Daily, GroupPlanId, SceneBeat, Tag } from '../types/index.ts';
import type { Game } from './game.ts';
import { measured, voicesOf } from './scenes-dt.ts';
import { stageOf } from './scenes.ts';
export { GROUP_END };
import { fill, seedOf, squadVoice, Stage, type Scene } from './stage.ts';
import { effectList } from './story.ts';
import { euros } from './labels.ts';

/** De la lista, la que toca: van pasando todas antes de repetirse. */
export function turnOf<T extends { id: string }>(list: readonly T[], seed: number, n: number): T | undefined {
  const round = Math.floor(n / Math.max(1, list.length));
  return [...list].sort((a, b) => (seedOf(`${a.id}${seed}${round}`) % 9973) - (seedOf(`${b.id}${seed}${round}`) % 9973))[n % Math.max(1, list.length)];
}
const fits = (d: Daily<unknown>, mood: 'bien' | 'mal' | null, role: string): boolean => (!d.when || d.when === mood) && (!d.role || d.role === role);

/** Cada pocas fechas pasa algo en el club que no sale en los periódicos. */
export function dailyDt(game: Game): Scene | null {
  const st = game.state!;
  const m = dt(st);
  const club = myClub(st);
  if (!club || m.phase !== 'despacho' || m.clock % DAILY_EVERY !== 1 || club.squad.length < 5) return null;
  const sum = m.form.slice(0, 3).reduce((a, b) => a + b, 0);
  const n = Math.floor(m.clock / DAILY_EVERY);
  const d = turnOf(DAILY_DT.filter((x) => fits(x, m.form.length < 3 ? null : sum >= 2 ? 'bien' : sum <= -2 ? 'mal' : null, '')), st.seed, n);
  if (!d) return null;
  const base = voicesOf(st, club);
  const rest = club.squad.filter((q) => q.name !== base.capi?.name && q.name !== base.joven?.name);
  const [he, other] = [rest[(n * 7 + st.seed) % rest.length]!, rest[(n * 7 + st.seed + 1) % rest.length]!];
  const names = { me: m.name, club: club.identity.name, who: he.name, other: other.name, capi: base.capi?.name ?? 'El capitán', joven: base.joven?.name ?? 'El juvenil' };
  const stage = new Stage(club, { ...base, él: squadVoice(he), otro: squadVoice(other), prensa1: { ...base.prensa1!, look: { skin: n % 5, hair: 2, hairColor: 1 }, wear: 'calle' } }, names);
  return play(d, stage, names, (e) => { const tags = measured(st, () => applyEffect(st, e, [he.id, other.id])); game.keep(); return [...tags, ...one(he.name, e.who), ...one(other.name, e.other)]; });
}
const one = (name: string, v = 0): Tag[] => (v ? [{ text: `${name} ${v > 0 ? '▲' : '▼'}`, good: v > 0 }] : []);
/** Lo mismo desde el césped. En el fútbol de barrio la vida va por otro lado. */
export function dailyMe(game: Game): Scene | null {
  const st = game.state!;
  const club = st.clubs.find((c) => c.id === st.player.clubId)!;
  if (st.phase !== 'semana' || club.tier === 5 || st.season.cursor % DAILY_EVERY !== 2) return null;
  const role = st.player.position === 'POR' ? 'POR' : ['DFC', 'LI', 'LD', 'MCD'].includes(st.player.position) ? 'DEF' : 'ATA';
  const form = st.lastReport?.rating ?? 6.5;
  const n = Math.floor((st.season.year * 60 + st.season.cursor) / DAILY_EVERY);
  const d = turnOf(DAILY.filter((x) => fits(x, form >= 7.4 ? 'bien' : form < 6.1 ? 'mal' : null, role)), st.seed, n);
  if (!d) return null;
  const mates = club.squad.filter((q) => q.id !== st.player.id);
  const mate = mates[(n * 5 + st.seed) % mates.length]!;
  const names = { mate: mate.name, me: st.player.name, club: club.identity.name };
  return play(d, stageOf(st, club.id, names, { mate: squadVoice(mate) }), names, (e) => { game.react(e); return effectList(e).map((x) => ({ text: `${x.name} ${x.up ? '▲' : '▼'}`, good: x.up })); });
}
function play<E>(d: Daily<E>, stage: Stage, names: Record<string, string>, apply: (e: E) => Tag[]): Scene {
  let done = false;
  return {
    big: false, beats: stage.play(d.cues),
    reply: (id) => {
      const i = Number(id);
      if (done || !d.fx[i]) return [];
      done = true;
      const said = d.cues.at(-1)!.ask![i]!.label;
      const tags = apply(d.fx[i]);
      const [a, b] = stage.play([{ by: 'yo', shot: 'cerca', say: `${said}.`.replace(/([?!])\.$/, '$1') }, { shot: 'general', say: fill(d.ends[i]!, names) }]) as [SceneBeat, SceneBeat];
      return [a, { ...b, tags }];
    },
  };
}

/** Los planes con el grupo, para la pantalla de Equipo. */
export function groupView(st: CareerState) {
  const m = dt(st);
  return {
    done: m.group?.at === m.clock,
    list: (Object.keys(GROUP_PLANS) as GroupPlanId[]).map((id) => {
      const { icon, name, text } = GROUP_PLANS[id];
      const pot = -(GROUP.plans[id].pot ?? 0) * m.money.scale;
      return { id, icon, name, text: `${text}${pot > 0 ? ` (${euros(pot)})` : ''}${stale(st, id) ? ' Hace poco que lo hicisteis: rendirá la mitad.' : ''}`, off: planBlocked(st, id) !== null };
    }),
  };
}
/** Lo haces y lo ves. Devuelve `null` si no se puede. */
export function groupScene(game: Game, id: GroupPlanId): Scene | null {
  const st = game.state!;
  const club = myClub(st);
  if (!club || !GROUP_PLANS[id]) return null;
  let luck: keyof typeof GROUP_END | undefined;
  const tags = measured(st, () => { const r = groupPlan(st, id, dice(st)); game.message = r.ok ? '' : r.reason; luck = r.luck; });
  if (!luck) return null;
  game.keep();
  const beats = new Stage(club, voicesOf(st, club), { me: dt(st).name }).play([...GROUP_PLANS[id].cues, { shot: 'general', say: GROUP_END[luck] }]);
  Object.assign(beats.at(-1)!, { tags });
  return { big: false, beats };
}
