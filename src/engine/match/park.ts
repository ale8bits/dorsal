import { PARK as P } from '../../config/park.ts';
import type { MatchInput, Park, SheetPlayer, TeamSheet } from '../../types/index.ts';
import { placeForKickoff, createMatch } from './setup.ts';
import { stepMatch } from './step.ts';

/** Quién se queda según cuántos juegan: portero, punta, cierre y las dos bandas. */
const ORDER = [0, 4, 1, 2, 3];
const sheet = (id: string, list: SheetPlayer[]): TeamSheet => ({ clubId: id, formation: '4-3-3', mentality: 'equilibrada', style: 'equilibrio', starters: list, bench: [] });

/** `mine` y `others`: portero, cierre, bandas y punta. Tú eres la punta. */
export function createPark(mine: SheetPlayer[], others: SheetPlayer[], sides: readonly [number, number], rule: Park['rule'], seed: number): Park {
  const m = createMatch({ id: 'parque', competitionId: 'parque', seed, home: sheet('parque-tu', mine), away: sheet('parque-rival', others), street: true, userId: 'user', offside: false });
  m.halfSeconds = 1e9;
  const keep = (side: 'local' | 'visitante', n: number) => { const team = m.players.filter((p) => p.side === side); return ORDER.slice(0, n + 1).map((i) => team[i]!); };
  m.players = [...keep('local', sides[0]), ...keep('visitante', sides[1])];
  // En la pista no hay tarjetas ni quien las saque.
  m.captain = { side: 'local', voice: 0, talks: 0, calmed: 0, mood: { local: { cards: 0, fouls: 0.6 }, visitante: { cards: 0, fouls: 0.6 } } };
  placeForKickoff(m);
  return { match: m, rule, time: 0, state: 'juego', left: 0 };
}

export function stepPark(p: Park, input: MatchInput): void {
  if (p.state !== 'juego') return;
  const { match: m, rule } = p;
  stepMatch(m, input);
  if (m.phase === 'gol') m.phaseTimer = Math.min(m.phaseTimer, P.goal);
  if (m.phase === 'en-juego') p.time += 1 / 60;
  const [mine, theirs] = [m.teams.local.goals, m.teams.visitante.goals];
  const limit = rule.seconds ?? P.seconds;
  const end = rule.clean && theirs > 0 ? 'perdido' : mine >= rule.goals ? 'ganado' : !rule.seconds && theirs >= rule.goals ? 'perdido'
    : p.time >= limit && m.phase === 'en-juego' ? (!rule.seconds && mine > theirs ? 'ganado' : 'perdido') : null;
  if (!end) return;
  // El último gol también se celebra.
  if (m.phase === 'gol' && (p.left += 1 / 60) < P.goal * 0.8) return;
  p.state = end;
}
