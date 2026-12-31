import { PLOT as K, PLOTS } from '../../config/plots.ts';
import type { CareerState, Deeds, DramaEffects, Fixture, MissionId, Plot, PlotId, PlotResult, PrepId, RoleId, SheetEvent, SheetPlayer } from '../../types/index.ts';
import { streamRng } from '../core/rng.ts';
import { deedDone, missionOf, roleOf } from './roles.ts';
import { applyEffects } from './drama.ts';
import { currentSlot, isNational, standings } from './schedule.ts';
import { teamSheet } from './squads.ts';
import { isDerby, NEMESIS_ID } from './story.ts';
import { clubOf } from './world.ts';

const keyOf = (st: CareerState): string => `${st.season.year}-${st.season.cursor}`;

/** Último resultado contra ellos este curso, a tu favor o en contra; null si no hubo. */
function lastTime(st: CareerState, mine: string, other: string): number | null {
  const f = st.season.fixtures.findLast((x) => x.score && ((x.home === mine && x.away === other) || (x.home === other && x.away === mine)));
  return f?.score ? (f.score[0] - f.score[1]) * (f.home === mine ? 1 : -1) : null;
}

/** Lo que hace distinto a este partido sale de tu carrera: con quién vienes, cómo te llevas y quién hay enfrente. */
function candidates(st: CareerState, f: Fixture, mine: string, other: string, street: boolean): PlotId[] {
  const p = st.player;
  const r = p.relationships;
  const [own, them] = [clubOf(st, mine), clubOf(st, other)];
  const n = st.story?.nemesis;
  const national = isNational(currentSlot(st)!);
  const out: PlotId[] = ['ojeador', 'sombra', 'muralla', 'goleador', 'promesa'];
  if (!street) out.push('cerrojo', 'asfixia', 'barro', 'silbato', 'abierto');
  if (p.energy < 70) out.push('desgaste');
  if (isDerby(mine, other)) out.push('derbi');
  if (n && !n.retired && n.clubId === other) out.push('duelo');
  const last = lastTime(st, mine, other);
  if (last !== null && last < 0) out.push('revancha');
  if (last !== null && last > 0) out.push('te-esperan');
  if (!national && st.history.some((h) => h.clubId === other && h.clubId !== p.clubId)) out.push('ex');
  if (them.ovr - own.ovr >= K.gap) out.push('gigante');
  if (own.ovr - them.ovr >= K.gap) out.push('favorito');
  if (!national) {
    if (r.coach < 45) out.push('examen');
    if (r.dressingRoom < 42) out.push('sin-balon');
    if (r.fans < 40 && f.home === mine) out.push('pitos');
  }
  if (own.competitionId === them.competitionId && f.competitionId === own.competitionId) {
    const table = standings(st, own.competitionId);
    const at = (id: string) => table.findIndex((x) => x.clubId === id);
    const [a, b] = [at(mine), at(other)];
    if ((table[a]?.played ?? 0) >= 5) {
      const low = table.length - 4;
      if (a < 4 && b < 4) out.push('cima');
      if (b >= low && a < low) out.push('hundidos');
      if (a >= low) out.push('al-filo');
    }
  }
  out.push(...ownStories(st, mine));
  const role = roleOf(st);
  return out.filter((id) => { const x = PLOTS[id]; return (!street || x.street) && (!x.only || x.only.includes(role)) && !x.not?.includes(role); });
}
/** Las que cuentan tu puesto y cómo te va en él; las que no son del tuyo se quitan después. */
function ownStories(st: CareerState, mine: string): PlotId[] {
  const out: PlotId[] = ['bombardeo', 'por-alto', 'zaga-nueva', 'marcaje', 'pulso', 'batuta', 'novato'];
  const { season } = st.player;
  const against = st.season.fixtures.filter((x) => x.score && (x.home === mine || x.away === mine)).map((x) => x.score![x.home === mine ? 1 : 0]);
  if (against.length >= K.streak && against.slice(-K.streak).every((n) => n === 0)) out.push('racha-cero');
  if (against.length && against.at(-1)! >= K.beaten && st.lastReport && st.lastReport.minutes > 0) out.push('error');
  if (season.appearances >= K.drought && st.lastReport?.goals === 0 && season.goals < season.appearances * 0.25) out.push('sequia');
  if (season.appearances >= K.drought && (st.lastReport?.goals ?? 0) > 0 && season.goals >= season.appearances * 0.6) out.push('racha-gol');
  return out;
}

/** Abre la semana: de qué va el próximo partido y qué conviene preparar. */
export function openPlot(st: CareerState, f: Fixture, role: 'titular' | 'banquillo' | 'fuera', mine: string, street: boolean): void {
  const key = keyOf(st);
  if (st.plot?.key === key) return;
  const past = st.plot ? [st.plot.id, ...st.plot.past].slice(0, K.memory) : [];
  if (role === 'fuera') { if (st.plot) Object.assign(st.plot, { key, prep: [], fits: [], who: null, past }); return; }
  const other = f.home === mine ? f.away : f.home;
  const rng = streamRng(st.seed, 'drama', 700_000 + st.season.year * 200 + st.season.cursor);
  const list = candidates(st, f, mine, other, street);
  const fresh = list.filter((id) => id === 'derbi' || id === 'duelo' || !past.includes(id));
  const bag = fresh.length ? fresh : list;
  let roll = rng() * bag.reduce((sum, id) => sum + PLOTS[id].weight, 0);
  const id = bag.find((x) => (roll -= PLOTS[x].weight) <= 0) ?? bag[0]!;
  const spec = PLOTS[id];
  const eleven = teamSheet(st, clubOf(st, other), null, street).starters;
  const top = (list: SheetPlayer[], score: (p: SheetPlayer) => number) => list.reduce((a, b) => (score(b) > score(a) ? b : a));
  const best = (score: (p: SheetPlayer) => number, keeper = false) => { const list = eleven.filter((p) => (p.position === 'POR') === keeper); return top(list.length ? list : eleven, score); };
  // Quien va a sufrirte es el que peor defiende de los de atrás.
  const line = eleven.filter((p) => p.position === 'LD' || p.position === 'LI' || p.position === 'DFC');
  const man = spec.mods.rookie && line.length ? top(line, (p) => -p.skill.tackling) : spec.mods.marker ? best((p) => p.skill.tackling) : spec.mods.keeper ? best(() => 0, true)
    : eleven.find((p) => p.id === NEMESIS_ID) ?? best((p) => p.skill.finishing);
  const youth = clubOf(st, st.player.clubId).tier === 5;
  st.plot = {
    key, id, mission: missionOf(roleOf(st), spec.mission, role === 'banquillo', rng), who: { id: man.id, name: man.name },
    fits: spec.fits.map((x): PrepId => (x === 'prensa' && youth ? 'plaza' : x)), prep: [], past,
  };
}

/** Lo que haces en un hueco de la semana se queda para el partido. */
export function prepare(st: CareerState, id: PrepId): void {
  if (st.plot && st.plot.key === keyOf(st) && !st.plot.prep.includes(id)) st.plot.prep.push(id);
}
export const currentPlot = (st: CareerState): Plot | null => (st.plot?.key === keyOf(st) && st.plot.who ? st.plot : null);
/** Lo que la preparación suma a un partido simulado. */
export const prepEdge = (st: CareerState): number => { const x = currentPlot(st); return x ? x.prep.reduce((n, id) => n + K.sim[x.fits.includes(id) ? 1 : 0], 0) : 0; };

export interface PlotFacts { gf: number; ga: number; goals: number; assists: number; rating: number; yellow: boolean; red: boolean; plays?: number; deeds?: Deeds; role?: RoleId; sheet?: SheetEvent[] }
export function missionDone(id: MissionId, x: PlotFacts, who: string | null): boolean {
  const his = who ? (x.sheet ?? []).filter((e) => e.type === 'gol' && e.who === who).length : 0;
  switch (id) {
    case 'ganar': return x.gf > x.ga;
    case 'no-perder': return x.gf >= x.ga;
    case 'gol': return x.goals > 0;
    case 'asistencia': return x.assists > 0;
    case 'participar': return x.goals + x.assists > 0;
    case 'doble': return x.goals + x.assists > 1;
    case 'nota': return x.rating >= K.missionRating;
    case 'secar': return his === 0;
    case 'superar': return x.goals + x.assists > his;
    case 'limpio': return !x.yellow && !x.red && x.rating >= 6.5;
    case 'candado': return x.ga <= 1;
    case 'muro': return x.ga === 0;
    case 'paradas': case 'robos': case 'crear': case 'desborde': return deedDone(x.role ?? 'MC', id, x.deeds) === true;
    // Simulado no hay jugadas que contar: habla la nota.
    case 'repertorio': return x.plays === undefined ? x.rating >= K.missionRating : x.plays >= K.plays;
  }
}
export const plotEffects = (id: PlotId, done: boolean): DramaEffects => PLOTS[id][done ? 'win' : 'lose'];

/** Se acabó: lo que te jugabas se cobra o se paga. */
export function closePlot(st: CareerState, x: PlotFacts): PlotResult | null {
  const plot = currentPlot(st);
  if (!plot) return null;
  const done = missionDone(plot.mission, { role: roleOf(st), ...x }, plot.who?.name ?? null);
  applyEffects(st, plotEffects(plot.id, done));
  return { id: plot.id, mission: plot.mission, who: plot.who?.name ?? null, done, fits: plot.fits, prep: plot.prep };
}
