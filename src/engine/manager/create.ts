import { MANAGER } from '../../config/manager.ts';
import type { Appearance, Catalog, CareerState, DtStyle, FameId } from '../../types/index.ts';
import { streamRng } from '../core/rng.ts';
import { openSeason } from '../career/continental.ts';
import { ARCHIVE } from '../career/academy.ts';
import { createCareer, isNationId } from '../career/world.ts';
import { coachable, openNation } from './nation.ts';
import { emptyAcademy } from './academy.ts';
import { benches, dice, dt } from './core.ts';
import { openGoals, trackGoals } from './goals.ts';
import { rescue, takeJob } from './jobs.ts';
import { seedCoaches } from './market.ts';
import { newPlan } from './tactics.ts';
import { newPress } from './events.ts';
import { newTrade, stockFree } from './trade.ts';
import { advanceDt } from './week.ts';

export interface ManagerOptions {
  name: string; nationId: string; style: DtStyle; start: FameId; seed: number; aliases: boolean;
  look: Appearance;
  /** `null`: empiezas sin equipo y esperas ofertas. */
  clubId: string | null;
}

/** El mundo de una carrera de mánager: el mismo que el de un jugador, sin fútbol de barrio. */
export function managerWorld(catalog: Catalog, o: ManagerOptions): CareerState {
  const st = createCareer(catalog, { name: o.name, nationId: o.nationId, archetype: 'DC', position: 'DC', jersey: 0, seed: o.seed, look: o.look, clubId: '', aliases: o.aliases });
  st.clubs = st.clubs.filter((c) => c.tier !== 5 && c.competitionId !== ARCHIVE);
  for (const c of st.clubs) { const s = catalog.situations?.[c.id]; if (s) c.now = { mood: s.mood, purse: s.purse }; }
  st.manager = {
    name: o.name, nation: o.nationId, style: o.style, start: o.start, fame: MANAGER.fame[o.start], clubId: null, phase: 'despacho', clock: 0,
    board: MANAGER.board.start, fans: MANAGER.board.fansStart, ultimatum: null, goals: [], money: { balance: 0, transfers: 0, room: 0, scale: 0, season: {}, sheets: [] },
    deals: {}, picks: [], plan: newPlan(o.style), shape: {}, staff: [], hire: [], talks: 0, trade: newTrade(), academy: emptyAcademy(), press: newPress(), form: [], homeRun: 0, coaches: [], openings: [], offers: [], applied: [], notes: [], stints: [], swing: null, review: null,
  };
  // Sin equipo, la partida mira a la liga más modesta de tu país.
  const home = benches(st).filter((c) => c.identity.country.toLowerCase() === o.nationId);
  st.player.clubId = [...(home.length ? home : benches(st))].sort((a, b) => a.ovr - b.ovr)[0]!.id;
  seedCoaches(st, streamRng(o.seed, 'market', 9_000));
  return st;
}
export function createManager(catalog: Catalog, o: ManagerOptions): CareerState {
  const st = managerWorld(catalog, o);
  if (o.clubId !== null && ![...benches(st), ...coachable(st)].some((c) => c.id === o.clubId)) throw new Error(`Ese club no tiene banquillo: ${o.clubId}`);
  // Primero el club y luego el calendario: la copa se sortea con los de tu liga.
  const country = isNationId(o.clubId);
  if (o.clubId !== null && !country) st.player.clubId = o.clubId;
  if (country) dt(st).clubId = o.clubId;
  openSeason(st);
  if (country) { openNation(st); dt(st).clubId = null; }
  stockFree(st, dice(st));
  if (o.clubId !== null) takeJob(st, o.clubId, dice(st));
  else rescue(st, dice(st), 46);
  openGoals(st);
  trackGoals(st);
  if (dt(st).clubId) advanceDt(st);
  return st;
}
