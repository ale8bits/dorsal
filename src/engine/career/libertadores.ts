import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { Catalog, CareerState, Club } from '../../types/index.ts';
import type { MakeClub } from './homeland.ts';
import { draw } from './world.ts';
import { localNames } from './youth.ts';

const L = BALANCE_CONFIG.libertadores;
/** Clubes de otros países sudamericanos: solo existen para el torneo, sin liga ni fichajes. */
export const GUESTS = 'sudamerica';

/** Ligas sudamericanas que se juegan en esta partida; las segundas divisiones (`liga-br2`) no dan plaza. */
export function southLeagues(clubs: readonly Club[]): string[] {
  return [...new Set(clubs.filter((c) => c.tier < 5 && !c.parentId && !c.lower && L.countries.includes(c.identity.country) && c.competitionId !== 'mundo' && c.competitionId !== 'seleccion' && c.competitionId !== 'archivo' && c.competitionId !== GUESTS && !/\d$/.test(c.competitionId)).map((c) => c.competitionId))];
}

/** Trae a los dos mejores de cada país sudamericano sin liga en la partida. */
export function joinGuests(clubs: Club[], catalog: Catalog, aliases: boolean, make: MakeClub): Club[] {
  if (!southLeagues(clubs).length) return clubs;
  const has = new Set(clubs.map((c) => c.id));
  const playing = new Set(clubs.map((c) => c.competitionId));
  // En partidas antiguas todos los del Mundial de Clubes figuraban como brasileños.
  const land = new Map(catalog.world.clubs.map((c) => [c.id, c.real.country]));
  clubs = clubs.map((c) => (c.competitionId === 'mundo' && land.has(c.id) ? { ...c, identity: { ...c.identity, country: land.get(c.id)! } } : c));
  const guests = L.countries.flatMap((country) => {
    const id = country.toLowerCase();
    const league = catalog.homes?.[id];
    if (!league || playing.has(league.id)) return [];
    const names = localNames(catalog, id, aliases);
    return [...league.clubs].sort((a, b) => b.ovr - a.ovr).slice(0, L.perCountry).filter((c) => !has.has(c.id)).map((c) => make(c, { ...league, id: GUESTS }, names));
  });
  return guests.length ? [...clubs, ...guests] : clubs;
}

/** Puestos de una liga en la Libertadores. */
export const placesOf = (league: string): number => L.places[league] ?? L.other;

/** Los 32: los mejores de cada liga que se juega aquí y, del resto, uno por país y los más fuertes de los que queden. */
export function libertadoresSpots(st: CareerState, order: (league: string) => string[]): string[] {
  const leagues = southLeagues(st.clubs);
  if (!leagues.length) return [];
  const direct = leagues.flatMap((id) => order(id).slice(0, placesOf(id)));
  const rng = draw(st, 'career');
  // Cada año llega un campeón distinto de cada país, aunque el fuerte suele repetir.
  const guests = st.clubs.filter((c) => (c.competitionId === GUESTS || c.competitionId === 'mundo') && L.countries.includes(c.identity.country))
    .map((c) => ({ c, luck: c.ovr + rng() * L.surprise })).sort((a, b) => b.luck - a.luck).map((x) => x.c);
  const champions = guests.filter((c, i) => guests.findIndex((x) => x.identity.country === c.identity.country) === i);
  const all = [...direct, ...[...champions, ...guests.filter((c) => !champions.includes(c))].map((c) => c.id)];
  return all.length >= L.size ? all.slice(0, L.size) : all.length >= 16 ? all.slice(0, 16) : [];
}
