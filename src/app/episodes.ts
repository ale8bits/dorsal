import type { Effect } from '../config/press.ts';
import { TALE } from '../config/tales.ts';
import { COACH } from '../data/episodes-dt.ts';
import { LIFE } from '../data/episodes-life.ts';
import { PITCH } from '../data/episodes-pitch.ts';
import { nextUserFixture } from '../engine/career/schedule.ts';
import { isDerby } from '../engine/career/story.ts';
import { clubOf } from '../engine/career/world.ts';
import { dt, myClub } from '../engine/manager/core.ts';
import { shapeOf } from '../engine/manager/lineup.ts';
import type { CareerState, CoachFacts, DramaEffects, Episode, Look, News, PlayerFacts, SquadPlayer } from '../types/index.ts';
import { decide, dtPrice, myPrice } from './choice.ts';
import type { Game } from './game.ts';
import { clockOf, RANK, type Item } from './news.ts';
import { voicesOf } from './scenes-dt.ts';
import { stageOf } from './scenes.ts';
import { marginOf, pickBy, seedOf, squadVoice, Stage, type Scene, type Voices } from './stage.ts';
import { moments } from './tales.ts';

const ageOf = (st: CareerState, q: SquadPlayer): number => st.date.year - q.birth.year;
const has = (news: readonly Item[]): ReadonlySet<News> => new Set(news.map((n) => n.id));
const roleOf = (pos: string): 'POR' | 'DEF' | 'ATA' => (pos === 'POR' ? 'POR' : ['DFC', 'LI', 'LD', 'MCD'].includes(pos) ? 'DEF' : 'ATA');

/** Lo que se sabe de ti ahora mismo. */
export function playerFacts(st: CareerState, news: readonly Item[] = []): PlayerFacts {
  const p = st.player;
  const club = clubOf(st, p.clubId);
  const when = moments(st);
  const r = st.lastReport;
  const nat = `nat-${p.nationality}`;
  const mine = r && [r.home, r.away].includes(nat) ? nat : p.clubId;
  const f = nextUserFixture(st);
  const us = f && [f.home, f.away].find((id) => id === p.clubId || id === nat);
  const them = f && us && clubOf(st, f.home === us ? f.away : f.home);
  const mates = club.squad.filter((q) => q.id !== p.id);
  const kind = st.season.slots[st.season.cursor]?.kind;
  return {
    news: has(news), street: club.tier === 5, age: st.date.year - p.birth.year, apps: p.career.appearances, now: p.season.appearances, years: st.history.length,
    start: when.includes('inicio'), end: when.includes('final'), winter: when.includes('invierno'),
    played: (r?.minutes ?? 0) > 0, diff: r && [r.home, r.away].includes(mine) ? marginOf(r, mine) : 0, rating: r?.minutes ? r.rating ?? 6.5 : 6.5, goals: r?.goals ?? 0, home: r?.home === mine,
    bench: r?.minutes === 0, regular: RANK.indexOf(p.squadStatus) >= 3, hurt: p.injury?.matchdaysLeft ?? 0, morale: p.morale, fans: p.relationships.fans, rep: p.reputation, bank: p.bank, followers: st.social?.followers ?? 0,
    car: (st.life?.using.coche ?? 'coche-1') !== 'coche-1', abroad: club.identity.country.toLowerCase() !== p.nationality.toLowerCase(), sheets: p.career.cleanSheets, careerGoals: p.career.goals,
    next: them && us ? them.ovr - clubOf(st, us).ovr : 0, cup: f !== undefined && !f.group && kind !== 'L' && kind !== 'Q', country: us === nat, caps: st.national?.caps ?? p.internationalCaps,
    twin: mates.some((q) => q.position === p.position), elder: mates.some((q) => ageOf(st, q) >= 34),
  };
}
export function coachFacts(st: CareerState, news: readonly Item[] = []): CoachFacts {
  const m = dt(st);
  const club = myClub(st);
  const when = moments(st);
  const sum = m.form.slice(0, 3).reduce((a, b) => a + b, 0);
  const f = nextUserFixture(st);
  const other = f && club ? (f.home === club.id ? f.away : f.home) : undefined;
  return {
    news: has(news), club: club !== undefined, games: m.stints.at(-1)?.played ?? 0, start: when.includes('inicio'), end: when.includes('final'), winter: when.includes('invierno'), sum, board: m.board, fans: m.fans, fame: m.fame, won: m.form[0] === 1, jobs: m.stints.length,
    sad: sum < 0, aide: m.staff.some((s) => s.role === 'asistente'), derby: f !== undefined && isDerby(f.home, f.away), revenge: f !== undefined && f.away === club?.id && m.stints.some((s) => s.why === 'despedido' && s.clubId === other),
  };
}

/** La que toca. Una noticia no espera; lo demás, sí. `hurt`: de baja solo cuenta lo que va de eso. */
function choose<F, E>(st: CareerState, all: readonly Episode<F, E>[], f: F, hot: boolean, role: string, hurt: (x: Episode<F, E>) => boolean): Episode<F, E> | undefined {
  const at = clockOf(st);
  const fresh = (x: Episode<F, E>): boolean => { const last = st.told?.[x.id]; return last === undefined || x.again === true && at - last >= TALE.again; };
  const able = all.filter((x) => (x.hot === true) === hot && (!x.role || x.role === role) && fresh(x) && x.need(f) && hurt(x));
  const order = (x: Episode<F, E>): number => seedOf(`${x.id}${st.seed}${at}`) % 997;
  return able.sort((a, b) => order(a) - order(b))[0];
}
/** Hace bastante que no pasa nada. */
export const ready = (st: CareerState, gap: number = TALE.gap): boolean => st.tale === undefined || clockOf(st) - st.tale >= gap;
function begin(st: CareerState, id: string, hot: boolean): void { (st.told ??= {})[id] = clockOf(st); if (!hot) st.tale = clockOf(st); }

const kid: Look = { skin: 2, hair: 4, hairColor: 1 };
const KID = { name: 'Un niño', look: kid, wear: 'calle' as const, color: '#ffd23f' };
/** Una estampa desde el césped, con sus voces. */
export function episodeMe(game: Game, news: readonly Item[], hot: boolean): Scene | null {
  const st = game.state!;
  const p = st.player;
  const f = playerFacts(st, news);
  if (st.phase !== 'semana' || (!hot && !ready(st, f.street ? TALE.street : TALE.gap))) return null;
  const well = { ...f, hurt: 0 };
  const x = choose(st, [...LIFE, ...PITCH], f, hot, roleOf(p.position), (e) => hot || f.hurt === 0 || !e.need(well));
  if (!x) return null;
  begin(st, x.id, hot);
  const stage = myStage(st, news, x.id, f);
  return decide({ big: true, beats: stage.play(x.cues) }, stage, x.picks, myPrice(game));
}
function myStage(st: CareerState, news: readonly Item[], id: string, f: PlayerFacts): Stage {
  const p = st.player;
  const club = clubOf(st, p.clubId);
  const mates = club.squad.filter((q) => q.id !== p.id);
  const vet = [...mates].sort((a, b) => a.birth.year - b.birth.year)[0];
  const same = mates.filter((q) => q.position === p.position).sort((a, b) => (p.position === 'POR' ? a.ovr - b.ovr : b.ovr - a.ovr))[0];
  const pair = id === 'e-pareja' ? mates.filter((q) => q.position === 'DFC') : mates.filter((q) => q !== vet && q !== same);
  const base = [...mates].sort((a, b) => b.ovr - a.ovr);
  // Nadie hace dos papeles en la misma escena.
  const capi = base.find((q) => q.position !== 'POR' && q !== vet && q !== same);
  const joven = [...mates].filter((q) => q !== capi && q !== vet && q !== same).sort((a, b) => b.birth.year - a.birth.year)[0];
  const free = pair.filter((q) => q !== capi && q !== joven);
  const mate = free[clockOf(st) % Math.max(1, free.length)] ?? capi;
  const { skin, hairColor } = p.appearance;
  const voices: Voices = {
    niño: KID, abuelo: { name: 'Tu abuelo', look: { skin, hair: 0, hairColor: 4 }, wear: 'calle', color: '#5b4a2e' }, ídolo: { name: 'Tu ídolo de siempre', look: { skin: (skin + 1) % 5, hair: 2, hairColor: (hairColor + 1) % 4 }, wear: 'chandal' },
    ...(vet ? { vet: squadVoice(vet) } : {}), ...(same ? { puesto: squadVoice(same) } : {}), ...(capi ? { capi: squadVoice(capi) } : {}), ...(joven ? { joven: squadVoice(joven) } : {}), ...(mate ? { mate: squadVoice(mate) } : {}),
  };
  const names = { mate: mate?.name ?? 'Un compañero', capi: capi?.name ?? 'El capitán', joven: joven?.name ?? 'El más joven', vet: vet?.name ?? 'El veterano', puesto: same?.name ?? 'Otro', nemesis: st.story?.nemesis.name ?? 'Tu rival', apps: String(f.apps) };
  return stageOf(st, club.id, Object.assign(names, ...news.map((n) => n.vars)) as Record<string, string>, voices);
}

/** Y desde el banquillo. */
export function episodeDt(game: Game, news: readonly Item[], hot: boolean): Scene | null {
  const st = game.state!;
  const m = dt(st);
  const club = myClub(st);
  if (!club || m.phase !== 'despacho' || club.squad.length < 8 || (!hot && !ready(st))) return null;
  // De quien habla la noticia; si ya no está, no hay nada que contar.
  const there = news.filter((n) => !n.vars.vip || club.squad.some((q) => q.name === n.vars.vip));
  const x = choose(st, COACH, coachFacts(st, there), hot, '', () => true);
  if (!x) return null;
  begin(st, x.id, hot);
  const cast = new Set<SquadPlayer>();
  const take = (list: readonly SquadPlayer[]): SquadPlayer => { const q = list.find((y) => !cast.has(y))!; cast.add(q); return q; };
  const best = [...club.squad].sort((a, b) => b.ovr - a.ovr);
  const vips = there.flatMap((n) => Object.entries(n.vars).filter(([k]) => k === 'prometido' || k === 'lesionado').map(([k, name]) => [k, club.squad.find((q) => q.name === name)!] as const));
  for (const [, q] of vips) cast.add(q);
  const capi = take([...club.squad.filter((q) => q.id === m.plan.takers.captain), ...best.filter((q) => q.position !== 'POR')]);
  const joven = take([...club.squad].sort((a, b) => b.birth.year - a.birth.year));
  const star = take(best);
  const rest = club.squad.filter((q) => !cast.has(q));
  const room = rest.filter((q) => q.potential > q.ovr && !shapeOf(m, q.id).out);
  const he = pickBy(room.length ? room : rest, clockOf(st) + st.seed);
  const n = seedOf(club.id) + m.clock;
  const base = voicesOf(st, club, he);
  const extra: Voices = {
    niño: KID, limpieza: { name: 'Quien limpia el estadio', look: { skin: n % 6, hair: 5, hairColor: 4 }, wear: 'calle', color: '#3f9a8a' }, colega: { name: 'El otro entrenador', look: { skin: n % 5, hair: 1 + n % 3, hairColor: 3 }, wear: 'traje', color: '#4a4a55' },
    papá: { name: `Padre de ${he.name}`, look: { skin: squadVoice(he).look!.skin, hair: 0, hairColor: 4 }, wear: 'calle', color: '#6b5a44' }, capi: squadVoice(capi), joven: squadVoice(joven), estrella: squadVoice(star), ...Object.fromEntries(vips.map(([k, q]) => [k, squadVoice(q)])),
  };
  const names = Object.assign({ me: m.name, club: club.identity.name, who: he.name, capi: capi.name, joven: joven.name, estrella: star.name, ayudante: base.ayudante!.name, year: String(st.season.year) }, ...there.map((i) => i.vars)) as Record<string, string>;
  const stage = new Stage(club, { ...base, ...extra }, names);
  return decide({ big: true, beats: stage.play(x.cues) }, stage, x.picks, dtPrice(game, he));
}
