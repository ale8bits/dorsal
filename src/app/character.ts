import { TRAIT_TEXT } from '../data/journey.ts';
import { characterOf, topTrait } from '../engine/career/character.ts';
import { TRAITS } from '../engine/career/persona.ts';
import type { CareerState, Relationships, SquadPlayer } from '../types/index.ts';

const WHO: [string, keyof Relationships][] = [['DT', 'coach'], ['Vestuario', 'dressingRoom'], ['Afición', 'fans'], ['Prensa', 'press'], ['Directiva', 'board'], ['Los tuyos', 'innerCircle']];
/** La ficha de otro jugador: cómo es y cómo se lleva con cada uno. */
export function characterView(st: CareerState, q: SquadPlayer) {
  const c = characterOf(q, st.date);
  const top = topTrait(c);
  const v = c.traits[top];
  return {
    name: q.name, known: c.known, kind: TRAIT_TEXT[top].names[v >= 80 ? 2 : v >= 55 ? 1 : 0],
    traits: TRAITS.map((t) => ({ name: TRAIT_TEXT[t].names[1], value: c.traits[t] })),
    relations: WHO.map(([name, key]) => ({ name: name === 'Los tuyos' ? 'Los suyos' : name, value: c.relations[key] })),
  };
}
export const mateOf = (st: CareerState, id: string): SquadPlayer | undefined => st.clubs.flatMap((c) => (c.id === (st.manager?.clubId ?? st.player.clubId) ? c.squad : [])).find((q) => q.id === id);
