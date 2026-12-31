import type { CareerState, MatchReport } from '../types/index.ts';
import { clubOf } from '../engine/career/world.ts';
import { competitionName, euros } from './labels.ts';
import { clubView } from './views.ts';

const viewOf = (st: CareerState, r: MatchReport) => {
  const grade = r.rating === null ? '–' : r.rating >= 9 ? 'A+' : r.rating >= 8 ? 'A' : r.rating >= 7.2 ? 'B' : r.rating >= 6.4 ? 'C' : r.rating >= 5.5 ? 'D' : 'F';
  const mine = r.home === st.player.clubId || r.home === `nat-${st.player.nationality}` ? 0 : 1;
  const [gf, ga] = [r.score[mine]!, r.score[1 - mine]!];
  const won = gf > ga || (gf === ga && r.penalties !== null && r.penalties === (mine === 0 ? r.home : r.away));
  const lines = (type: 'goles' | 'tarjetas' | 'cambios') => (['local', 'visitante'] as const).map((side) => (r.sheet ?? []).filter((e) => e.side === side && (type === 'goles' ? e.type === 'gol' : type === 'cambios' ? e.type === 'cambio' : e.type === 'amarilla' || e.type === 'roja')));
  return {
    ...r, conceded: ga, competition: competitionName(st, r.competitionId), homeClub: clubView(clubOf(st, r.home)), awayClub: clubView(clubOf(st, r.away)), grade, incomeText: euros(r.income),
    outcome: won ? 'Victoria' : gf === ga && !r.penalties ? 'Empate' : 'Derrota', blocks: [{ name: 'Goles', sides: lines('goles') }, { name: 'Tarjetas', sides: lines('tarjetas') }, { name: 'Cambios', sides: lines('cambios') }].filter((b) => b.sides.some((s) => s.length)),
  };
};
export type ReportView = ReturnType<typeof viewOf>;
export const reportView = (st: CareerState): ReportView | null => (st.lastReport ? viewOf(st, st.lastReport) : null);
/** Los partidos de una simulación seguida, con el balance. */
export function runView(st: CareerState) {
  if (!st.run?.length) return null;
  const games = st.run.map((r) => viewOf(st, r));
  const count = (o: string) => games.filter((g) => g.outcome === o).length;
  const sum = (k: 'goals' | 'assists') => games.reduce((n, g) => n + g[k], 0);
  return { games, won: count('Victoria'), drawn: count('Empate'), lost: count('Derrota'), clean: games.filter((g) => g.minutes > 0 && g.conceded === 0).length, goals: sum('goals'), assists: sum('assists') };
}
