/** Cuántos tiros de una persona acaban dentro, según distancia y barra. Uso: node scripts/finishing.ts [n] */
import { createMatch } from '../src/engine/match/setup.ts';
import { NO_INPUT, stepMatch } from '../src/engine/match/step.ts';
import { sheet } from '../tests/team.ts';

const N = Number(process.argv[2] ?? 120);
for (const ovr of [65, 80, 92]) {
console.log(`— remate ${ovr}`);
for (const d of [9, 15, 21, 28, 35]) {
  const row = [0.2, 0.5, 0.75, 1].map((power) => {
    let goals = 0, speed = 0, over = 0;
    for (let seed = 1; seed <= N; seed++) {
      const m = createMatch({ id: 'x', competitionId: 'x', seed: seed * 77, home: sheet('L', 80), away: sheet('V', 80) });
      m.humans = ['local'];
      const me = m.players.find((p) => p.id === 'L9')!, keeper = m.players.find((p) => p.side === 'visitante' && p.position === 'POR')!, back = m.players.find((p) => p.id === 'V3')!;
      me.skill = { ...me.skill, finishing: ovr };
      m.players = [me, keeper, back];
      const L = m.pitch.length / 2;
      me.pos = { x: L - d, y: (seed % 13) - 6 }; keeper.pos = { x: L - 2, y: (seed % 13 - 6) * 0.25 }; back.pos = { x: L - d - 1, y: me.pos.y + 2 };
      Object.assign(m, { phase: 'en-juego', controlledPlayerId: me.id, ballOwnerId: me.id, ownerImmune: 5 });
      Object.assign(m.ball, { x: me.pos.x + 0.5, y: me.pos.y });
      stepMatch(m, { ...NO_INPUT, move: { x: 1, y: seed % 3 - 1 }, command: { type: 'tiro', power, curl: 0 } });
      speed += Math.hypot(m.ball.vx, m.ball.vy) / N;
      for (let i = 0; i < 180 && m.phase === 'en-juego' && !m.ballOwnerId; i++) { const x = m.ball.x; const z = m.ball.z; stepMatch(m); if (x < L && m.ball.x >= L - 0.4 && z > m.pitch.goalHeight) { over++; break; } }
      if (m.teams.local.goals) goals++;
    }
    return `${Math.round(goals / N * 100)} % (${Math.round(over / N * 100)} alto, ${speed.toFixed(0)} m/s)`;
  });
  console.log(`${d} m`, row.join(' · '));
}
}
