import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, Fixture, Slot, StandingRow } from '../../types/index.ts';
import type { Rng } from '../core/rng.ts';
import { isNationId, nationClubId, ownNation } from './world.ts';

/** Torneos continentales de clubes: comparten fechas. */
export const CONTINENTAL: readonly string[] = ['europa', 'libertadores', 'uel', 'uecl'];

export function shuffled<T>(rng: Rng, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const fixture = (competitionId: string, round: number, home: string, away: string): Fixture =>
  ({ competitionId, round, home, away, score: null, penalties: null });

/** Todos contra todos a doble vuelta (método del círculo). */
export function roundRobin(competitionId: string, ids: readonly string[]): Fixture[] {
  const n = ids.length;
  const ring = [...ids];
  const out: Fixture[] = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const [a, b] = [ring[i]!, ring[n - 1 - i]!];
      // Cada club avanza un sitio por ronda, así que alterna casa y fuera.
      const [home, away] = (i === 0 ? r : i) % 2 === 0 ? [a, b] : [b, a];
      out.push(fixture(competitionId, r + 1, home, away), fixture(competitionId, r + n, away, home));
    }
    ring.splice(1, 0, ring.pop()!);
  }
  return out;
}

export function knockout(competitionId: string, round: number, ids: readonly string[]): Fixture[] {
  return Array.from({ length: ids.length / 2 }, (_, i) => fixture(competitionId, round, ids[2 * i]!, ids[2 * i + 1]!));
}

/** Orden del cuadro: el primero y el segundo solo se cruzan en la final. */
export function bracket(seeds: readonly string[]): string[] {
  let order = [0];
  while (order.length < seeds.length) order = order.flatMap((k) => [k, order.length * 2 - 1 - k]);
  return order.map((k) => seeds[k]!);
}
/** Semanas que ocupa una fecha: las de liga, dos, salvo que haya otra cosa entre semana. */
export const weeksOf = (st: CareerState, slot: Slot): number => (slot.kind === 'L' && (st.season.slots[st.season.cursor + 1]?.kind ?? 'L') === 'L' ? 2 : 1);

export function fixturesOf(st: CareerState, slot: Slot): Fixture[] {
  const own = (f: Fixture): boolean => {
    if (f.round !== slot.round) return false;
    if (slot.kind === 'C') return f.competitionId === 'copa';
    if (slot.kind === 'E') return CONTINENTAL.includes(f.competitionId);
    if (slot.kind === 'W') return f.competitionId === 'clubes';
    if (slot.kind === 'N') return f.competitionId === 'mundial' || f.competitionId === 'continental';
    if (slot.kind === 'Q') return f.competitionId === 'clasificacion' || f.competitionId === 'naciones';
    return slot.kind === 'L' && !['clasificacion', 'naciones', 'copa', 'mundial', 'continental', 'clubes', ...CONTINENTAL].includes(f.competitionId);
  };
  return st.season.fixtures.filter(own);
}

/** Si hay empate, ¿se va a penaltis? */
export const isKnockout = (slot: Slot, f: Fixture): boolean => slot.kind !== 'L' && f.group === undefined;
export const isNational = (slot: Slot): boolean => slot.kind === 'N' || slot.kind === 'Q';
export const currentSlot = (st: CareerState): Slot | undefined => st.season.slots[st.season.cursor];

export function userTeamId(st: CareerState, slot: Slot): string {
  return isNational(slot) ? nationClubId(ownNation(st)) : st.player.clubId;
}
export function nextUserFixture(st: CareerState): Fixture | undefined {
  const slot = currentSlot(st);
  // Quien dirige una selección solo juega sus fechas; quien dirige un club, las demás.
  if (!slot || (st.manager ? isNational(slot) !== isNationId(st.manager.clubId) : isNational(slot) && st.national?.called !== true)) return undefined;
  const id = userTeamId(st, slot);
  return fixturesOf(st, slot).find((f) => f.home === id || f.away === id);
}

export function winnerOf(f: Fixture): string {
  if (!f.score) throw new Error('Partido sin jugar');
  if (f.score[0] === f.score[1]) return f.penalties ?? f.home;
  return f.score[0] > f.score[1] ? f.home : f.away;
}

/** Tras una eliminatoria, crea la siguiente ronda de cada torneo. Devuelve los campeones de los que han acabado. */
export function advanceKnockout(st: CareerState, slot: Slot): string[] {
  const played = fixturesOf(st, slot).filter((f) => f.group === undefined);
  const champions: string[] = [];
  for (const id of new Set(played.map((f) => f.competitionId))) {
    const winners = played.filter((f) => f.competitionId === id).map(winnerOf);
    const seeds = slot.kind === 'E' && slot.round === BALANCE_CONFIG.continental.rounds + 1 ? st.season.seeds?.[id] : undefined;
    if (winners.length === 1) champions.push(winners[0]!);
    else if (seeds) st.season.fixtures.push(...knockout(id, slot.round + 1, bracket([...seeds, ...winners])));
    else st.season.fixtures.push(...knockout(id, slot.round + 1, winners));
  }
  return champions;
}

export const standings = (st: CareerState, competitionId: string): StandingRow[] =>
  tally(st.clubs.filter((c) => c.competitionId === competitionId).map((c) => c.id), st.season.fixtures.filter((f) => f.competitionId === competitionId));

/** Clasificación de unos equipos con unos partidos. */
export function tally(ids: readonly string[], fixtures: readonly Fixture[]): StandingRow[] {
  const rows = new Map<string, StandingRow>(ids.map((id) => [id, { clubId: id, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0 }]));
  for (const f of fixtures) {
    if (!f.score) continue;
    for (const [id, gf, ga] of [[f.home, f.score[0], f.score[1]], [f.away, f.score[1], f.score[0]]] as const) {
      const r = rows.get(id);
      if (!r) continue;
      r.played++; r.goalsFor += gf; r.goalsAgainst += ga;
      if (gf > ga) { r.won++; r.points += 3; } else if (gf === ga) { r.drawn++; r.points++; } else r.lost++;
    }
  }
  return [...rows.values()].sort((a, b) => b.points - a.points || (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst)
    || b.goalsFor - a.goalsFor || a.clubId.localeCompare(b.clubId));
}
