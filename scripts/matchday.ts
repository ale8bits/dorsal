/** Mide lo nuevo del partido: cada árbitro (faltas, tarjetas, ventajas) y cada remate en el aire. Uso: node scripts/matchday.ts <arbitros|aire> [cuántos] */
import type { MatchState, RefereeStyle } from '../src/types/index.ts';
import { MATCHDAY } from '../src/config/matchday.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { NO_INPUT, runMatch, stepMatch } from '../src/engine/match/step.ts';
import { sheet } from '../tests/team.ts';

const n = Number(process.argv[3] ?? 12);
const start = (seed: number): MatchState => createMatch({ id: 'x', competitionId: 'x', seed, home: sheet('L', 78), away: sheet('V', 78) });
if (process.argv[2] === 'arbitros') {
  for (const style of Object.keys(MATCHDAY.referees) as RefereeStyle[]) {
    const sum: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const m = start(i * 7919 + 1);
      m.referee = { style, who: 0 };
      runMatch(m);
      for (const e of m.events) if (['falta', 'ventaja', 'amarilla', 'roja', 'gol'].includes(e.type)) sum[e.type] = (sum[e.type] ?? 0) + 1 / n;
      sum.contraLocal = (sum.contraLocal ?? 0) + m.teams.local.stats.fouls / n; sum.contraVisita = (sum.contraVisita ?? 0) + m.teams.visitante.stats.fouls / n;
    }
    console.log(style, Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, +v.toFixed(2)])));
  }
} else {
  // Un centro al segundo palo con el delantero esperando: se pide el remate con la palanca de cada forma.
  for (const [name, stick, near] of [['solo, sin palanca', { x: 0.3, y: 0 }, 6], ['solo, hacia atrás', { x: -1, y: 0 }, 6], ['marcado, sin palanca', { x: 0.3, y: 0 }, 1.4], ['marcado, hacia atrás', { x: -1, y: 0 }, 1.4]] as const) {
    const out: Record<string, number> = {};
    for (let i = 0; i < n * 25; i++) {
      const m = start(i * 31 + 7);
      for (let k = 0; k < 90; k++) stepMatch(m);
      const me = m.players.find((p) => p.side === 'local' && p.position === 'DC')!;
      const [L, off] = [m.pitch.length / 2, (i % 7) - 3];
      Object.assign(m, { phase: 'en-juego', controlledPlayerId: me.id, userId: me.id, ballOwnerId: null, takerId: null, shot: null, offside: false });
      me.pos = { x: L - 11, y: off * 0.6 }; me.vel = { x: 0, y: 0 };
      const rivals = m.players.filter((p) => p.side === 'visitante' && p.position !== 'POR');
      rivals.forEach((p, j) => { p.pos = { x: L - 11 + (j ? 3 + j : near), y: j ? (j % 2 ? 9 + j : -9 - j) : 0 }; });
      m.players.find((p) => p.side === 'visitante' && p.position === 'POR')!.pos = { x: L - 1.5, y: 0 };
      const [tx, ty, t] = [me.pos.x + 0.3, me.pos.y, 1.5];
      const from = { x: L - 14 - (i % 5), y: -26 };
      Object.assign(m.ball, { ...from, z: 0.3, vx: (tx - from.x) / t * 1.17, vy: (ty - from.y) / t * 1.17, vz: 9.81 * t / 2 + 0.9 / t, curl: 0 });
      m.pass = { fromId: m.players.find((p) => p.side === 'local' && p.position !== 'POR' && p !== me)!.id, toId: me.id, side: 'local', age: 0, offside: [] };
      m.lastTouchId = m.pass.fromId;
      let how = 'sin remate';
      const goals = m.teams.local.goals;
      for (let k = 0; k < 220 && m.phase === 'en-juego'; k++) {
        stepMatch(m, k === 20 ? { ...NO_INPUT, move: stick, command: { type: 'cabezazo', power: 0.6 } } : { ...NO_INPUT, move: stick, shotCharge: k > 20 && k < 60 ? 0.6 : 0 });
        if (m.shot?.shooterId === me.id) how = m.shot.how ?? 'pie';
      }
      out[how] = (out[how] ?? 0) + 1;
      if (m.teams.local.goals > goals) out[`${how} gol`] = (out[`${how} gol`] ?? 0) + 1;
    }
    console.log(name, out);
  }
}
