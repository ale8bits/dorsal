import { JOURNEY } from '../../config/journey.ts';
import { DEED_AIM, DEED_OF, ROLES } from '../../config/roles.ts';
import type { Aim, CareerState, Journey, StatLine } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { streamRng } from '../core/rng.ts';
import { roleOf } from './roles.ts';
import { standings } from './schedule.ts';
import { givePoints } from './skills.ts';
import { sumStats } from './stats.ts';
import { clubOf, pushLog } from './world.ts';

const A = JOURNEY.aims;
export const journeyOf = (st: CareerState): Journey => (st.journey ??= {});
const PRO = ['liga', 'copa', 'continental', 'libertadores', 'europa-league', 'conference', 'mundial-clubes'];

/** Lo que llevas este curso, también si cambiaste de club en invierno. */
export const seasonStats = (st: CareerState): StatLine => sumStats([...st.history.filter((h) => h.year === st.season.year).map((h) => h.stats), st.player.season]);

/** Siete u ocho metas posibles para el curso, medidas con lo que hiciste el anterior. */
export function openAims(st: CareerState): void {
  const rng = streamRng(st.seed, 'drama', 700_000 + st.season.year);
  const level = (): 1 | 2 | 3 => (1 + Math.floor(rng() * 3)) as 1 | 2 | 3;
  const last = sumStats(st.history.filter((h) => h.year === st.season.year - 1).map((h) => h.stats));
  const p = st.player;
  const scaled = (usual: number, past: number, l: number) => Math.max(1, Math.round(Math.max(usual, past * 0.9) * A.scale[l - 1]!));
  const aim = (id: Aim['id'], need: (l: number) => number, l = level()): Aim => ({ id, need: need(l), level: l });
  const club = clubOf(st, p.clubId);
  const rank = 1 + st.clubs.filter((c) => c.competitionId === club.competitionId && c.ovr > club.ovr).length;
  const options = [
    // Las de tu puesto primero.
    ...ROLES[roleOf(st)].aims.map((id) => aim(id, (l) => (id === 'goles' ? scaled(A.goals[p.archetype]!, last.goals, l) : id === 'asistencias' ? scaled(A.assists[p.archetype]!, last.assists, l) : id === 'cero' ? A.sheets[l - 1]! : DEED_AIM[DEED_OF[id]!][l - 1]!))),
    aim('partidos', (l) => A.games[l - 1]!), aim('nota', (l) => A.rating[l - 1]!), aim('puesto', (l) => clamp(rank + 1 - l, 1, 9)), aim('titulo', () => 1, 3), aim('encargos', (l) => A.tasks[l - 1]!),
  ];
  journeyOf(st).aims = { year: st.season.year, options, chosen: [], tasks: st.story?.completed ?? 0 };
}

/** Marca o desmarca una meta mientras quede sitio. */
export function chooseAim(st: CareerState, index: number): boolean {
  const a = st.journey?.aims;
  if (!a || !a.options[index] || aimsLocked(st)) return false;
  if (a.chosen.includes(index)) a.chosen = a.chosen.filter((i) => i !== index);
  else if (a.chosen.length < A.choose) a.chosen.push(index);
  else return false;
  return true;
}
/** Con tres elegidas y un partido jugado ya no se cambian. */
export const aimsLocked = (st: CareerState): boolean => { const a = st.journey?.aims; return !a || (a.chosen.length === A.choose && st.season.teamMatches > 0); };

/** Si no eliges a tiempo, tu agente pone las más asequibles. */
export function defaultAims(st: CareerState): void {
  const a = st.journey?.aims;
  if (!a || a.chosen.length >= A.choose || st.season.teamMatches < A.autoAfter) return;
  const rest = a.options.map((o, i) => ({ i, level: o.level })).filter((o) => !a.chosen.includes(o.i)).sort((x, y) => x.level - y.level);
  while (a.chosen.length < A.choose && rest.length) a.chosen.push(rest.shift()!.i);
}

export function aimValue(st: CareerState, aim: Aim, stats: StatLine = seasonStats(st)): number {
  switch (aim.id) {
    case 'goles': return stats.goals;
    case 'asistencias': return stats.assists;
    case 'cero': return stats.cleanSheets;
    case 'paradas': case 'robos': case 'crear': case 'desborde': return stats.deeds?.[DEED_OF[aim.id]!] ?? 0;
    case 'partidos': return stats.appearances;
    case 'nota': return stats.averageRating ?? 0;
    case 'puesto': return standings(st, clubOf(st, st.player.clubId).competitionId).findIndex((r) => r.clubId === st.player.clubId) + 1;
    case 'titulo': return st.honours.filter((h) => h.year === st.season.year + 1 && PRO.includes(h.type)).length;
    case 'encargos': return (st.story?.completed ?? 0) - (st.journey?.aims?.tasks ?? 0);
  }
}
export const aimMet = (aim: Aim, value: number): boolean => (aim.id === 'puesto' ? value > 0 && value <= aim.need : value >= aim.need);
export const aimPay = (st: CareerState, level: number): number => Math.round(st.contract.weeklyWage * A.wages * level);

/** Fin de curso: se cobra lo cumplido. Las tres juntas dan un punto de jugada. Devuelve las notas del resumen. */
export function closeAims(st: CareerState, stats: StatLine): string[] {
  const a = st.journey?.aims;
  if (!a || a.year !== st.season.year || !a.chosen.length) return [];
  const met = a.chosen.map((i) => a.options[i]!).filter((o) => aimMet(o, aimValue(st, o, stats)));
  const money = met.reduce((n, o) => n + aimPay(st, o.level), 0);
  st.player.bank += money;
  st.careerEarnings += money;
  st.player.reputation = clamp(st.player.reputation + met.reduce((n, o) => n + o.level, 0) * A.reputation * 0.5, 0, 100);
  st.journey!.metAims = { year: a.year, n: met.length };
  const all = met.length === A.choose;
  if (all) { givePoints(st, 1); st.journey!.fullAims = (st.journey!.fullAims ?? 0) + 1; }
  pushLog(st, `🎯 Metas del curso: ${met.length} de ${a.chosen.length}.`);
  return [`🎯 Cumpliste ${met.length} de tus ${a.chosen.length} metas${money ? `: +${money.toLocaleString('es')} €` : ''}${all ? ' y un punto de jugada' : ''}.`];
}
