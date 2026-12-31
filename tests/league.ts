import { applyDifficulty } from '../src/engine/match/difficulty.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { runMatch } from '../src/engine/match/step.ts';
import type { PlayStyle } from '../src/types/index.ts';
import { sheet } from './team.ts';

/** Varios partidos iguales salvo la dificultad o el estilo del visitante. */
export const season = (GAMES: number, delta: number, style: PlayStyle = 'equilibrio', first = 1) => {
  const r = { gf: 0, ga: 0, passes: 0, long: 0, line: 0 };
  for (let seed = first; seed < first + GAMES; seed++) {
    const m = createMatch({ id: 'x', competitionId: 'x', seed: seed * 97, home: sheet('L', 78), away: { ...sheet('V', 78), style }, halfSeconds: 90 });
    applyDifficulty(m, 'local', delta);
    let ticks = 0;
    let x = 0;
    runMatch(m, (s) => { if (s.tick % 60 === 0 && s.phase === 'en-juego') { const back = s.players.filter((p) => p.side === 'visitante' && p.slot.x < -0.4 && p.position !== 'POR'); x += back.reduce((n, p) => n + (52.5 - p.pos.x), 0) / back.length; ticks++; } return false; });
    r.gf += m.teams.local.goals; r.ga += m.teams.visitante.goals; r.passes += m.teams.visitante.stats.passes; r.line += x / ticks;
  }
  return { gf: r.gf / GAMES, ga: r.ga / GAMES, passes: Math.round(r.passes / GAMES), line: +(r.line / GAMES).toFixed(1) };
};
