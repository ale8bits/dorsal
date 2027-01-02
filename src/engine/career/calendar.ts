import type { Fixture } from '../../types/index.ts';
import type { Rng } from '../core/rng.ts';
import { roundRobin, shuffled } from './schedule.ts';

/** Partidos seguidos en casa, o seguidos fuera, que más se repiten para alguien. */
function streak(rounds: readonly Fixture[][]): number {
  const runs = new Map<string, number>();
  let top = 0;
  for (const round of rounds) for (const f of round) for (const [id, side] of [[f.home, 1], [f.away, -1]] as const) {
    const was = runs.get(id) ?? 0;
    const now = was * side > 0 ? was + side : side;
    runs.set(id, now);
    top = Math.max(top, Math.abs(now));
  }
  return top;
}
/**
 * Una liga a doble vuelta con las jornadas barajadas: en la rueda normal todos se cruzan en el mismo orden
 * y la segunda vuelta calca la primera.
 */
export function leagueRounds(rng: Rng, id: string, clubs: readonly string[]): Fixture[] {
  const all = roundRobin(id, shuffled(rng, clubs));
  const turns = clubs.length - 1;
  const leg = (from: number): Fixture[][] => Array.from({ length: turns }, (_, r) => all.filter((f) => f.round === from + r));
  const mix = (rounds: Fixture[][], before: readonly Fixture[][]): Fixture[][] => {
    let best = rounds;
    let cost = Infinity;
    for (let i = 0; i < 40 && cost > 3; i++) {
      // Solo se mueven jornadas enteras; se busca que nadie encadene más de tres en casa o fuera.
      const list = shuffled(rng, rounds);
      const now = streak([...before.slice(-3), ...list]);
      if (now < cost) { best = list; cost = now; }
    }
    return best;
  };
  const one = mix(leg(1), []);
  const two = mix(leg(turns + 1), one);
  return [...one, ...two].flatMap((round, r) => round.map((f) => ({ ...f, round: r + 1 })));
}
