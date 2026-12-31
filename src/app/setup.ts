import { CATALOG, COMPETITION_NAMES } from '../data/catalog.ts';
import { youthIdentities } from '../engine/career/youth.ts';
import type { Archetype, Position } from '../types/index.ts';
import type { ClubView } from './views.ts';

export { POSITION_TEXT } from '../data/journey.ts';
/** Cada puesto trae su tipo de jugador. */
export const ARCHETYPE_OF: Record<Position, Archetype> = { DC: 'DC', EI: 'EXT', ED: 'EXT', MCO: 'MC', MC: 'MC', MCD: 'MCD', LI: 'DFC', DFC: 'DFC', LD: 'DFC', POR: 'POR' };

/** Opciones de la pantalla de creación. */
export function creationOptions(): { nations: { id: string; name: string }[] } {
  return { nations: CATALOG.nations.filter((n) => CATALOG.youth?.[n.id] || n.id === 'es').map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'es')) };
}
/** Tres equipos de barrio te hacen sitio: uno fuerte, uno del montón y uno humilde. El dorsal lo ponen ellos. */
export function startOptions(nationId: string, roll: number) {
  const { league, clubs } = youthOptions(nationId);
  const ranked = [...clubs].sort((a, b) => b.ovr - a.ovr);
  const n = Math.abs(Math.floor(roll));
  const say = ['El mejor del barrio: ganarás más, pero cuesta hacerse un sitio.', 'Ni el mejor ni el peor: un buen lugar para crecer.', 'Humilde: juegas seguro, y ganar será cosa tuya.'];
  return { league, clubs: [ranked[n % 3]!, ranked[3 + (n >> 2) % 4]!, ranked[7 + (n >> 4) % 3]!].map((c, i) => ({ ...c, say: say[i]!, jersey: 21 + (n * 7 + i * 11) % 29 })) };
}
/** Los equipos de barrio del país elegido y cómo se llama su liga. */
export function youthOptions(nationId: string): { league: string; clubs: ClubView[] } {
  const seeds = CATALOG.leagues.find((l) => l.tier === 5)!.clubs;
  return {
    league: CATALOG.youth?.[nationId]?.league ?? COMPETITION_NAMES.juvenil!,
    clubs: youthIdentities(CATALOG, nationId).map(({ id, identity: c }, i) => ({ id, name: c.name, short: c.shortName, ovr: seeds[i]!.ovr, primary: c.primaryColor, secondary: c.secondaryColor, pattern: c.pattern })),
  };
}
