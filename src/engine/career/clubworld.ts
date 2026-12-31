import type { CareerState, Slot } from '../../types/index.ts';
import { groupTable, grouped } from './national.ts';
import { fixturesOf, knockout, shuffled } from './schedule.ts';
import { draw } from './world.ts';

/** Cada cuatro veranos, en los años sin torneo de selecciones: 2029, 2033… */
export const isClubWorldYear = (year: number): boolean => (year + 1) % 4 === 1;

/** Ocho cuartofinalistas de la Champions y ocho clubes de fuera de Europa. */
export function clubWorldTeams(st: CareerState): { europe: string[]; rest: string[] } {
  // Contando desde la final: las partidas empezadas antes de la fase de liga tienen menos fechas.
  const last = st.season.slots.filter((s) => s.kind === 'E').length;
  const reached = (round: number) => st.season.fixtures.filter((f) => f.competitionId === 'europa' && !f.group && f.round === round).flatMap((f) => [f.home, f.away]);
  // Los semifinalistas de la Libertadores tienen sitio; el resto, los de siempre.
  const south = st.season.fixtures.filter((f) => f.competitionId === 'libertadores' && !f.group && f.round === last - 1).flatMap((f) => [f.home, f.away]);
  const others = st.clubs.filter((c) => c.competitionId === 'mundo' || c.world).map((c) => c.id);
  return { europe: [...new Set([...reached(last - 2), ...reached(last - 3)])].slice(0, 8), rest: [...new Set([...south, ...others.reverse()])].slice(0, 8) };
}

/** Cuatro grupos de cuatro, con dos europeos en cada uno. false si no toca o ya está abierto. */
export function openClubWorld(st: CareerState): boolean {
  if (!isClubWorldYear(st.season.year) || st.season.slots.some((s) => s.kind === 'W')) return false;
  const { europe, rest } = clubWorldTeams(st);
  if (europe.length !== 8 || rest.length !== 8) return false;
  const rng = draw(st, 'career');
  const [a, b] = [shuffled(rng, europe), shuffled(rng, rest)];
  [...'ABCD'].forEach((g, i) => st.season.fixtures.push(...grouped('clubes', g, shuffled(rng, [...a.slice(i * 2, i * 2 + 2), ...b.slice(i * 2, i * 2 + 2)]), true)));
  st.season.slots.push(...[1, 2, 3, 4, 5, 6].map((round): Slot => ({ kind: 'W', round })));
  return true;
}

/** Tras la tercera jornada, los dos primeros de cada grupo pasan a cuartos. */
export function closeClubGroups(st: CareerState, slot: Slot): void {
  if (slot.kind !== 'W' || slot.round !== 3 || fixturesOf(st, { kind: 'W', round: 4 }).length) return;
  const [a, b, c, d] = [...'ABCD'].map((g) => groupTable(st, 'clubes', g).map((r) => r.clubId)) as [string[], string[], string[], string[]];
  st.season.fixtures.push(...knockout('clubes', 4, [a[0]!, b[1]!, c[0]!, d[1]!, b[0]!, a[1]!, d[0]!, c[1]!]));
}
