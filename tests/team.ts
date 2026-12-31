/** Equipos de laboratorio: once jugadores del mismo OVR, para tests y calibración. */
import { attributesForOverall } from '../src/engine/career/rating.ts';
import { FORMATIONS } from '../src/engine/match/formations.ts';
import type { Archetype, Position, TeamSheet } from '../src/types/index.ts';

const arch = (p: Position): Archetype => p === 'POR' ? 'POR' : p === 'DC' ? 'DC' : p === 'MCD' ? 'MCD' : p === 'MC' || p === 'MCO' ? 'MC' : p === 'EI' || p === 'ED' ? 'EXT' : 'DFC';
export const sheet = (id: string, ovr: number): TeamSheet => ({
  clubId: id, formation: '4-3-3', mentality: 'equilibrada', bench: [],
  starters: FORMATIONS['4-3-3'].map((s, i) => ({ id: `${id}${i}`, name: `${id}${i}`, jersey: i + 1, position: s.position, skill: attributesForOverall(arch(s.position), ovr), energy: 95, look: { skin: 0, hair: 0, hairColor: 0 } })),
});
