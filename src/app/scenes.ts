import { plainLook } from '../engine/core/look.ts';
import { REMARK_EVERY, SCENE_EFFECTS } from '../config/scenes.ts';
import { AWARDED } from '../data/scene-lines.ts';
import * as T from '../data/scenes.ts';
import { REPORTERS } from '../data/scenes-dt.ts';
import { ORIGIN_TEXT } from '../data/origins.ts';
import { INJURY_NAMES } from '../engine/career/health.ts';
import { isDerby } from '../engine/career/story.ts';
import { clubOf } from '../engine/career/world.ts';
import type { CareerState, Club, Fixture, Look, Script, Tag, Tone, TransferOffer } from '../types/index.ts';
import { AFTERWARDS, TRIBUTE } from '../data/farewell.ts';
import { MY_CHOICES } from '../data/choices.ts';
import { decide, decideBy, myPrice } from './choice.ts';
import { drawScene, tiesOf, tieScene } from './draw.ts';
import type { Game } from './game.ts';
import { effectList, momentView, talkView } from './story.ts';
import { clubVoices, lower, marginOf, moodOf, pickBy, seedOf, squadVoice, Stage, tickerOf, type Scene, type Voices } from './stage.ts';
import { decisionView } from './views.ts';

export interface Before { ties: Set<Fixture>; phase: string; clubId: string; hurt: string | null; year: number; offers: TransferOffer[]; physio: boolean; early: boolean }
export const before = (st: CareerState): Before => ({
  ties: tiesOf(st, st.player.clubId),
  phase: st.phase, clubId: st.player.clubId, hurt: st.player.injury?.type ?? null, year: st.season.year, offers: [...st.offers], physio: st.player.injury?.privatePhysio === true, early: st.player.injury?.returnedEarly === true,
});
const roleKey = (st: CareerState) => (st.player.position === 'POR' ? 'portero' as const : ['DFC', 'LI', 'LD', 'MCD'].includes(st.player.position) ? 'defensa' as const : 'resto' as const);
const turn = (st: CareerState): number => st.season.year * 60 + st.season.cursor + st.seed % 97;

function voicesOf(st: CareerState, club: Club, more: Voices = {}): Voices {
  const p = st.player;
  const { skin, hairColor } = p.appearance;
  const kin = (h: number, c = hairColor): Look => ({ skin, hair: h, hairColor: c });
  const n = seedOf(club.id) + turn(st);
  const parent = st.lineage?.ancestors.at(-1);
  const rival = st.story?.nemesis;
  const mate = club.squad.filter((q) => q.id !== p.id)[n % Math.max(1, club.squad.length - 1)];
  const all = clubVoices(club);
  // El capitán eres tú: habla otro veterano.
  return {
    ...all, yo: { name: p.name, look: plainLook(p.appearance), jersey: p.jersey, keeper: p.position === 'POR', color: '#2f6fd6' },
    madre: { name: 'Tu madre', look: kin(5), wear: 'calle', color: '#b8604a' }, padre: { name: parent?.name ?? 'Tu padre', look: parent ? { skin: parent.look.skin, hair: parent.look.hair, hairColor: parent.look.hairColor } : kin(1, 4), wear: 'calle', color: '#3f5c4b' },
    dani: { name: 'Dani', look: { skin: (skin + 2) % 6, hair: 4, hairColor: 0 }, wear: 'calle', color: '#3f9a52' }, entre: { name: club.coachName, look: { skin: seedOf(club.coachName) % 5, hair: seedOf(club.coachName) % 3, hairColor: 4 }, wear: 'chandal' },
    peque: { name: 'Una niña del barrio', look: { skin: 3, hair: 5, hairColor: 1 }, wear: 'calle', color: '#ffd23f' }, ojeador: { name: 'El de la gorra', look: { skin: 1, hair: 6, hairColor: 2 }, wear: 'traje', color: '#5b4a2e' },
    prensa1: { name: pickBy(REPORTERS, n) }, prensa2: { name: pickBy(REPORTERS, n + 1) },
    ...(mate ? { mate: squadVoice(mate) } : {}), ...(rival ? { rival: { name: rival.name, look: rival.look, wear: 'calle' as const, color: '#7a3b3b' } } : {}), ...more,
  };
}
export function stageOf(st: CareerState, clubId = st.player.clubId, vars: Record<string, string> = {}, more: Voices = {}, oldId = clubId): Stage {
  const club = clubOf(st, clubId);
  const role = T.ROLE_LINE[roleKey(st)];
  return new Stage(club, voicesOf(st, club, more), { ...role, me: st.player.name, club: club.identity.name, n: String(st.player.jersey), coach_name: club.coachName, year: `${st.season.year}/${String((st.season.year + 1) % 100).padStart(2, '0')}`, ...vars }, clubOf(st, oldId));
}
const show = (stage: Stage, script: Script, big = false): Scene => ({ big, beats: stage.play(script) });
const tagsOf = (list: { name: string; up: boolean }[]): Tag[] => list.map((e) => ({ text: `${e.name} ${e.up ? '▲' : '▼'}`, good: e.up }));

/** Lo que se repite cada curso acaba en una decisión tuya. */
const asked = (game: Game, scene: Scene, stage: Stage, what: keyof typeof MY_CHOICES): Scene => decideBy(scene, stage, MY_CHOICES[what], turn(game.state!) + game.state!.season.year, myPrice(game));
const ends = (game: Game, stage: Stage, script: Script, what: keyof typeof MY_CHOICES, big = true): Scene => asked(game, show(stage, script, big), stage, what);

const KID = { name: 'Un chico de la cantera', look: { skin: 2, hair: 4, hairColor: 1 }, wear: 'chandal' as const };
/** El final de una carrera, también con tus palabras. */
function told(game: Game, x: typeof TRIBUTE): Scene { const stage = stageOf(game.state!, undefined, {}, { niño: KID }); return decide(show(stage, x.cues, true), stage, x.picks, myPrice(game)); }

/** Un momento de los que marcan una carrera, contado en su sitio. La gala y los títulos tienen su propio escenario. */
export function momentScene(game: Game): Scene | null {
  const st = game.state!;
  const m = st.story?.moments[0];
  const v = m && momentView(st);
  if (!m || !v || m.type === 'gala' || m.type === 'campeon') return null;
  const done = () => game.dismissMoment();
  const name = (id: string | undefined) => (id ? clubOf(st, id).identity.name : '');
  // Convocatorias y récords pueden ser con la selección: su camiseta manda.
  const vars = { club: name(m.clubId), rival: name(m.otherId), nemesis: st.story!.nemesis.name, title: v.title, text: v.text, kicker: v.kicker, competition: v.kicker.split(' · ').at(-1)!, row: pickBy(T.MUM_ROW, turn(st)), zero: T.ZERO_SAY[roleKey(st)] };
  if (m.type === 'bienvenida') {
    const parent = st.lineage?.ancestors.at(-1);
    const pro = clubOf(st, m.clubId).tier !== 5;
    const origin = st.origin ?? 'barrio';
    const stage = stageOf(st, m.clubId, { ...vars, welcome: v.text, word: T.ORIGIN_WORD[origin], goals: String(parent?.goals ?? 0) });
    const script = pro ? T.CLUB_START : parent ? T.HEIR_START : T.STREET_START;
    if (pro && ORIGIN_TEXT[origin].welcome === '') return { ...show(stage, T.CLUB_START.slice(1), true), reply: (id) => ({ run: id === 'tutorial' ? 'tutorial' : 'moment' }) };
    return { ...show(stage, script, true), done, reply: (id) => ({ run: id === 'tutorial' ? 'tutorial' : 'moment' }) };
  }
  const script = T.MOMENT_SCRIPT[m.type];
  if (!script) return null;
  const stage = stageOf(st, m.clubId, vars);
  if (m.type === 'final' || m.type === 'convocatoria') return { ...ends(game, stage, script, m.type), done };
  return {
    ...show(stage, script, true), done,
    ...(m.type === 'presentacion' ? { reply: (id: string) => {
      const e = SCENE_EFFECTS.signing[id as Tone];
      game.react(e);
      const [a, b] = stage.play([{ by: 'yo', shot: 'cerca', say: T.HELLO_SAY[id as Tone] }, { shot: 'medio', say: T.HELLO_BACK[id as Tone] }]);
      return [a!, { ...b!, tags: tagsOf(effectList(e)) }];
    } } : {}),
  };
}

/** Una conversación de la semana, en su sitio y con quien toca delante. */
export function talkScene(game: Game): Scene | null {
  const [st, c] = [game.state!, game.talk];
  if (!c) return null;
  const set = T.TALK_STAGE[c.kind];
  const view = () => talkView(st, game.talk!);
  const first = view();
  const wear = c.kind === 'vestuario' ? {} : { wear: c.kind === 'hablar-dt' ? 'chandal' as const : 'calle' as const };
  const { skin, hair, hairColor } = first.look;
  const stage = stageOf(st, st.player.clubId, {}, { voz: { name: first.who, look: { skin, hair, hairColor }, color: '#8a4a5a', ...wear, ...(c.kind === 'vestuario' ? { jersey: 4 + seedOf(first.who) % 20 } : {}) } });
  const question = (v: typeof first, open: boolean) => stage.play([{ ...(open ? { at: set.at, with: set.with, title: v.place, sound: c.kind === 'prensa' ? 'flash' as const : 'puerta' as const, ...(c.kind === 'familia' ? { night: true } : {}) } : {}), by: 'voz', shot: open ? 'general' : 'medio', say: v.text, ...(v.temper ? { note: `${v.temper.name}. ${v.temper.hint}` } : {}), ask: v.options.map((o) => ({ id: String(o.index), label: o.label })) }]).map((b) => ({ ...b, who: v.who }));
  return {
    big: false, beats: question(first, true), done: () => { game.talk = null; },
    reply: (id) => {
      game.answer(Number(id));
      const v = view();
      if (!v.answer) return [];
      const beats = stage.play([{ by: 'yo', shot: 'cerca', say: v.answer.said }, { by: 'voz', shot: 'medio', say: v.answer.reaction }]);
      Object.assign(beats[1]!, { who: v.who, tags: tagsOf(v.answer.effects) });
      if (v.last) return beats;
      game.nextTalk();
      return [...beats, ...question(view(), false)];
    },
  };
}

/** Una decisión: la situación delante, y lo que pasa después. */
export function decisionScene(game: Game, then?: () => void): Scene | null {
  const st = game.state!;
  const v = decisionView(st);
  if (!v || !st.pendingDecision) return null;
  const { eventId, who } = st.pendingDecision;
  const set = T.EVENT_SETS[eventId] ?? T.ECHO_SETS.find(([key]) => eventId.includes(key))?.[1] ?? pickBy(T.EVENT_OTHER, seedOf(eventId));
  const club = clubOf(st, st.player.clubId);
  const he = club.squad.find((q) => q.name === who);
  const stage = stageOf(st, club.id, {}, he ? { mate: squadVoice(he) } : {});
  return {
    big: false, must: true,
    beats: stage.play([{ at: set.at, with: set.with, title: v.title, shot: 'medio', sound: 'puerta', say: v.text, ...(set.night ? { night: true } : {}), ask: v.options.map((o, i) => ({ id: String(i), label: o.label, ...(o.effects.length ? { hint: o.effects.map((e) => `${e.up ? '▲' : '▼'} ${e.name}`).join('  ') } : {}) })) }]),
    reply: (id) => {
      const picked = v.options[Number(id)]!;
      game.decide(Number(id));
      const result = game.message;
      game.message = '';
      return stage.play([{ by: 'yo', shot: 'cerca', say: picked.label }, { shot: 'general', say: result || 'Decidido.' }]).map((b, i) => (i ? { ...b, tags: tagsOf(picked.effects) } : b));
    },
    ...(then ? { done: then } : {}),
  };
}

function matchDay(st: CareerState, was: Before): Scene | null {
  const r = st.lastReport;
  if (!r) return null;
  // Con la selección, tu equipo es aquel en el que estás convocado.
  const mine = [r.home, r.away].find((id) => id === was.clubId) ?? [r.home, r.away].find((id) => clubOf(st, id).squad.some((q) => q.id === st.player.id)) ?? r.home;
  const stage = stageOf(st, mine);
  const played = r.minutes > 0;
  const street = clubOf(st, mine).tier === 5;
  const late = r.sheet?.some((e) => e.type === 'cambio' && e.me && e.who === st.player.name);
  const beats = stage.play([{ at: street ? 'barrio' : 'estadio', with: played ? ['yo', 'mate'] : ['entre', 'mate'], by: 'radio', shot: 'medio', sound: 'silbato', say: !played ? AWARDED.away : late ? AWARDED.late : pickBy(AWARDED.start, turn(st)) }]);
  beats[0]!.ticker = tickerOf(st, r, mine, st.player.name);
  const d = marginOf(r, mine);
  const c = turn(st);
  if (r.goals >= 2) beats.push(...stage.play([{ shot: 'medio', with: ['yo', 'mate', 'joven'], pose: { yo: 'cielo', mate: 'aplaude', joven: 'saltos' }, sound: 'ovacion', say: `${r.goals} goles. Se oye tu nombre en toda la grada.` }]));
  else if (Math.abs(d) >= 3 || isDerby(r.home, r.away) || c % REMARK_EVERY === 0) beats.push(...stage.play([{ at: street ? 'barrio' : 'vestuario', with: ['entre', 'yo', 'mate'], by: 'entre', say: pickBy(T.AFTER_SIM[moodOf(d)], c), ...(d < 0 ? { pose: { mate: 'cabizbajo' as const } } : {}) }]));
  return { big: false, beats };
}
function journey(st: CareerState, was: Before): Scene | null {
  if (!st.run?.length) return matchDay(st, was);
  const stage = stageOf(st);
  const beats = stage.play([{ at: 'bus', night: true, with: ['yo', 'mate'], shot: 'general', say: 'Entrenar, viajar, jugar. Las semanas pasan por la ventanilla.' }]);
  const name = (id: string) => clubOf(st, id).identity.name;
  beats[0]!.results = st.run.map((r) => { const d = marginOf(r, r.home === was.clubId || r.away === was.clubId ? was.clubId : r.home); return { home: name(r.home), away: name(r.away), score: r.score.join('–'), mark: d > 0 ? 'V' : d < 0 ? 'D' : 'E' }; });
  return { big: false, beats };
}

const LEGEND = { name: 'Una leyenda del torneo', look: { skin: 1, hair: 0, hairColor: 4 }, wear: 'traje' as const, color: '#5b4a2e' };
/** La gala del sorteo, vista desde tu butaca. */
export function myDraw(game: Game): Scene | null {
  const st = game.state!;
  return drawScene(st, st.player.clubId, stageOf(st, undefined, {}, { leyenda: LEGEND }), (tone) => { const e = SCENE_EFFECTS.signing[tone]; game.react(e); return tagsOf(effectList(e)); });
}

/** Lo que merece verse tras una orden de tu carrera. */
export function afterMove(game: Game, was: Before, cmd: string, arg: string): { now: Scene[]; later: Scene[] } {
  const st = game.state!;
  const now: (Scene | null)[] = [];
  const { injury } = st.player;
  if (cmd === 'sim') now.push(matchDay(st, was));
  // También al salir del mercado, si «Simular 5» se había quedado a medias.
  if (cmd === 'skip' || (cmd === 'next' && st.run?.length)) now.push(journey(st, was));
  if (injury && !was.hurt) {
    const what = INJURY_NAMES[injury.type];
    now.push(ends(game, stageOf(st, undefined, { what, what_low: lower(what), n: `${injury.matchdaysLeft} ${injury.matchdaysLeft === 1 ? 'fecha' : 'fechas'}` }), pickBy(T.HURT, turn(st)), 'lesion'));
  }
  if (!injury && was.hurt && !was.early && st.phase === 'semana') now.push(ends(game, stageOf(st), T.HEALED, 'alta', false));
  if (cmd === 'physio' && injury?.privatePhysio && !was.physio) now.push(show(stageOf(st), T.PHYSIO));
  if (cmd === 'early' && injury?.returnedEarly && !was.early) now.push(show(stageOf(st), T.FORCED));
  if (cmd === 'ask' && !game.message) now.push(show(stageOf(st), T.AGENT_CALL));
  const offer = cmd === 'accept' && !game.message ? was.offers.find((o) => o.id === arg) : undefined;
  if (offer) {
    const kind = offer.type === 'clausula' ? 'traspaso' : offer.type;
    const stage = stageOf(st, offer.fromClubId, {}, {}, was.clubId);
    now.push(kind === 'renovacion' || kind === 'traspaso' ? ends(game, stage, T.SIGN[kind], kind) : show(stage, T.SIGN[kind], true));
  }
  if (st.phase === 'fin-temporada' && was.phase !== 'fin-temporada') {
    const r = st.lastReview;
    const rating = r?.stats.averageRating ?? 0;
    const how = rating >= 7.1 || r?.honours.length ? 'bien' : rating >= 6.4 ? 'normal' : 'mal';
    now.push(ends(game, stageOf(st), T.YEAR_END[how], how));
  }
  if (st.season.year > was.year && st.phase === 'semana') now.push(ends(game, stageOf(st), T.NEW_YEAR, 'pre'));
  if (st.season.year > was.year && st.phase === 'semana') now.push(myDraw(game));
  else if (st.phase !== 'retirado') { const stage = stageOf(st, undefined, {}, { leyenda: LEGEND }); const tie = tieScene(st, st.player.clubId, was.ties, stage); now.push(tie && asked(game, tie, stage, 'cruce')); }
  if (st.phase === 'despedida' && was.phase !== 'despedida') now.push(show(stageOf(st), T.LAST_DAY, true), told(game, TRIBUTE));
  if (st.phase === 'retirado' && was.phase !== 'retirado') now.push(show(stageOf(st), T.RETIRED, true), ...AFTERWARDS.map((x) => told(game, x)));
  return { now: now.filter((s) => s !== null), later: [] };
}
