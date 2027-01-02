import { TALE } from '../config/tales.ts';
import { TALES } from '../data/tales.ts';
import { TALES_DT } from '../data/tales-dt.ts';
import { isDerby } from '../engine/career/story.ts';
import { remember } from '../engine/career/talk.ts';
import { dt, myClub } from '../engine/manager/core.ts';
import { shapeOf } from '../engine/manager/lineup.ts';
import type { CareerState, Cue, SceneBeat, Tale, TaleWhen } from '../types/index.ts';
import { dtPrice, myPrice, type Price } from './choice.ts';
import type { Game } from './game.ts';
import { voicesOf } from './scenes-dt.ts';
import { stageOf } from './scenes.ts';
import { fill, seedOf, squadVoice, Stage, type Scene } from './stage.ts';

const now = (st: CareerState): number => st.season.year * 60 + st.season.cursor;
function calendar(st: CareerState): TaleWhen[] {
  const done = st.season.cursor / Math.max(1, st.season.slots.length);
  const [from, to] = TALE.winter;
  return [...(done <= TALE.start ? ['inicio' as const] : []), ...(done >= TALE.end ? ['final' as const] : []), ...(st.date.week >= from || st.date.week <= to ? ['invierno' as const] : [])];
}
/** Por qué momento pasas: de ahí salen las historias que encajan. */
export function moments(st: CareerState): TaleWhen[] {
  const list = calendar(st);
  if (st.manager) {
    const sum = st.manager.form.slice(0, 3).reduce((a, b) => a + b, 0);
    return [...list, ...(st.manager.form.length >= 3 && Math.abs(sum) >= 2 ? [sum > 0 ? 'bien' as const : 'mal' as const] : [])];
  }
  const { player: p, lastReport: r } = st;
  const slot = st.season.slots[st.season.cursor];
  const next = slot && st.season.fixtures.find((f) => !f.score && f.round === slot.round && [f.home, f.away].includes(p.clubId));
  if (r?.minutes === 0 && !p.injury && !p.discipline.suspended) list.push('banca');
  if (r && r.minutes > 0 && r.rating !== null) { if (r.rating >= 7.4) list.push('bien'); else if (r.rating < 6.1) list.push('mal'); }
  if (p.energy < TALE.tired) list.push('cansado');
  if (p.season.appearances >= TALE.dryFrom && p.season.goals / p.season.appearances < TALE.dry) list.push('seco');
  if (next && isDerby(next.home, next.away)) list.push('derbi');
  return list;
}
/** La que toca: antes las que hablan de lo que te pasa, y nunca una que recuerdes. */
function choose<E>(st: CareerState, all: readonly Tale<E>[], role: string): Tale<E> | undefined {
  const when = moments(st);
  const able = all.filter((t) => (!t.when || when.includes(t.when)) && (!t.role || t.role === role) && !st.asked?.includes(`t-${t.id}`));
  return able.sort((a, b) => Number(!a.when) - Number(!b.when) || seedOf(`${a.id}${st.seed}`) % 997 - seedOf(`${b.id}${st.seed}`) % 997)[0];
}
const ready = (st: CareerState): boolean => st.tale === undefined || now(st) - st.tale >= TALE.gap;

/** Una historia desde el césped. */
export function taleMe(game: Game): Scene | null {
  const st = game.state!;
  const club = st.clubs.find((c) => c.id === st.player.clubId)!;
  if (st.phase !== 'semana' || club.tier === 5 || st.player.injury || club.squad.length < 5 || !ready(st)) return null;
  const pos = st.player.position;
  const keeper = pos === 'POR';
  const t = choose(st, TALES, keeper ? 'POR' : ['DFC', 'LI', 'LD', 'MCD'].includes(pos) ? 'DEF' : 'ATA');
  if (!t) return null;
  const mates = club.squad.filter((q) => q.id !== st.player.id);
  const mate = mates[now(st) % mates.length]!;
  const stage = stageOf(st, club.id, { mate: mate.name, nemesis: st.story?.nemesis.name ?? 'tu rival' }, { mate: squadVoice(mate) });
  const names = { me: st.player.name, mate: mate.name };
  return play(st, t, stage, names, myPrice(game));
}
/** Y una desde el banquillo. */
export function taleDt(game: Game): Scene | null {
  const st = game.state!;
  const m = dt(st);
  const club = myClub(st);
  if (!club || m.phase !== 'despacho' || club.squad.length < 5 || !ready(st)) return null;
  const t = choose(st, TALES_DT, '');
  if (!t) return null;
  const base = voicesOf(st, club);
  // Protagoniza quien aún puede crecer y está para jugar.
  const rest = club.squad.filter((q) => q.name !== base.capi?.name && q.name !== base.joven?.name);
  const room = rest.filter((q) => q.potential > q.ovr && !shapeOf(m, q.id).out);
  const he = (room.length ? room : rest)[(now(st) + st.seed) % (room.length || rest.length)]!;
  const left = rest.filter((q) => q !== he);
  const other = left[(now(st) * 3 + st.seed) % left.length]!;
  const names = { me: m.name, club: club.identity.name, who: he.name, other: other.name, capi: base.capi?.name ?? 'El capitán', joven: base.joven?.name ?? 'El juvenil' };
  const stage = new Stage(club, { ...base, él: squadVoice(he), otro: squadVoice(other) }, names);
  return play(st, t, stage, names, dtPrice(game, he, other));
}

/** Dos preguntas seguidas: la primera abre un camino y la segunda lo cierra, una sola vez. */
function play<E>(st: CareerState, t: Tale<E>, stage: Stage, names: Record<string, string>, { hint, pay }: Price<E>): Scene {
  st.tale = now(st);
  remember(st, [`t-${t.id}`]);
  const asking = (cues: readonly Cue[], ask: Cue['ask']): Cue[] => cues.map((c, i) => (i === cues.length - 1 ? { ...c, ask: ask! } : c));
  const said = (label: string): Cue => ({ by: 'yo', shot: 'cerca', say: `${label}.`.replace(/([?!»])\.$/, '$1') });
  let path: number | null = null;
  let done = false;
  return {
    big: true,
    beats: stage.play(asking(t.cues, t.turns.map((x, i) => ({ id: String(i), label: fill(x.label, names) })))),
    reply: (id) => {
      const i = Number(id);
      if (done) return [];
      if (path === null) {
        const turn = t.turns[i];
        if (!turn) return [];
        path = i;
        return stage.play([said(fill(turn.label, names)), ...asking(turn.cues, turn.picks.map((p, n) => ({ id: String(n), label: fill(p.label, names), hint: hint(p.fx) })))]);
      }
      const pick = t.turns[path]!.picks[i];
      if (!pick) return [];
      done = true;
      const tags = pay(pick.fx);
      const [a, b] = stage.play([said(fill(pick.label, names)), { shot: 'general', say: pick.end }]) as [SceneBeat, SceneBeat];
      return [a, { ...b, tags }];
    },
  };
}
