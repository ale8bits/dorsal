import type { Catalog, CareerState } from '../../types/index.ts';
import { startSeason } from './season.ts';
import { joinHome } from './homeland.ts';
import { joinGuests } from './libertadores.ts';
import { buildClubs, FIRST_YEAR, homeMaker, inLeague, nationClubId } from './world.ts';

/** Da mundo a una partida migrada de v5: clubes del catálogo, plantillas y temporada nueva. */
export function hydrateCareer(st: CareerState, catalog: Catalog): void {
  if (!st.needsHydration) return;
  const mentality = st.clubs.find((c) => c.id === st.player.clubId)?.mentality;
  st.clubs = buildClubs(catalog, st.seed, st.date.year, false);
  if (!st.clubs.some((c) => c.id === nationClubId(st.player.nationality))) st.player.nationality = 'es';
  let own = st.clubs.find((c) => c.id === st.player.clubId);
  if (!own) {
    own = st.clubs.find((c) => c.id === 'pec') ?? st.clubs[0]!;
    st.player.clubId = st.contract.ownerClubId = st.contract.playingClubId = own.id;
  }
  if (mentality) own.mentality = mentality;
  st.european = st.clubs.filter((c) => c.tier <= 3 && inLeague(c)).sort((a, b) => b.ovr - a.ovr).slice(0, 16).map((c) => c.id);
  st.needsHydration = false;
  startSeason(st);
}

/** Añade a una partida antigua las selecciones y clubes que el juego ha incorporado después. */
export function completeWorld(st: CareerState, catalog: Catalog): void {
  const have = new Set(st.clubs.map((c) => c.id));
  const real = new Map(catalog.leagues.filter((l) => l.tier !== 5).flatMap((l) => l.clubs).map((c) => [c.id, c.real.name]));
  const aliases = st.clubs.some((c) => real.has(c.id) && real.get(c.id) !== c.identity.name);
  const missing = buildClubs(catalog, st.seed, FIRST_YEAR, aliases).filter((c) => !have.has(c.id) && !inLeague(c));
  // Llegan con la edad de su plantilla actual, sea cual sea el año de la partida.
  const later = st.date.year - FIRST_YEAR;
  for (const c of missing) for (const q of c.squad) q.birth = { ...q.birth, year: q.birth.year + later };
  st.clubs.push(...missing);
  const make = homeMaker(catalog, st.seed, st.date.year, aliases);
  st.clubs = joinGuests(joinHome(st.clubs, catalog, st.player.nationality, aliases, make), catalog, aliases, make);
}
