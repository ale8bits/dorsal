import { JOURNEY } from '../../config/journey.ts';
import type { CareerState, Club, MatchState } from '../../types/index.ts';
import { createMatch } from '../match/setup.ts';
import { retire } from './season.ts';
import { teamSheet } from './squads.ts';
import { clubOf, inLeague, isMinor } from './world.ts';

/** El invitado: el club de tu pasado con más partidos; si solo tuviste uno, el de tu rival o el más fuerte de tu liga. */
export function farewellRival(st: CareerState): Club {
  const mine = st.player.clubId;
  const games = new Map<string, number>();
  for (const h of st.history) games.set(h.clubId, (games.get(h.clubId) ?? 0) + h.stats.appearances);
  const fits = (id: string | undefined) => st.clubs.find((c) => c.id === id && c.id !== mine && inLeague(c) && !isMinor(c) && c.tier !== 5);
  const past = [...games].sort((a, b) => b[1] - a[1]).map(([id]) => fits(id)).find(Boolean);
  const league = clubOf(st, mine).competitionId;
  return past ?? fits(st.story?.nemesis.clubId) ?? st.clubs.filter((c) => c.competitionId === league && c.id !== mine).sort((a, b) => b.ovr - a.ovr)[0]!;
}
export function farewellMatch(st: CareerState, halfSeconds: number, offside: boolean): MatchState {
  return createMatch({
    id: 'despedida', competitionId: 'despedida', seed: st.seed + st.date.year, halfSeconds, offside, userId: st.player.id, userTrust: 95,
    home: { ...teamSheet(st, clubOf(st, st.player.clubId), 'titular', false), mentality: 'ofensiva' }, away: teamSheet(st, farewellRival(st), null, false), coach: { trust: 100, restAt: null, farewell: JOURNEY.farewellMinute },
  });
}
/** Con o sin partido, aquí termina la carrera. */
export function endCareer(st: CareerState, played: { score: [number, number]; goals: number } | null): void {
  const f = st.journey?.farewell;
  if (st.phase !== 'despedida' || !f) return;
  if (played) Object.assign(f, played);
  st.player.injury = null;
  retire(st, f.reason);
}
