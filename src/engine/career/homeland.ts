import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { Catalog, CareerState, Club } from '../../types/index.ts';
import { streamRng } from '../core/rng.ts';
import { inLeague, isMinor } from './world.ts';
import { localNames } from './youth.ts';

const R = BALANCE_CONFIG.scouting;
const EUROPEAN = new Set(['ES', 'EN', 'DE', 'IT', 'NL', 'FR', 'PT', 'HR', 'BE', 'CH', 'DK', 'TR']);
type MakeClub = (seed: Catalog['world']['clubs'][number], league: Catalog['world'], names: { firstNames: string[]; lastNames: string[] }) => Club;

/** Suma al mundo la liga profesional de tu país y, en América, una vecina grande: el escalón antes de cruzar el charco. */
export function joinHome(clubs: Club[], catalog: Catalog, nationId: string, aliases: boolean, make: MakeClub): Club[] {
  const country = nationId.toUpperCase();
  const wanted = EUROPEAN.has(country) ? [nationId] : [nationId, nationId === 'br' ? 'ar' : 'br'];
  let out = clubs;
  for (const id of wanted) {
    const league = catalog.homes?.[id];
    if (!league || out.some((c) => c.competitionId === league.id)) continue;
    const names = localNames(catalog, id, aliases);
    const has = new Set(out.map((c) => c.id));
    // Los del Mundial de Clubes ya existen: solo cambian de liga.
    out = out.map((c) => (league.clubs.some((s) => s.id === c.id) ? { ...c, identity: { ...c.identity, country: league.country }, competitionId: league.id, tier: league.tier, world: true as const } : c));
    out = [...out, ...league.clubs.filter((s) => !has.has(s.id)).map((s) => make(s, league, names))];
  }
  return out;
}

/** 0: tu país o el del club donde juegas; 1: tu continente; 2: el resto del mundo. */
export function zoneOf(st: CareerState, club: Club): 0 | 1 | 2 {
  const mine = st.player.nationality.toUpperCase();
  const here = st.clubs.find((c) => c.id === st.player.clubId)!;
  const land = club.identity.country;
  if (land === mine || (here.tier !== 5 && land === here.identity.country)) return 0;
  const near = (country: string) => EUROPEAN.has(country) === EUROPEAN.has(land);
  return near(mine) || (here.tier !== 5 && near(here.identity.country)) ? 1 : 2;
}

/** Hasta dónde llega tu nombre: primero te miran en casa; con mucho techo o nivel, cada vez más lejos. */
export function reachOf(st: CareerState, ovr: number): 0 | 1 | 2 {
  const { potential, reputation } = st.player;
  const pro = st.clubs.find((c) => c.id === st.player.clubId)!.tier !== 5;
  const far = potential >= R.prodigy || (pro && (ovr >= R.world.ovr || reputation >= R.world.reputation));
  const close = potential >= R.talent || (pro && (ovr >= R.continent.ovr || reputation >= R.continent.reputation));
  const reach = far ? 2 : close ? 1 : 0;
  // Partidas antiguas sin liga en tu país: se mira al siguiente círculo.
  const some = (z: number) => st.clubs.some((c) => c.tier !== 5 && !isMinor(c) && inLeague(c) && c.id !== st.player.clubId && zoneOf(st, c) <= z);
  return reach === 2 || some(reach) ? reach : reach === 0 && some(1) ? 1 : 2;
}
export const isProdigy = (st: CareerState): boolean => st.player.potential >= R.prodigy;
export type { MakeClub };
