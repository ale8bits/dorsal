import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { Appearance, Archetype, Catalog, CareerState, Club, ClubSeed, Contract, LeagueSeed, Player, Position, RngStream, RosterSeed, SquadPlayer, StartPlan, StatLine } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { streamRng, type Rng } from '../core/rng.ts';
import { joinHome, type MakeClub } from './homeland.ts';
import { joinGuests } from './libertadores.ts';
import { LOCAL_NAMES } from '../../config/localnames.ts';
import { syncNations } from './nations.ts';
import { distinct, settleYouth } from './youth.ts';
import { attributesForOverall, overall } from './rating.ts';

const B = BALANCE_CONFIG;
/** Plantilla tipo: 20 jugadores. */
const SQUAD: readonly Position[] = ['POR', 'POR', 'DFC', 'DFC', 'DFC', 'DFC', 'LI', 'LD', 'MCD', 'MCD', 'MC', 'MC', 'MC', 'EI', 'EI', 'ED', 'ED', 'DC', 'DC', 'DC'];
const FORMATIONS = ['4-3-3', '4-3-3', '4-4-2', '3-5-2', '5-3-2'] as const;
const MENTALITIES = ['ofensiva', 'equilibrada', 'equilibrada', 'defensiva'] as const;

/** Toma el siguiente generador de un flujo y deja constancia en la partida. */
export function draw(st: CareerState, stream: RngStream): Rng {
  return streamRng(st.seed, stream, st.rngSteps[stream]++);
}
export const FIRST_YEAR = 2026;
export const pick = <T>(rng: Rng, list: readonly T[]): T => list[Math.floor(rng() * list.length)]!;
export const emptyStats = (): StatLine => ({ appearances: 0, minutes: 0, goals: 0, assists: 0, cleanSheets: 0, yellowCards: 0, redCards: 0, averageRating: null });

export interface Names { firstNames: string[]; lastNames: string[]; /** País de quien se llama así. */ nation?: string }

export function makeSquadPlayer(id: string, position: Position, ovr: number, age: number, year: number, jersey: number, names: Names, rng: Rng): SquadPlayer {
  const value = clamp(Math.round(ovr), 50, 97);
  return {
    id, name: `${pick(rng, names.firstNames)} ${pick(rng, names.lastNames)}`,
    birth: { year: year - age, week: 1 + Math.floor(rng() * 52) }, position, jersey,
    ovr: value, potential: clamp(value + Math.round(Math.max(0, 25 - age) * rng() * 1.6), value, 97),
    ...(names.nation ? { nation: names.nation } : {}),
  };
}

export const youthSquad = (clubId: string, ovr: number, ages: readonly [number, number], year: number, names: Names, rng: Rng): SquadPlayer[] => makeSquad(clubId, ovr, ages, year, names, rng);
function makeSquad(clubId: string, ovr: number, [from, to]: readonly [number, number], year: number, names: Names, rng: Rng): SquadPlayer[] {
  const seen = new Map<Position, number>();
  const squad = SQUAD.map((position, i) => {
    const depth = seen.get(position) ?? 0;
    seen.set(position, depth + 1);
    const starters = position === 'DFC' ? 2 : 1;
    const level = ovr + (depth < starters ? 1 : -4) + (rng() - 0.5) * 6;
    const age = from + Math.floor(rng() * (to - from + 1));
    return makeSquadPlayer(`${clubId}-${i}`, position, level, age, year, i + 1, names, rng);
  });
  return distinct(squad, () => `${pick(rng, names.firstNames)} ${pick(rng, names.lastNames)}`);
}

/** Los reales primero; los huecos se cubren con juveniles inventados en los puestos que más faltan. */
function realSquad(clubId: string, ovr: number, roster: RosterSeed, year: number, names: Names, rng: Rng): SquadPlayer[] {
  const squad = roster.players.map((p, i): SquadPlayer => ({
    id: `${clubId}-${i}`, name: p.name, birth: { ...p.birth }, position: p.position, jersey: p.jersey, ovr: p.ovr, ...(p.look ? { look: p.look } : {}),
    potential: clamp(p.ovr + Math.round(Math.max(0, 25 - (year - p.birth.year)) * (0.5 + rng()) * 0.9), p.ovr, 97),
  }));
  const known = squad.length;
  const missing = [...SQUAD];
  for (const p of squad) { const at = missing.indexOf(p.position); if (at >= 0) missing.splice(at, 1); }
  while (squad.length < SQUAD.length) {
    const used = new Set(squad.map((p) => p.jersey));
    let jersey = 26;
    while (used.has(jersey)) jersey++;
    squad.push(makeSquadPlayer(`${clubId}-${squad.length}`, missing.shift() ?? 'MC', ovr - (known < 14 && squad.length < 14 ? 1 : 5) + rng() * 2, 18 + Math.floor(rng() * (known < 14 ? 12 : 4)), year, jersey, names, rng));
  }
  return distinct(squad, () => `${pick(rng, names.firstNames)} ${pick(rng, names.lastNames)}`);
}

export function makeClub(seed: ClubSeed, league: Pick<LeagueSeed, 'id' | 'tier'>, year: number, fallback: Names, rng: Rng, aliases: boolean, roster?: RosterSeed): Club {
  const names = LOCAL_NAMES[seed.real.country.toLowerCase()] ?? fallback;
  return {
    id: seed.id, identity: { ...seed.real, ...(aliases ? seed.alias : {}) },
    competitionId: league.id, tier: league.tier, ovr: seed.ovr, baseOvr: seed.ovr, reputation: clamp((seed.ovr - 52) * 2.5, 0, 100),
    formation: pick(rng, FORMATIONS), mentality: pick(rng, MENTALITIES),
    coachName: roster?.coach || `${pick(rng, names.firstNames)} ${pick(rng, names.lastNames)}`,
    squad: roster?.players.length ? realSquad(seed.id, seed.ovr, roster, year, names, rng) : makeSquad(seed.id, seed.ovr, league.tier === 5 ? [15, 18] : [18, 33], year, names, rng),
  };
}

export interface CareerOptions {
  name: string; nationId: string; archetype: Archetype; position: Position; jersey: number; seed: number;
  look: Appearance;
  clubId: string; aliases: boolean;
  /** Sin esto, la de siempre: quince años y el barrio. */
  start?: StartPlan;
}

/** Filiales y sus rivales de categoría inferior: ni fichan ni te fichan. */
export const isMinor = (c: Club): boolean => c.parentId !== undefined || c.lower === true;
/** Clubes con liga; fuera quedan las selecciones y los del Mundial de Clubes. */
export const inLeague = (c: Club): boolean => c.competitionId !== 'seleccion' && c.competitionId !== 'mundo' && c.competitionId !== 'archivo' && c.competitionId !== 'sudamerica';
/** Reparte los puestos europeos a partir del orden de cada liga. */
export function europeanSpots(order: (league: string) => string[]) {
  const G = B.season.guestPlaces;
  const guest = G.leagues.find((id) => order(id).length > 0);
  // Una liga invitada ocupa los sitios de las dos últimas.
  const places = (key: 'europeanPlaces' | 'uelPlaces' | 'ueclPlaces'): Record<string, number> => {
    const all = B.season[key];
    if (!guest) return all;
    let left = G[key];
    const cut = Object.fromEntries(Object.entries(all).reverse().map(([id, n]) => { const less = Math.min(left, n - 1); left -= less; return [id, n - less]; }).reverse());
    return { ...cut, [guest]: G[key] - left };
  };
  const [ucl, uel, uecl] = [places('europeanPlaces'), places('uelPlaces'), places('ueclPlaces')];
  const take = (now: Record<string, number>, skip: Record<string, number>[]) => Object.entries(now).flatMap(([id, n]) => { const from = skip.reduce((sum, s) => sum + (s[id] ?? 0), 0); return order(id).slice(from, from + n); });
  return { european: take(ucl, []), europeMinor: { uel: take(uel, [ucl]), uecl: take(uecl, [ucl, uel]) }, places: { ucl, uel, uecl } };
}
/** Lo mismo, sin el reparto: lo que se guarda en la partida. */
export const seats = (order: (league: string) => string[]) => { const { european, europeMinor } = europeanSpots(order); return { european, europeMinor }; };
export const extraNames = (catalog: Catalog): string[] => Object.values(catalog.extras ?? {}).flat().map((p) => p.name);
export const nationClubId = (id: string): string => `nat-${id}`;
export const isNationId = (id: string | null | undefined): boolean => id?.startsWith('nat-') === true;
/** Tu selección: la de tu país o, de mánager, la que diriges. */
export const ownNation = (st: CareerState): string => (isNationId(st.manager?.clubId) ? st.manager!.clubId!.slice(4) : st.player.nationality);

export function buildClubs(catalog: Catalog, seed: number, year: number, aliases: boolean): Club[] {
  const clubs = catalog.leagues.flatMap((league) => league.clubs.map((c) => makeClub(c, league, year, catalog, streamRng(seed, 'career', hash(c.id)), aliases, aliases ? undefined : catalog.rosters[c.id])));
  const nations = catalog.nations.map((n) => makeClub({
    id: nationClubId(n.id), ovr: n.ovr, alias: { name: n.name, shortName: n.id.toUpperCase() },
    real: { name: n.name, shortName: n.id.toUpperCase(), country: n.id, primaryColor: n.primaryColor, secondaryColor: n.secondaryColor, pattern: 'liso' },
  }, { id: 'seleccion', tier: 1 }, year, catalog, streamRng(seed, 'career', hash(n.id)), false, aliases ? undefined : catalog.rosters[nationClubId(n.id)]));
  const world = catalog.world.clubs.map((c) => makeClub(c, catalog.world, year, catalog, streamRng(seed, 'career', hash(c.id)), aliases, aliases ? undefined : catalog.rosters[c.id]));
  return [...clubs, ...nations, ...world];
}
/** Clubes de `homes`: con su plantilla real si se conoce. Si la partida va por otro año, llegan con la edad de hoy. */
export const homeMaker = (catalog: Catalog, seed: number, year: number, aliases: boolean): MakeClub => (c, league, names) => {
  const club = makeClub(c, league, FIRST_YEAR, names, streamRng(seed, 'career', hash(c.id)), aliases, aliases ? undefined : catalog.rosters[c.id]);
  for (const q of club.squad) q.birth = { ...q.birth, year: q.birth.year + year - FIRST_YEAR };
  return club;
};
const hash = (text: string): number => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

/** Carrera nueva a los 15 años. Falta abrir la primera temporada (`startSeason`). */
export function createCareer(catalog: Catalog, o: CareerOptions, world?: { year: number; clubs: Club[] }): CareerState {
  const year = world?.year ?? FIRST_YEAR;
  const rng = streamRng(o.seed, 'career', 0);
  const between = ({ min, max }: { min: number; max: number }) => Math.round(min + rng() * (max - min));
  const start = { year, week: B.career.seasonStartWeek };
  const startOvr = between(B.career.startOvr);
  const player: Player = {
    id: 'user', name: o.name, nationality: o.nationId, birth: { year: year - B.career.startAge, week: 30 },
    archetype: o.archetype, position: o.position, jersey: o.jersey,
    attributes: attributesForOverall(o.archetype, startOvr), potential: between(B.career.potential), peakOvr: startOvr,
    physicalCare: 55, energy: 100, morale: 75, form: 0, charisma: 40, reputation: 5,
    clubId: o.clubId, squadStatus: 'rotacion', bank: 200, sponsors: [],
    relationships: { coach: 50, dressingRoom: 50, fans: 40, press: 40, board: 50, innerCircle: 80 },
    injury: null, injuryHistory: [], discipline: { yellows: 0, suspended: 0 }, internationalCaps: 0,
    season: emptyStats(), career: emptyStats(), appearance: { ...o.look },
  };
  const contract: Contract = {
    kind: 'formativo', ownerClubId: o.clubId, playingClubId: o.clubId, start, end: { year: year + 3, week: 26 },
    weeklyWage: B.career.youthWage, bonuses: { goal: 0, cleanSheet: 0 }, clausePolicy: 'estandar', releaseClause: null, promisedStatus: 'rotacion',
  };
  const local = settleYouth(world?.clubs ?? buildClubs(catalog, o.seed, year, o.aliases), catalog, o.nationId, streamRng(o.seed, 'career', 2), o.aliases);
  const make = homeMaker(catalog, o.seed, year, o.aliases);
  const clubs = joinGuests(joinHome(local, catalog, o.nationId, o.aliases, make), catalog, o.aliases, make);
  syncNations(clubs, year);
  return {
    schemaVersion: 6, seed: o.seed, rngSteps: { career: 1, match: 0, market: 0, medical: 0, drama: 0 },
    date: start, phase: 'semana', player, contract, clubs,
    season: { year, slots: [], cursor: 0, fixtures: [], actionsLeft: 0, renegotiated: false, teamMatches: 0 },
    ...seats((id) => clubs.filter((c) => c.competitionId === id).sort((a, b) => b.ovr - a.ovr).map((c) => c.id)),
    offers: [], mustSign: false, pendingDecision: null, lastReport: null, lastReview: null, dramaCooldown: 2,
    history: [], honours: [], highestClausePaid: 0, careerEarnings: 0, retirement: null, log: [], needsHydration: false, met: extraNames(catalog),
  };
}

export const clubOf = (st: CareerState, id: string): Club => {
  const club = st.clubs.find((c) => c.id === id);
  if (!club) throw new Error(`Club desconocido: ${id}`);
  return club;
};
export const userOvr = (st: CareerState): number =>
  Math.max(B.rating.ovrMin, overall(st.player.attributes, st.player.archetype) - (st.player.injury?.ovrPenalty ?? 0));

export function pushLog(st: CareerState, text: string): void {
  st.log.unshift(text);
  st.log.length = Math.min(st.log.length, B.save.logLimit);
}
