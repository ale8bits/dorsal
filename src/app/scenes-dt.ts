import { plainLook } from '../engine/core/look.ts';
import { REMARK_EVERY, SCENE_EFFECTS } from '../config/scenes.ts';
import { DT_STYLES } from '../data/manager.ts';
import { AWARDED } from '../data/scene-lines.ts';
import * as T from '../data/scenes-dt.ts';
import { applyEffect } from '../engine/manager/events.ts';
import { dt, myClub } from '../engine/manager/core.ts';
import { shapeOf } from '../engine/manager/lineup.ts';
import { clubOf } from '../engine/career/world.ts';
import { isDerby } from '../engine/career/story.ts';
import type { CareerState, Club, DtNote, Fixture, SceneBeat, SceneReply, Script, SquadPlayer, Tag, Tone } from '../types/index.ts';
import type { Effect } from '../config/press.ts';
import { deskView, dtReviewView, moneyView, noteText } from './dt.ts';
import { inboxView, pressView, type MailView } from './dt-press.ts';
import { decideBy, dtPrice, measured } from './choice.ts';
import { DT_CHOICES } from '../data/choices.ts';
import { drawScene, tiesOf, tieScene } from './draw.ts';
import type { Game } from './game.ts';
import { clubVoices, fill, lower, marginOf, moodOf, pickBy, seedOf, squadVoice, Stage, tickerOf, type Scene, type Voices } from './stage.ts';

/** Lo que se compara antes y después de cada orden. */
export interface DtBefore { clubId: string | null; phase: string; note: DtNote | undefined; squad: SquadPlayer[]; played: Set<Fixture>; ties: Set<Fixture>; year: number }
const playedBy = (st: CareerState, id: string | null): Fixture[] => st.season.fixtures.filter((f) => f.score && (f.home === id || f.away === id));
export function beforeDt(st: CareerState): DtBefore {
  const m = dt(st);
  return { clubId: m.clubId, phase: m.phase, note: m.notes[0], squad: [...(myClub(st)?.squad ?? [])], played: new Set(playedBy(st, m.clubId)), ties: tiesOf(st, m.clubId), year: st.season.year };
}

export function voicesOf(st: CareerState, club: Club, he?: SquadPlayer, other?: SquadPlayer): Voices {
  const m = dt(st);
  const all = clubVoices(club, m.plan.takers.captain ?? undefined);
  const aide = m.staff.find((s) => s.role === 'asistente');
  const n = seedOf(club.id) + m.clock;
  return {
    ...all, yo: { name: m.name, look: plainLook(st.player.appearance), wear: 'traje' },
    ayudante: { name: aide?.name ?? 'Tu ayudante', look: { skin: n % 5, hair: 1, hairColor: 2 }, wear: 'chandal' },
    prensa1: { name: pickBy(T.REPORTERS, n) }, prensa2: { name: pickBy(T.REPORTERS, n + 1) }, leyenda: { name: 'Una leyenda del club', look: { skin: n % 4, hair: 0, hairColor: 4 }, wear: 'traje', color: '#5b4a2e' },
    ...(he ? { él: squadVoice(he) } : {}), ...(other ? { otro: squadVoice(other) } : {}),
  };
}
const goalOf = (st: CareerState): string => { const g = deskView(st).goals[0]; return g ? lower(g.text) : 'competir cada domingo'; };
function varsOf(st: CareerState, club: Club): Record<string, string> {
  const m = dt(st);
  const v: Record<string, string> = { me: m.name, club: club.identity.name, year: `${st.season.year}/${String((st.season.year + 1) % 100).padStart(2, '0')}`, style: lower(DT_STYLES[m.style].name) };
  if (m.clubId !== club.id) return v;
  const desk = deskView(st);
  const real = desk.real;
  const next = desk.next;
  return {
    ...v, goal: goalOf(st), cash: moneyView(st).transfers, rival: next ? `el ${next.home.id === club.id ? next.away.name : next.home.name}` : 'el trabajo de cada día',
    real: fill(real?.table ? T.STATE_SAY[real.tone === 'up' ? 'bien' : real.tone === 'dn' ? 'mal' : 'normal'] : T.STATE_SAY.nada, { place: real?.table ?? '' }),
  };
}
export { measured };
/** Lo que se repite cada curso acaba en una decisión tuya. */
const asked = (game: Game, scene: Scene, stage: Stage, what: keyof typeof DT_CHOICES): Scene => decideBy(scene, stage, DT_CHOICES[what], dt(game.state!).clock + game.state!.season.year, dtPrice(game));
/** Una pregunta con tres tonos: lo que dices, lo que mueve y cómo se lo toman. */
function toned(st: CareerState, stage: Stage, effects: Record<Tone, Effect>, say: Record<Tone, string>, back?: Record<Tone, string>): (tone: Tone) => SceneBeat[] {
  return (tone) => {
    const tags = measured(st, () => applyEffect(st, effects[tone]));
    const [mine, heard] = stage.play([{ by: 'yo', say: say[tone] }, ...(back ? [{ shot: 'medio' as const, say: back[tone] }] : [])]);
    return heard ? [mine!, { ...heard, tags }] : [{ ...mine!, tags }];
  };
}

/** Primer día en un club: el coche, el contrato, la sala de prensa y el vestuario. */
export function arrival(game: Game): Scene | null {
  const st = game.state!;
  const m = dt(st);
  const club = myClub(st);
  if (!club) return null;
  const band = m.fame >= 72 ? 'elite' : m.fame >= 48 ? 'reconocido' : m.fame >= 25 ? 'exjugador' : 'novato';
  const vars = varsOf(st, club);
  // Lo de «te vi jugar» solo vale si de verdad jugaste.
  const kind = m.stints.length > 1 && band === 'exjugador' ? 'reconocido' : m.stints.length > 1 ? band : m.start;
  const voices = voicesOf(st, club);
  const stage = new Stage(club, voices, { ...vars, capi: voices.capi?.name ?? 'el capitán', fame: T.FAME_SAY[kind], doubt: fill(T.FAME_DOUBT[kind], vars) });
  const press = toned(st, stage, SCENE_EFFECTS.hello, T.HELLO_SAY, T.HELLO_BACK);
  const squad = toned(st, stage, SCENE_EFFECTS.firstTalk, T.TALK_SAY, T.TALK_BACK);
  let step = 0;
  return {
    big: true, beats: stage.play([...T.ARRIVE, ...T.PRESS_DAY]),
    // Primero contestas a la prensa; después, a tu vestuario.
    reply: (id) => { const tone = id as Tone; const out = step++ === 0 ? [...press(tone), ...stage.play(T.SQUAD_DAY)] : [...squad(tone), ...stage.play(T.FIRST_NIGHT)]; game.keep(); return out; },
  };
}
export function waiting(st: CareerState): Scene {
  const club = clubOf(st, st.player.clubId);
  const n = dt(st).offers.length;
  return { big: true, beats: new Stage(club, voicesOf(st, club), { ...varsOf(st, club), calls: n ? `De hecho, ya han llamado ${n === 1 ? 'de un club' : `de ${n} clubes`}. Mira tu mesa.` : 'Deja el móvil encendido y duerme algo.' }).play(T.JOBLESS) };
}

const named = (squad: readonly SquadPlayer[], name: string | undefined): SquadPlayer | undefined => squad.find((q) => q.name === name);
/** Una noticia tuya, contada como escena. */
function noteScene(st: CareerState, n: DtNote, was: DtBefore, game: Game): Scene | null {
  const club = myClub(st);
  if (!club) return null;
  const he = named(club.squad, n.vars.who) ?? named(was.squad, n.vars.who);
  const seed = seedOf(`${n.id}${n.vars.who ?? ''}`) + dt(st).clock;
  const stage = new Stage(club, voicesOf(st, club, he), { ...varsOf(st, club), ...n.vars });
  const show = (script: Script, more: Record<string, string> = {}, big = false): Scene => ({ big, beats: stage.play(script, more) });
  if (n.id === 'llega' || n.id === 'llega-cedido') return he ? show(pickBy(T.SIGNED, seed), { from: n.vars.from ? `Llega de: ${n.vars.from}.` : '' }) : null;
  if (n.id === 'firmado') { const c = dt(st).trade.coming?.find((x) => x.name === n.vars.who); const q = c && clubOf(st, c.clubId).squad.find((x) => x.id === c.playerId); return q ? { big: false, beats: new Stage(club, voicesOf(st, club, q), { ...varsOf(st, club), ...n.vars }).play(T.SIGNED_AHEAD) } : null; }
  if (n.id === 'vendido' || n.id === 'sale-cedido') return he ? show(pickBy(T.SOLD, seed), { to: n.vars.club ?? '' }) : null;
  if (n.id === 'renovado') return he ? show(pickBy(T.RENEWED, seed)) : null;
  if (n.id === 'baja') return he ? asked(game, show(T.RELEASED), stage, 'baja') : null;
  if (n.id === 'sube') return he ? show(pickBy(T.RAISED, seed)) : null;
  if (n.id === 'obras') return asked(game, show(T.WORKS), stage, 'obras');
  if (n.id === 'ayudante') {
    const voices = { ...voicesOf(st, club), ayudante: { name: n.vars.who!, look: { skin: seed % 6, hair: seed % 7, hairColor: seed % 5 }, wear: 'chandal' as const } };
    return { big: false, beats: new Stage(club, voices, { ...varsOf(st, club), who: n.vars.who!, role: noteText(st, n).split(': ').at(-1)!.replace(/\.$/, '').replace(/^./, (c) => c.toUpperCase()) }).play(pickBy(T.HIRED, seed)) };
  }
  if (n.id === 'ultimatum') return asked(game, show(T.ULTIMATUM, {}, true), stage, 'ultimatum');
  if (n.id === 'titulo') {
    const party = toned(st, stage, SCENE_EFFECTS.party, T.TITLE_SAY);
    return { ...show(pickBy(T.TITLE_WON, seed), { competition: noteText(st, n).split(': ').at(-1)!.replace(/!$/, '') }, true), reply: (id) => { const out = party(id as Tone); game.keep(); return out; } };
  }
  return null;
}
function called(st: CareerState, n: DtNote): Scene {
  const club = clubOf(st, dt(st).offers.find((o) => clubOf(st, o.clubId).identity.name === n.vars.club)?.clubId ?? st.player.clubId);
  return { big: true, beats: new Stage(club, voicesOf(st, club), { ...varsOf(st, club), club: n.vars.club ?? '' }).play(pickBy(T.CALLED, dt(st).clock)) };
}

/** El partido que no has jugado, contado por la radio. */
function matchDay(st: CareerState, was: DtBefore): Scene | null {
  const r = st.lastReport;
  const club = was.clubId ? clubOf(st, was.clubId) : null;
  if (!r || !club) return null;
  const voices = voicesOf(st, club);
  const stage = new Stage(club, voices, varsOf(st, club));
  const d = marginOf(r, club.id);
  const beats = stage.play([{ at: 'estadio', with: ['yo', 'ayudante'], by: 'radio', shot: 'medio', sound: 'silbato', say: pickBy(AWARDED.bench, dt(st).clock) }]);
  beats[0]!.ticker = tickerOf(st, r, club.id);
  const c = dt(st).clock;
  if (Math.abs(d) >= 3 || isDerby(r.home, r.away) || c % REMARK_EVERY === 0) beats.push(...stage.play([{ at: 'vestuario', with: ['yo', 'capi', 'joven'], by: 'yo', say: pickBy(T.AFTER_SIM[moodOf(d)], c), ...(d < 0 ? { pose: { capi: 'cabizbajo' as const, joven: 'hundido' as const } } : {}) }]));
  return { big: false, beats };
}
/** Varios seguidos: los resultados pasan por la ventanilla del autobús. */
function journey(st: CareerState, was: DtBefore): Scene | null {
  const club = was.clubId ? clubOf(st, was.clubId) : null;
  const games = playedBy(st, was.clubId).filter((f) => !was.played.has(f));
  if (!club || !games.length) return null;
  if (games.length === 1) return matchDay(st, was);
  const stage = new Stage(club, voicesOf(st, club), varsOf(st, club));
  const beats = stage.play([{ at: 'bus', night: true, with: ['yo', 'capi'], shot: 'general', say: 'Autobús, hotel, partido. Autobús, hotel, partido.' }]);
  const nameOf = (id: string) => clubOf(st, id).identity.name;
  beats[0]!.results = games.map((f) => { const d = marginOf({ score: f.score!, home: f.home, away: f.away, penalties: f.penalties } as Parameters<typeof marginOf>[0], club.id); return { home: nameOf(f.home), away: nameOf(f.away), score: f.score!.join('–'), mark: d > 0 ? 'V' : d < 0 ? 'D' : 'E' }; });
  return { big: false, beats };
}

/** El sorteo continental, si vuestro club está. */
function galaOf(game: Game): Scene | null {
  const st = game.state!;
  const club = myClub(st);
  return club && drawScene(st, club.id, new Stage(club, voicesOf(st, club), varsOf(st, club)), (tone) => { const tags = measured(st, () => applyEffect(st, SCENE_EFFECTS.party[tone])); game.keep(); return tags; });
}
/** Lo que merece verse tras una orden. `later` espera a que dejes el informe del partido. */
export function afterDt(game: Game, was: DtBefore | null, cmd: string, arg: string): { now: Scene[]; later: Scene[] } {
  const st = game.state!;
  const m = dt(st);
  const now: (Scene | null)[] = [];
  const later: Scene[] = [];
  if (cmd === 'dt-start') return { now: (m.clubId ? [arrival(game), galaOf(game)] : [waiting(st)]).filter((s) => s !== null), later };
  if (!was) return { now: [], later };
  const old = was.clubId ? clubOf(st, was.clubId) : null;
  const cut = was.note ? m.notes.indexOf(was.note) : m.notes.length;
  const fresh = m.notes.slice(0, cut < 0 ? m.notes.length : cut).reverse();
  if (cmd === 'dt-accept' && m.clubId && m.clubId !== was.clubId) {
    if (old) now.push({ big: true, beats: new Stage(old, voicesOf(st, old), { me: m.name, club: clubOf(st, m.clubId).identity.name }).play(T.MOVED) });
    return { now: [...now, arrival(game)].filter((s) => s !== null), later };
  }
  if (cmd === 'dt-resign' && old && !m.clubId) return { now: [{ big: true, beats: new Stage(old, voicesOf(st, old), varsOf(st, old)).play(T.RESIGNED) }], later };
  if (cmd === 'dt-sim') now.push(matchDay(st, was));
  if (cmd === 'dt-skip') now.push(journey(st, was));
  if (cmd === 'dt-chat') {
    const n = fresh.find((x) => x.id === 'charla' || x.id === 'charla-mal');
    const [tone, id] = [arg.slice(0, arg.indexOf(':')) as keyof typeof T.CHAT, arg.slice(arg.indexOf(':') + 1)];
    const he = old?.squad.find((q) => q.id === id);
    if (n && he && T.CHAT[tone]) {
      const k = seedOf(id) + m.clock;
      const line = T.CHAT[tone];
      const good = n.id === 'charla';
      const beats = new Stage(old!, voicesOf(st, old!, he)).play([{ at: pickBy(T.CHAT_PLACE, k), with: ['yo', 'él'], by: 'yo', say: pickBy(line.say, k) }, { by: 'él', say: pickBy(line[good ? 'good' : 'bad'], k), ...(good ? {} : { pose: { él: 'cabizbajo' as const } }) }]);
      beats[1]!.tags = [{ text: good ? 'Su ánimo sube' : 'No era lo que necesitaba', good }];
      now.push({ big: false, beats });
    }
  }
  // De lo más importante a lo menos, y nunca más de dos seguidas.
  const told = fresh.map((n) => ({ n, scene: n.id === 'oferta' ? called(st, n) : noteScene(st, n, was, game) })).filter((x): x is { n: DtNote; scene: Scene } => x.scene !== null).sort((a, b) => Number(b.scene.big) - Number(a.scene.big));
  const seen = new Set<string>();
  for (const { n, scene } of told) { if (seen.has(n.id) || seen.size > 1) continue; seen.add(n.id); if (m.phase === 'informe' && n.id !== 'titulo') later.push(scene); else now.push(scene); }
  if (m.phase === 'despido' && was.phase !== 'despido' && old) now.push({ big: true, beats: new Stage(old, voicesOf(st, old), varsOf(st, old)).play(T.FIRED) });
  if (m.phase === 'cierre' && was.phase !== 'cierre' && old) {
    const v = dtReviewView(st);
    if (v?.club && v.fired) now.push({ big: true, beats: new Stage(old, voicesOf(st, old), varsOf(st, old)).play(T.FIRED) });
    else if (v?.club) { const top = v.goals[0]; const how = v.board < 45 ? 'mal' : top?.state === 'cumplido' && v.board >= 62 ? 'bien' : 'normal'; const stage = new Stage(old, voicesOf(st, old), { ...varsOf(st, old), place: String(v.position), league: v.competition }); now.push(asked(game, { big: true, beats: stage.play(T.YEAR_END[how]) }, stage, how)); }
  }
  if (cmd === 'dt-next' && was.phase === 'cierre' && m.clubId) { const club = myClub(st)!; const stage = new Stage(club, voicesOf(st, club), varsOf(st, club)); now.push(asked(game, { big: true, beats: stage.play(T.NEW_YEAR) }, stage, 'pre'), galaOf(game)); }
  else if (m.clubId && m.clubId === was.clubId && old && m.phase === 'despacho') { const stage = new Stage(old, voicesOf(st, old), varsOf(st, old)); const tie = tieScene(st, old.id, was.ties, stage); now.push(tie && asked(game, tie, stage, 'cruce')); }
  return { now: now.filter((s) => s !== null), later };
}

/** La sala de prensa: pregunta, respuesta y lo que mueve. */
export function pressRoom(game: Game): Scene | null {
  const st = game.state!;
  const club = myClub(st);
  const p = pressView(st).press;
  if (!club || !p) return null;
  const { clock } = dt(st);
  const voices = voicesOf(st, club);
  const stage = new Stage(club, voices, varsOf(st, club));
  const ask: SceneReply[] = p.answers.map((a) => ({ id: a.tone, label: a.say, hint: a.name }));
  return {
    big: false, beats: stage.play([{ ...pickBy(T.TO_PRESS, clock), title: p.when }, { by: 'prensa1', shot: 'medio', say: p.ask, ask }]),
    reply: (id) => {
      const say = p.answers.find((a) => a.tone === id)!.say;
      const tags = measured(st, () => game.dt.press(id as Tone));
      return stage.play([{ by: 'yo', shot: 'cerca', sound: 'flash', say }]).map((b) => ({ ...b, tags }));
    },
  };
}
/** Un imprevisto: alguien viene a contártelo y espera respuesta. */
export function urgentScene(game: Game, key: string): Scene | null {
  const st = game.state!;
  const club = myClub(st);
  const mail = dt(st).press.inbox.find((x) => x.key === key);
  const v: MailView | undefined = pressView(st).urgent.find((x) => x.key === key);
  if (!club || !mail || !v) return null;
  const [he, other] = mail.who.map((id) => club.squad.find((q) => q.id === id));
  const set = T.EVENT_STAGE[mail.id as keyof typeof T.EVENT_STAGE];
  const voices = voicesOf(st, club, he, other);
  // Aquí el agente es el del otro.
  voices.agente = { ...voices.agente!, name: he ? `Agente de ${he.name}` : 'Un agente' };
  const stage = new Stage(club, voices, varsOf(st, club));
  return {
    big: false, must: true,
    beats: stage.play([{ at: set.at, with: set.with, by: set.by, title: v.title, shot: 'medio', sound: 'puerta', say: v.text, ...(set.night ? { night: true } : {}), ask: v.options.map((o) => ({ id: String(o.n), label: o.name, ...(o.hint ? { hint: o.hint } : {}) })) }]),
    reply: (id) => {
      game.dt.mail(key, Number(id));
      const after = dt(st).press.inbox.find((x) => x.key === key);
      if (after?.choice === undefined) return [];
      const changes = inboxView(st).mails.find((x) => x.key === key)!.changes;
      const how = after.luck ?? 'sin';
      return stage.play([{ shot: 'medio', say: pickBy(T.EVENT_END[how], dt(st).clock) }]).map((b) => ({ ...b, tags: changes }));
    },
  };
}
