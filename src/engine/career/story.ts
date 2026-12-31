import { givePoints } from './skills.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import { ROLES } from '../../config/roles.ts';
import type { CareerState, Deeds, Fixture, GoalId, Moment, Nemesis, Position, PressId, PressItem, Rival, RoleId, Story } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { streamRng, type Rng } from '../core/rng.ts';
import { currentSlot, fixturesOf, standings, winnerOf } from './schedule.ts';
import { clubOf, inLeague, makeSquadPlayer, pick, pushLog, userOvr, isMinor } from './world.ts';
import { deedDone, guards, roleOf } from './roles.ts';
import { train } from './week.ts';

const S = BALANCE_CONFIG.story;
export const NEMESIS_ID = 'nemesis';

/** Azar propio: la historia no altera los dados del resto de la carrera. */
const dice = (st: CareerState, salt: number): Rng => streamRng(st.seed, 'drama', 100_000 + st.season.year * 4_000 + st.season.cursor * 40 + salt);
export const isDerby = (a: string, b: string): boolean => S.derbies.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Historia de la partida; si viene de un guardado antiguo, empieza ahora. */
export function storyOf(st: CareerState): Story {
  if (st.story) return st.story;
  const p = st.player;
  const rng = dice(st, 1);
  const names = st.clubs.filter((c) => c.id !== p.clubId && inLeague(c)).flatMap((c) => c.squad).map((q) => q.name.split(' '));
  // Delanteros y extremos compiten con otro igual; a los de atrás les toca frenar a un goleador.
  const position: Position = p.archetype === 'EXT' ? 'ED' : p.archetype === 'MC' ? 'MC' : 'DC';
  const nemesis: Nemesis = {
    name: `${pick(rng, names)[0]} ${pick(rng, names).at(-1)}`, position, birth: { year: p.birth.year, week: 12 }, ovr: clamp(userOvr(st) + 3, 50, 96), clubId: '',
    look: { skin: Math.floor(rng() * 6), hair: 3 + Math.floor(rng() * 4), hairColor: Math.floor(rng() * 6) },
    season: { goals: 0, assists: 0 }, career: { goals: 0, assists: 0 }, titles: 0, golden: 0, versus: { won: 0, drawn: 0, lost: 0 }, retired: false,
  };
  st.story = { goal: null, streak: 0, completed: 0, nemesis, press: [], moments: [], seen: [] };
  settleNemesis(st, rng);
  if (st.history.length === 0 && p.career.appearances === 0) addMoment(st, { type: 'bienvenida', clubId: p.clubId, year: st.date.year });
  return st.story;
}

const ONCE = ['bienvenida', 'nemesis', 'debut', 'primer-gol', 'primer-cero'];
export function addMoment(st: CareerState, moment: Moment): void {
  const story = storyOf(st);
  if (ONCE.includes(moment.type)) { if (story.seen.includes(moment.type)) return; story.seen.push(moment.type); }
  story.moments.push(moment);
  if (story.moments.length > S.momentLimit) story.moments.shift();
}
export function dismissMoment(st: CareerState): void { storyOf(st).moments.shift(); }

/** Lo coloca en la plantilla de un club de su nivel, a ser posible en tu liga. */
function settleNemesis(st: CareerState, rng: Rng): void {
  const n = st.story!.nemesis;
  const own = clubOf(st, st.player.clubId);
  const young = ageAt(n.birth, st.date) < 18;
  const options = st.clubs.filter((c) => inLeague(c) && c.id !== own.id && !isMinor(c) && (c.tier === 5) === young);
  const cost = new Map(options.map((c) => [c.id, Math.abs(c.ovr - n.ovr + 1) - (c.competitionId === own.competitionId ? S.nemesis.sameLeague : 0) - (c.id === n.clubId ? 2 : 0) + rng() * 4]));
  const next = options.sort((a, b) => cost.get(a.id)! - cost.get(b.id)!)[0]!;
  const old = st.clubs.find((c) => c.squad.some((q) => q.id === NEMESIS_ID));
  if (old && old.id !== next.id) releaseNemesis(st, rng);
  n.clubId = next.id;
  const at = next.squad.findIndex((q) => q.id === NEMESIS_ID);
  const same = next.squad.filter((q) => q.position === n.position);
  const out = at >= 0 ? next.squad[at]! : (same.length ? same : next.squad.filter((q) => q.position !== 'POR')).reduce((a, b) => (b.ovr < a.ovr ? b : a));
  next.squad[next.squad.indexOf(out)] = { id: NEMESIS_ID, name: n.name, birth: { ...n.birth }, position: n.position, jersey: out.jersey, ovr: n.ovr, potential: 97, look: { ...n.look } };
}
/** Cambia al rival inventado por uno con nombre propio: el de verdad, en su club, o el de otra época, con tu edad. */
export function adoptRival(st: CareerState, r: Rival, young: boolean): void {
  const n = storyOf(st).nemesis;
  const rng = dice(st, 3);
  const at = young ? undefined : st.clubs.find((c) => inLeague(c) && !isMinor(c) && c.tier !== 5 && c.id !== st.player.clubId && c.squad.some((q) => q.name === r.name));
  releaseNemesis(st, rng);
  Object.assign(n, { name: r.name, look: r.look, position: ['DC', 'EI', 'ED', 'MCO', 'MC'].includes(r.position) ? r.position : 'MC', titles: r.titles, golden: r.golden, career: { goals: r.goals, assists: r.assists }, clubId: '' });
  if (young) {
    // El de hoy, si sigue jugando, no puede compartir campo con el de veinte años.
    for (const c of st.clubs) c.squad = c.squad.map((q, i) => (q.name === r.name ? { ...q, id: `${c.id}-${q.jersey}-j${i}`, name: `${pick(rng, c.squad).name.split(' ')[0]} ${pick(rng, c.squad).name.split(' ').at(-1)}`, ovr: Math.min(q.ovr, c.ovr) } : q));
  }
  if (!at) { settleNemesis(st, rng); return; }
  const i = at.squad.findIndex((q) => q.name === r.name);
  const real = at.squad[i]!;
  Object.assign(n, { birth: { ...real.birth }, ovr: real.ovr, clubId: at.id, until: Math.max(S.nemesis.retireAge, ageAt(real.birth, st.date) + 2) });
  at.squad[i] = { ...real, id: NEMESIS_ID };
}
/** Su hueco lo ocupa un canterano. */
export function releaseNemesis(st: CareerState, rng: Rng): void {
  for (const c of st.clubs) {
    const i = c.squad.findIndex((q) => q.id === NEMESIS_ID);
    if (i < 0) continue;
    const q = c.squad[i]!;
    const words = c.squad.filter((x) => x !== q).map((x) => x.name.split(' '));
    const pool = { firstNames: words.map((w) => w[0]!), lastNames: words.map((w) => w.at(-1)!) };
    c.squad[i] = makeSquadPlayer(`${c.id}-${q.jersey}-${st.date.year}r`, q.position, c.baseOvr - 2, c.tier === 5 ? 15 : 19, st.date.year, q.jersey, pool, rng);
  }
}

export interface Facts { score: [number, number]; minutes: number; goals: number; assists: number; rating: number; red: boolean; cleanSheet: boolean; nemesisGoals?: number; deeds?: Deeds }
interface Outcome { mine: string; other: string; gf: number; ga: number; won: boolean; lost: boolean }

/** Abre la semana: encargo del DT y, si toca, la previa de una final. */
export function openWeek(st: CareerState, f: Fixture, role: 'titular' | 'banquillo' | 'fuera', mine: string): void {
  const story = storyOf(st);
  const key = `${st.season.year}-${st.season.cursor}`;
  if (story.goal?.key === key) return;
  const slot = currentSlot(st)!;
  const other = f.home === mine ? f.away : f.home;
  if (slot.kind !== 'L' && f.group === undefined && fixturesOf(st, slot).filter((x) => x.competitionId === f.competitionId).length === 1) addMoment(st, { type: 'final', clubId: mine, otherId: other, competitionId: f.competitionId, year: st.season.year + 1 });
  if (!story.nemesis.retired && story.nemesis.clubId === other && role !== 'fuera') addMoment(st, { type: 'nemesis', clubId: mine, otherId: other, year: st.season.year });
  story.goal = null;
  if (role === 'fuera') return;
  const rng = dice(st, 2);
  const kind = roleOf(st);
  let id: GoalId;
  if (isDerby(mine, other)) id = 'derbi';
  else if (!story.nemesis.retired && story.nemesis.clubId === other) id = 'duelo';
  else if (role === 'banquillo') id = pick(rng, ROLES[kind].bench);
  // A quien ataca y está en racha se le pide más.
  else id = pick(rng, !guards(kind) && kind !== 'MC' && st.player.form > 0.35 ? [...ROLES[kind].goals, 'doblete', 'doblete'] : ROLES[kind].goals);
  story.goal = { id, level: S.level[id], key };
}

export function goalDone(id: GoalId, x: Pick<Facts, 'goals' | 'assists' | 'rating' | 'cleanSheet' | 'deeds'> & { ga: number; role: RoleId }, won: boolean): boolean {
  switch (id) {
    case 'gol': return x.goals >= 1;
    case 'doblete': return x.goals >= 2;
    case 'asistencia': return x.assists >= 1;
    case 'participar': return x.goals + x.assists >= 1;
    case 'nota': return x.rating >= S.ratingTarget;
    case 'cero': return x.cleanSheet;
    case 'candado': return x.ga <= 1;
    case 'paradas': case 'robos': case 'crear': case 'desborde': return deedDone(x.role, id, x.deeds) === true;
    case 'victoria': case 'derbi': case 'duelo': return won;
  }
}
/** Lo que se cobra al cumplir, para enseñarlo antes del partido. */
export const goalReward = (st: CareerState, level: number) => ({
  money: Math.round(st.contract.weeklyWage * S.reward.wage * level), coach: S.reward.coach * level, fans: S.reward.fans * level, morale: S.reward.morale * level,
});

/** Tras tu partido: encargo, duelo con tu rival, titulares y primeras veces. */
export function tellMatch(st: CareerState, f: Fixture, x: Facts, mine: string): void {
  const story = storyOf(st);
  const p = st.player;
  const report = st.lastReport!;
  const home = f.home === mine;
  const [gf, ga] = home ? f.score! : [f.score![1], f.score![0]];
  const won = winnerOf(f) === mine && (gf > ga || f.penalties !== null);
  const o: Outcome = { mine, other: home ? f.away : f.home, gf, ga, won, lost: !won && (gf < ga || f.penalties !== null) };
  if (story.goal && x.minutes > 0) {
    const done = goalDone(story.goal.id, { ...x, ga, role: roleOf(st) }, won);
    report.goal = { id: story.goal.id, level: story.goal.level, done };
    if (done) {
      const r = goalReward(st, story.goal.level);
      const up = (v: number, by: number) => clamp(v + by, 0, 100);
      p.bank += r.money; st.careerEarnings += r.money;
      p.relationships.coach = up(p.relationships.coach, r.coach);
      p.relationships.fans = up(p.relationships.fans, r.fans);
      p.morale = up(p.morale, r.morale);
      story.completed++;
      if (++story.streak % S.streak === 0) { train(st, 'tecnica', S.streakTraining); report.notes.push(`🎯 ${story.streak} objetivos seguidos: mejoras y ganas un punto de jugada.`); givePoints(st, 1); }
    } else story.streak = 0;
  }
  const rival = story.nemesis;
  const duel = !rival.retired && rival.clubId === o.other;
  if (duel && x.minutes > 0) rival.versus[o.won ? 'won' : o.lost ? 'lost' : 'drawn']++;
  if (x.minutes <= 0) return;
  const id = headline(roleOf(st), x, o, duel);
  report.press = write(st, id, { clubId: mine, otherId: o.other, score: [gf, ga], goals: id === 'parador' ? x.deeds!.saves : id === 'ladron' ? x.deeds!.steals : x.goals, assists: x.assists });
  if (clubOf(st, p.clubId).tier < 5 && mine === p.clubId) {
    addMoment(st, { type: 'debut', clubId: mine, otherId: o.other, year: st.date.year });
    if (x.goals > 0) addMoment(st, { type: 'primer-gol', clubId: mine, otherId: o.other, year: st.date.year });
    const last = roleOf(st);
    if (x.cleanSheet && x.minutes >= 60 && (last === 'POR' || last === 'DFC')) addMoment(st, { type: 'primer-cero', clubId: mine, otherId: o.other, year: st.date.year });
  }
}

/** Lo más noticiable primero. */
function headline(role: RoleId, x: Facts, o: Outcome, duel: boolean): PressId {
  if (x.red) return 'expulsion';
  if (x.goals >= 3) return 'hat-trick';
  if (duel && o.won) return 'duelo-ganado';
  if (isDerby(o.mine, o.other) && (o.won || o.lost)) return o.won ? 'derbi-ganado' : 'derbi-perdido';
  if (duel && o.lost) return 'duelo-perdido';
  if (x.goals === 2) return 'doblete';
  if ((x.deeds?.saves ?? 0) >= S.headline.saves) return 'parador';
  if (x.rating >= 8.8) return 'exhibicion';
  if (guards(role) && role !== 'POR' && (x.deeds?.steals ?? 0) >= S.headline.steals) return 'ladron';
  if (x.goals === 1) return o.won && o.gf - o.ga === 1 ? 'decisivo' : 'gol';
  if (x.assists > 0) return 'asistente';
  if (o.gf - o.ga >= 3) return 'goleada';
  if (o.ga - o.gf >= 3) return 'paliza';
  if (x.cleanSheet && guards(role)) return 'muro';
  return x.rating < 5.8 ? 'gris' : 'solido';
}

function write(st: CareerState, id: PressId, facts: Pick<PressItem, 'clubId' | 'otherId' | 'score' | 'goals' | 'assists'>): PressItem {
  const item: PressItem = { id, variant: Math.floor(dice(st, 3 + id.length)() * 12), date: { ...st.date }, ...facts };
  const { press } = storyOf(st);
  press.unshift(item);
  press.length = Math.min(press.length, S.pressLimit);
  return item;
}

/** Los partidos de tu rival cuentan aunque no lo veas. */
export function followNemesis(st: CareerState, played: readonly Fixture[], live: { fixture: Fixture; goals: number } | null): void {
  const n = storyOf(st).nemesis;
  if (n.retired) return;
  const f = played.find((x) => x.score && (x.home === n.clubId || x.away === n.clubId));
  if (!f?.score) return;
  const rng = dice(st, 20);
  const team = f.score[f.home === n.clubId ? 0 : 1];
  const edge = 1 + (n.ovr - clubOf(st, n.clubId).ovr) * 0.05;
  const [g, a] = S.nemesis.share[n.position === 'DC' ? 'DC' : n.position === 'MC' ? 'MC' : 'EXT'];
  let goals = 0, assists = 0;
  for (let i = 0; i < team; i++) { const r = rng(); if (r < g * edge) goals++; else if (r > 1 - a * edge) assists++; }
  if (live?.fixture === f) goals = live.goals;
  for (const line of [n.season, n.career]) { line.goals += goals; line.assists += assists; }
}

/** ¿Se lleva este año tu rival el Balón de Oro? */
export function rivalShines(st: CareerState, golden: boolean): boolean {
  const n = storyOf(st).nemesis;
  return !n.retired && !golden && n.ovr >= S.nemesis.goldenOvr && clubOf(st, n.clubId).tier <= 2 && dice(st, 31)() < S.nemesis.goldenChance;
}
/** Fin de curso: títulos y evolución del rival. */
export function closeStorySeason(st: CareerState, rivalGolden: boolean, champions: ReadonlySet<string>): void {
  const story = storyOf(st);
  const n = story.nemesis;
  const rng = dice(st, 30);
  const before = clubOf(st, n.clubId);
  if (!n.retired) {
    if (champions.has(n.clubId)) { n.titles++; if (before.tier < 5) write(st, 'rival-titulo', rivalFacts(n)); }
    if (rivalGolden) { n.golden++; write(st, 'rival-oro', rivalFacts(n)); }
  }
  if (n.retired) return;
  const age = ageAt(n.birth, st.date);
  if (age >= (n.until ?? S.nemesis.retireAge)) {
    releaseNemesis(st, rng);
    n.retired = true;
    write(st, 'rival-retiro', rivalFacts(n));
    pushLog(st, `👋 ${n.name}, tu rival de siempre, cuelga las botas.`);
    return;
  }
  // Nunca se descuelga del todo: crece contigo, a veces por delante y a veces por detrás.
  const target = userOvr(st) + (rng() - 0.45) * S.nemesis.spread;
  n.ovr = Math.round(clamp(n.ovr + clamp(target - n.ovr, -3, 7), 50, 96));
  n.season = { goals: 0, assists: 0 };
  settleNemesis(st, rng);
  if (n.clubId !== before.id && age >= 18) { write(st, 'rival-ficha', rivalFacts(n)); pushLog(st, `👀 ${n.name} ficha por ${clubOf(st, n.clubId).identity.name}.`); }
}
const rivalFacts = (n: Nemesis) => ({ clubId: n.clubId, otherId: n.clubId, score: [0, 0] as [number, number], goals: n.season.goals, assists: n.season.assists });

/** Campeones de liga de este curso. */
export const leagueChampions = (st: CareerState): Set<string> =>
  new Set([...new Set(st.clubs.filter(inLeague).map((c) => c.competitionId))].map((id) => standings(st, id)[0]!.clubId));
