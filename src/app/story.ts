import { CHAPTERS, DARE_TEXT } from '../data/journey.ts';
import { MISSION_TEXT } from '../data/plots.ts';
import { currentPlot } from '../engine/career/plot.ts';
import { DEED_NEED, DEED_OF } from '../config/roles.ts';
import { KEEPER_WELCOME } from '../data/roles.ts';
import { needOf, roleOf } from '../engine/career/roles.ts';
import { withNeed } from './roles.ts';
import { ORIGIN_TEXT } from '../data/origins.ts';
import { DRILL_TEXT, GOAL_TEXT, MOMENTS, PRESS, WORLD } from '../data/story.ts';
import { PRESS_REACTIONS, REACTIONS, TEMPER_TEXT } from '../data/talks.ts';
import { ageAt } from '../engine/core/calendar.ts';
import { goalDone, goalReward, isDerby, NEMESIS_ID } from '../engine/career/story.ts';
import { nextUserFixture } from '../engine/career/schedule.ts';
import { clubOf, userOvr } from '../engine/career/world.ts';
import type { Conversation } from '../engine/career/talk.ts';
import { drillQuality, isTutorial, type Drill } from '../engine/match/drills.ts';
import type { CareerState, Dare, DramaEffects, MatchState, PressItem } from '../types/index.ts';
import { competitionName, euros } from './labels.ts';
import { clubView } from './views.ts';

export type { Conversation };

const fill = (text: string, values: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');
const nameOf = (st: CareerState, id: string): string => clubOf(st, id).identity.name;

export function goalView(st: CareerState) {
  const goal = st.story?.goal;
  if (!goal) return null;
  const r = goalReward(st, goal.level);
  return {
    text: fill(withNeed(st, goal.id, GOAL_TEXT[goal.id]), { nemesis: st.story!.nemesis.name }), stars: goal.level, streak: st.story!.streak % 3,
    reward: `+${euros(r.money)} · DT +${Math.round(r.coach)} · Afición +${Math.round(r.fans)}`,
  };
}
export const resultGoal = (st: CareerState) => {
  const g = st.lastReport?.goal;
  return g ? { done: g.done, text: fill(withNeed(st, g.id, GOAL_TEXT[g.id]), { nemesis: st.story!.nemesis.name }) } : null;
};
/** Cómo va el encargo durante el partido. Lo que puede torcerse solo se confirma al final. */
export function liveGoal(st: CareerState, m: MatchState) {
  const goal = st.story?.goal;
  const me = m.players.find((p) => p.id === m.userId);
  if (!goal || !me) return null;
  const plot = currentPlot(st);
  const [mine, other] = me.side === 'local' ? [m.teams.local.goals, m.teams.visitante.goals] : [m.teams.visitante.goals, m.teams.local.goals];
  const role = roleOf(st);
  const deed = DEED_OF[goal.id];
  const count = deed && m.flow ? ` (${m.flow.deeds[deed]}/${needOf(role, goal.id)})` : '';
  return {
    text: [goalView(st)!.text + count, ...(plot && m.plot ? [withNeed(st, plot.mission, MISSION_TEXT[plot.mission]).replaceAll('{who}', plot.who!.name)] : [])].filter((t, i, all) => all.indexOf(t) === i).join(' · '), sure: deed !== undefined || ['gol', 'asistencia', 'participar', 'doblete'].includes(goal.id),
    done: goalDone(goal.id, { goals: me.goals, assists: me.assists, rating: me.rating, cleanSheet: other === 0, ga: other, role, ...(m.flow ? { deeds: m.flow.deeds } : {}) }, mine > other),
  };
}

/** El reto sorpresa manda en el rótulo mientras está vivo. */
export const dareView = (d: Dare | null) => (d ? { text: DARE_TEXT[d.id].replace('{n}', String(DEED_OF[d.id] ? DEED_NEED[DEED_OF[d.id]!].dare : '')), done: d.state === 'hecho', lost: d.state === 'fallado' } : null);
export function pressView(st: CareerState, item: PressItem) {
  const list = PRESS[item.id];
  const [title, text] = list[item.variant % list.length]!;
  const values = {
    me: st.player.name, club: nameOf(st, item.clubId), rival: nameOf(st, item.otherId), score: item.score.join('–'), n: String(item.goals), a: String(item.assists),
    nemesis: st.story!.nemesis.name, dt: clubOf(st, item.clubId).coachName,
  };
  return { title: fill(title, values), text: fill(text, values) };
}
export const latestPress = (st: CareerState, count: number) => (st.story?.press ?? []).slice(0, count).map((p) => pressView(st, p));

/** Lo que pasa en otros campos, lo último primero. */
export const worldView = (st: CareerState, count: number) => (st.story?.world ?? []).slice(0, count).map((w) => {
  const list = WORLD[w.id];
  const [title, text] = list[w.variant % list.length]!;
  const home = clubOf(st, w.clubId);
  const values = { club: home.identity.name, rival: nameOf(st, w.otherId), score: w.score.join('–'), who: w.who, n: String(w.n), competition: w.id === 'cae-grande' ? 'la copa' : competitionName(st, home.competitionId) };
  return { title: fill(title, values), text: fill(text, values), club: clubView(home) };
});

export function nemesisView(st: CareerState) {
  const n = st.story?.nemesis;
  if (!n) return null;
  const golden = st.honours.filter((h) => h.type === 'balon-de-oro').length;
  const titles = st.honours.filter((h) => !h.type.startsWith('b')).length;
  return {
    name: n.name, club: clubView(clubOf(st, n.clubId)), look: { ...n.look, boots: 0 }, retired: n.retired, age: ageAt(n.birth, st.date),
    jersey: clubOf(st, n.clubId).squad.find((q) => q.id === NEMESIS_ID)?.jersey ?? 9,
    // Con guantes no se compite a goles: tus porterías a cero contra los que mete.
    rows: [['OVR', userOvr(st), n.ovr], ...(roleOf(st) === 'POR' ? [['Tus ceros y sus goles', st.player.season.cleanSheets, n.season.goals], ['En toda la carrera', st.player.career.cleanSheets, n.career.goals]] : [['Goles este curso', st.player.season.goals, n.season.goals], ['Goles en la carrera', st.player.career.goals, n.career.goals]]), ['Títulos', titles, n.titles], ['Balones de Oro', golden, n.golden]] as [string, number, number][],
    versus: n.versus,
  };
}
export function specialMatch(st: CareerState): string | null {
  const f = nextUserFixture(st);
  if (!f) return null;
  if (isDerby(f.home, f.away)) return 'Derbi';
  const n = st.story?.nemesis;
  return n && !n.retired && [f.home, f.away].includes(n.clubId) && n.clubId !== st.player.clubId ? `Duelo con ${n.name}` : null;
}

export function momentView(st: CareerState) {
  const m = st.story?.moments[0];
  if (!m || st.phase === 'informe' || st.pendingDecision) return null;
  const page = m.type === 'capitulo' ? CHAPTERS[(m.chapter ?? 1) - 1] : undefined;
  const t = { ...MOMENTS[m.type], ...(page ? { kicker: `Capítulo ${m.chapter}`, title: page.title, text: page.text } : {}) };
  const nemesis = st.story!.nemesis;
  const winner = m.podium?.at(-1) ?? m.gala?.awards.at(-1)?.nominees[0];
  const from = m.type === 'bienvenida' && st.origin && st.origin !== 'barrio' && clubOf(st, m.clubId).tier !== 5 ? ORIGIN_TEXT[st.origin] : undefined;
  if (from) Object.assign(t, { kicker: from.kicker, title: from.title, text: from.welcome, button: 'Al campo' });
  const values = {
    name: st.player.name, club: nameOf(st, m.clubId), rival: m.otherId ? nameOf(st, m.otherId) : '', competition: m.competitionId ? competitionName(st, m.competitionId, m.clubId.startsWith('nat-') ? null : m.clubId, m.year - 1) : '', year: String(m.year),
    nemesis: nemesis.name, winner: winner?.name ?? '', city: 'La cancha del barrio',
  };
  const parent = m.type === 'bienvenida' ? st.lineage?.ancestors.at(-1) : undefined;
  const text = parent ? `Quince años y un apellido que todos conocen. ${parent.name} marcó ${parent.goals} goles y hoy mira desde la valla. ${nameOf(st, m.clubId)} necesita uno más. ¿Sabes jugar?` : m.type === 'bienvenida' && !from && roleOf(st) === 'POR' ? KEEPER_WELCOME : m.type !== 'gala' || !winner ? t.text : winner.me ? 'Tu nombre en el sobre, la sala en pie y ese balón que pesa más de lo que parece.' : `Esta vez el sobre llevaba otro nombre. Aplaudes. El año que viene hay otra gala.`;
  return {
    type: m.type, kicker: fill(t.kicker, values), title: fill(t.title, values), text: fill(text, values), button: t.button, club: clubView(clubOf(st, m.clubId)), other: m.otherId ? clubView(clubOf(st, m.otherId)) : null,
    podium: m.podium?.map((p) => ({ name: p.name, me: p.me, club: clubView(clubOf(st, p.clubId)) })) ?? null, happy: ['capitulo', 'presentacion', 'primer-gol', 'primer-cero', 'convocatoria', 'campeon', 'record', 'estatua'].includes(m.type) || winner?.me === true,
    nemesisLook: m.type === 'nemesis' ? { ...nemesis.look, boots: 0 } : null, tutorial: m.type === 'bienvenida',
  };
}

const EFFECTS: Record<string, string> = {
  coach: 'DT', dressingRoom: 'Vestuario', fans: 'Afición', press: 'Prensa', board: 'Directiva', innerCircle: 'Los tuyos', morale: 'Moral', energy: 'Energía', charisma: 'Carisma', reputation: 'Fama', form: 'Forma', money: 'Dinero', training: 'Aprendizaje',
};
export const effectList = (e: DramaEffects) => Object.entries(e).filter(([k, v]) => v !== 0 && k !== 'learn').map(([k, v]) => ({ name: EFFECTS[k] ?? k, up: (v as number) > 0 }));

const TALK_TITLE = { 'hablar-dt': 'Despacho del DT', vestuario: 'Vestuario', prensa: 'Rueda de prensa', familia: 'Los tuyos', plaza: 'La plaza del barrio' } as const;
export function talkView(st: CareerState, c: Conversation) {
  const { talk, who, temper, order } = c.rounds[c.step]!;
  const a = c.answer;
  const option = a ? talk.options[a.option]! : null;
  return {
    kind: c.kind, place: TALK_TITLE[c.kind], who, text: talk.text, step: c.step + 1, total: c.rounds.length, last: c.step + 1 === c.rounds.length, club: clubView(clubOf(st, st.player.clubId)),
    temper: c.kind === 'hablar-dt' || c.kind === 'vestuario' ? TEMPER_TEXT[temper] : null,
    look: c.kind === 'familia'
      ? { skin: st.player.appearance.skin, hair: /madre|hermana/.test(who) ? 5 : 1, hairColor: /abuelo/.test(who) ? 4 : st.player.appearance.hairColor, boots: 0 }
      : { skin: who.length % 6, hair: (who.charCodeAt(0) + who.length) % 7, hairColor: who.charCodeAt(1) % 6, boots: 0 },
    options: order.map((i) => ({ index: i, label: talk.options[i]!.label })),
    answer: a && option ? {
      pledged: a.pledged, said: option.label, fit: a.fit, effects: effectList(a.effects),
      reaction: option.reply ?? (c.kind === 'prensa' ? PRESS_REACTIONS[option.tone] : REACTIONS[a.fit + 1]![(talk.text.length + a.option) % 3]!),
    } : null,
  };
}

export function drillView(d: Drill) {
  const t = DRILL_TEXT[d.type];
  const hits = d.results.filter(Boolean).length;
  const quality = drillQuality(d);
  return {
    type: d.type, title: t.title, keys: t.keys, goal: t.steps ? t.steps[Math.min(d.results.length - (d.stage === 'resultado' ? 1 : 0), t.steps.length - 1)]! : t.goal, results: d.results, total: d.total, hits, stage: d.stage,
    verdict: isTutorial(d.type) ? 'Ya sabes lo básico. El resto se aprende jugando.' : quality >= 1.3 ? 'Sesión sobresaliente' : quality >= 0.95 ? 'Buen entrenamiento' : quality >= 0.7 ? 'Se puede hacer mejor' : 'Hoy no era el día',
  };
}
