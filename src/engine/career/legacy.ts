import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, FameStep, Legacy } from '../../types/index.ts';
import { memoryOf, note } from './memory.ts';
import { addMoment, storyOf } from './story.ts';
import { clubOf, pushLog } from './world.ts';

const L = BALANCE_CONFIG.legacy;
export const legacyOf = (st: CareerState): Legacy => (st.legacy ??= { done: [], fame: {}, broken: [] });
/** Récords del mundo real llevados al número de partidos que se juegan aquí. */
export const adapted = (goals: number): number => Math.round(goals * L.calendar);

export function clubTotals(st: CareerState, clubId: string) {
  const lines = st.history.filter((h) => h.clubId === clubId).map((h) => h.stats);
  if (st.phase !== 'retirado' && st.player.clubId === clubId) lines.push(st.player.season);
  const sum = (key: 'goals' | 'assists' | 'appearances' | 'cleanSheets') => lines.reduce((n, l) => n + l[key], 0);
  return { goals: sum('goals'), assists: sum('assists'), appearances: sum('appearances'), cleanSheets: sum('cleanSheets'), titles: st.honours.filter((h) => h.clubId === clubId && ['liga', 'copa', 'continental', 'libertadores', 'europa-league', 'conference', 'mundial-clubes'].includes(h.type)).length };
}
/** Cuánto pesas en la historia de un club. Los defensas también tienen estatua. */
export function fameScore(st: CareerState, clubId: string): number {
  const t = clubTotals(st, clubId);
  return Math.round(t.appearances * L.perMatch + t.goals * L.perGoal + t.assists * L.perAssist + t.cleanSheets * L.perCleanSheet + t.titles * L.perTitle);
}
export const seasonsAt = (st: CareerState, clubId: string): number => new Set(st.history.filter((h) => h.clubId === clubId).map((h) => h.year)).size;

/** Valor actual de cada contador de logros. */
export function tally(st: CareerState): Record<string, number> {
  const p = st.player;
  const count = (type: string) => st.honours.filter((h) => h.type === type).length;
  const pro = [...new Set([...st.history.map((h) => h.clubId), p.clubId])].filter((id) => { const c = st.clubs.find((x) => x.id === id); return c?.tier !== 5 && !c?.parentId; });
  const years = new Map<number, { goals: number; rated: number; n: number }>();
  for (const h of [...st.history.map((x) => ({ year: x.year, s: x.stats })), ...(st.phase === 'retirado' ? [] : [{ year: st.season.year, s: p.season }])]) {
    const y = years.get(h.year) ?? { goals: 0, rated: 0, n: 0 };
    y.goals += h.s.goals; y.rated += (h.s.averageRating ?? 0) * h.s.appearances; y.n += h.s.appearances;
    years.set(h.year, y);
  }
  const triple = st.honours.some((h) => h.type === 'liga' && ['copa', 'continental'].every((t) => st.honours.some((o) => o.type === t && o.year === h.year)));
  const parent = st.lineage?.ancestors.at(-1);
  return {
    goles: p.career.goals, asistencias: p.career.assists, partidos: p.career.appearances, porteriaCero: p.career.cleanSheets,
    golesCurso: Math.max(0, ...[...years.values()].map((y) => y.goals)), nota: Math.max(0, ...[...years.values()].filter((y) => y.n >= 15).map((y) => y.rated / y.n)),
    ligas: count('liga'), copas: count('copa'), europas: count('continental'), libertadores: count('libertadores'), uel: count('europa-league'), uecl: count('conference'), mundoClubes: count('mundial-clubes'), seleccion: count('seleccion'), oros: count('balon-de-oro'), botas: count('bota-de-oro'), triplete: Number(triple),
    caps: p.internationalCaps, clubes: pro.length, unSoloClub: Math.max(0, ...pro.map((id) => seasonsAt(st, id))), fama: Math.max(0, ...Object.values(legacyOf(st).fame)), records: legacyOf(st).broken.length,
    promesas: memoryOf(st).kept, duelos: storyOf(st).nemesis.versus.won, seguidores: st.social?.followers ?? 0, dinero: p.bank, jugadas: st.skills?.known.length ?? 0, ovr: p.peakOvr,
    veterano: p.season.appearances > 0 ? st.date.year - p.birth.year : 0, curado: p.injuryHistory.length, superar: parent && p.career.goals > parent.goals ? 1 : 0,
  };
}

export interface Goals { achievements: readonly { id: string; name: string; key: string; need: number }[]; clubs: Record<string, { goals: number }>; nations: Record<string, { goals: number }>; fame: readonly string[] }
/** Después de cada partido y curso. Devuelve los avisos nuevos. */
export function checkLegacy(st: CareerState, goals: Goals): string[] {
  const l = legacyOf(st);
  const out: string[] = [];
  const { clubId, nationality } = st.player;
  const club = clubOf(st, clubId);
  const year = st.date.year;
  if (club.tier !== 5 && !club.parentId) {
    const score = fameScore(st, clubId);
    const step = L.steps.filter((x) => score >= x).length as FameStep;
    if (step > (l.fame[clubId] ?? 0)) {
      l.fame[clubId] = step;
      out.push(`🏛️ ${goals.fame[step]} en ${club.identity.name}.`);
      note(st, `${goals.fame[step]} en ${club.identity.name}.`);
      if (step === 4) addMoment(st, { type: 'estatua', clubId, year });
    }
  }
  const beat = (key: string, mine: number, record: { goals: number } | undefined, at: string) => {
    if (!record || l.broken.includes(key) || mine <= adapted(record.goals)) return;
    l.broken.push(key);
    note(st, `Récord histórico: máximo goleador de ${clubOf(st, at).identity.name}.`);
    addMoment(st, { type: 'record', clubId: at, year });
  };
  beat(`club:${clubId}`, clubTotals(st, clubId).goals, goals.clubs[clubId], clubId);
  beat('seleccion', st.national?.goals ?? 0, goals.nations[nationality], `nat-${nationality}`);
  const now = tally(st);
  for (const a of goals.achievements) {
    if (l.done.some((d) => d.id === a.id) || (now[a.key] ?? 0) < a.need) continue;
    l.done.push({ id: a.id, year });
    out.push(`🏅 Logro: ${a.name}.`);
  }
  for (const text of out) pushLog(st, text);
  return out;
}
