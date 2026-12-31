import type { Catalog, Club, ClubIdentity } from '../../types/index.ts';
import type { Rng } from '../core/rng.ts';

/** Tres letras que no repitan las de otro equipo. */
function initials(name: string, used: Set<string>): string {
  const plain = name.normalize('NFD').replace(/[^A-Za-z ]/g, '').toUpperCase();
  const words = plain.split(' ').filter((w) => w.length > 2);
  const tries = [words.at(-1) ?? plain, words[0] ?? plain, words.map((w) => w[0]).join('') + (words.at(-1) ?? '').slice(1)].map((w) => w.slice(0, 3));
  const short = tries.find((t) => t.length === 3 && !used.has(t)) ?? `${tries[0]!.slice(0, 2)}${used.size % 10}`;
  used.add(short);
  return short;
}

/** Los equipos de barrio de un país. Los colores rotan para que dos países no se vean iguales. */
export function youthIdentities(catalog: Catalog, nationId: string): { id: string; identity: ClubIdentity }[] {
  const league = catalog.leagues.find((l) => l.tier === 5)!;
  const seed = catalog.youth?.[nationId];
  if (!seed) return league.clubs.map((c) => ({ id: c.id, identity: { ...c.real } }));
  const shift = Object.keys(catalog.youth!).indexOf(nationId) * 3 + 1;
  const used = new Set<string>();
  return league.clubs.map((c, i) => {
    const name = seed.clubs[i]!;
    return { id: c.id, identity: { ...league.clubs[(i + shift) % league.clubs.length]!.real, name, shortName: initials(name, used), country: nationId.toUpperCase() } };
  });
}

/** Nombre de uno y apellido de otro, sacados de la selección de ese país. */
export function localNames(catalog: Catalog, nationId: string, aliases: boolean): { firstNames: string[]; lastNames: string[] } {
  const known = aliases ? [] : (catalog.rosters[`nat-${nationId}`]?.players ?? []).map((p) => p.name.split(' ')).filter((w) => w.length > 1);
  return known.length ? { firstNames: known.map((w) => w[0]!), lastNames: known.map((w) => w.slice(1).join(' ')) } : catalog;
}

/** En un mismo equipo no hay dos que se llamen igual. */
export function distinct<T extends { name: string }>(squad: T[], another: () => string): T[] {
  const used = new Set<string>();
  return squad.map((q) => {
    let { name } = q;
    for (let i = 0; i < 20 && used.has(name); i++) name = another();
    used.add(name);
    return { ...q, name };
  });
}

/** Pone la liga juvenil en el país del jugador, con chicos que se llaman como allí. Si ya lo está, no toca nada. */
export function settleYouth(clubs: Club[], catalog: Catalog, nationId: string, rng: Rng, aliases: boolean): Club[] {
  const local = youthIdentities(catalog, nationId);
  const country = local[0]!.identity.country;
  if (clubs.find((c) => c.id === local[0]!.id)?.identity.country === country) return clubs;
  const { firstNames: first, lastNames: last } = localNames(catalog, nationId, aliases);
  const name = () => `${first[Math.floor(rng() * first.length)]!} ${last[Math.floor(rng() * last.length)]!}`;
  return clubs.map((club) => {
    const identity = local.find((l) => l.id === club.id)?.identity;
    return identity ? { ...club, identity, coachName: name(), squad: distinct(club.squad.map((q) => ({ ...q, name: name() })), name) } : club;
  });
}
