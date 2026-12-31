import { RATE, ROLE_OF } from '../../config/roles.ts';
import type { MatchPlayer, MatchState } from '../../types/index.ts';
import { rival } from './geometry.ts';

type Kind = 'steal' | 'made' | 'beat';
/** Lo que vale de más en la nota hacer bien lo de tu puesto. */
export function credit(p: MatchPlayer, kind: Kind): void { p.rating += RATE[kind][ROLE_OF[p.position]] ?? 0; }

/** Quien defiende gana nota por cada minuto que su portería sigue a cero. */
export function stepClean(s: MatchState): void {
  if (s.tick % 60 || s.phase !== 'en-juego') return;
  // Un segundo de partido son estos minutos de reloj.
  const minutes = 45 / s.halfSeconds;
  for (const p of s.players) {
    const by = RATE.clean[ROLE_OF[p.position]];
    if (by && !s.teams[rival(p.side)].goals) p.rating += by * minutes;
  }
}
