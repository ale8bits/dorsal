import { LOCAL_NAMES, type LocalNames } from '../../config/localnames.ts';
import type { Club } from '../../types/index.ts';
import type { Rng } from '../core/rng.ts';

const LANDS = Object.keys(LOCAL_NAMES);
/** De cada cien chicos de una cantera, los que vienen de fuera. */
const FOREIGN = 0.15;
/** Cómo se llama la gente de un país. Uno que no conocemos usa los de España. */
export const namesIn = (country: string): LocalNames => LOCAL_NAMES[country.toLowerCase()] ?? LOCAL_NAMES.es!;
/** De dónde sale el próximo chico de un club: casi siempre de allí; en una selección, siempre. */
export function namesAt(club: Pick<Club, 'id' | 'identity'>, rng: Rng): LocalNames {
  const abroad = rng() < FOREIGN && !club.id.startsWith('nat-');
  return abroad ? LOCAL_NAMES[LANDS[Math.floor(rng() * LANDS.length)]!]! : namesIn(club.identity.country);
}
/** Alguien de cualquier parte, con nombre y apellido del mismo sitio. */
export const namesAnywhere = (rng: Rng): LocalNames => LOCAL_NAMES[LANDS[Math.floor(rng() * LANDS.length)]!]!;
/** Un nombre que no lleve ya nadie. Si están todos cogidos, va con dos apellidos. Lo apunta en `taken`. */
export function unused(name: string, names: LocalNames, taken: Set<string>, rng: Rng): string {
  const one = (list: readonly string[]): string => list[Math.floor(rng() * list.length)]!;
  let out = name;
  for (let i = 0; i < 40 && taken.has(out); i++) out = `${one(names.firstNames)} ${one(names.lastNames)}${i > 8 ? ` ${one(names.lastNames)}` : ''}`;
  taken.add(out);
  return out;
}
