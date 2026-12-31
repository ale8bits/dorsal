/** Cuántos pases a tu jugador llegan a su sitio según lo que hagas con la palanca. Uso: node scripts/receive.ts [partidos] */
import { BALANCE_CONFIG } from '../src/config/balance.ts';
import { createMatch } from '../src/engine/match/setup.ts';
import { NO_INPUT, stepMatch } from '../src/engine/match/step.ts';
import { sheet } from '../tests/team.ts';

const n = Number(process.argv[2] ?? 10);
const A = BALANCE_CONFIG.match.assist as { receiver: number; loose: number; reach: number; control: number };
const full = { ...A };
for (const on of [false, true]) {
  Object.assign(A, on ? full : { receiver: 0, loose: 0, reach: 0, control: 0 });
  let sent = 0, got = 0, all = 0, ok = 0;
  for (let i = 0; i < n; i++) {
    const m = createMatch({ id: 'x', competitionId: 'x', seed: i * 101 + 3, home: sheet('L', 78), away: sheet('V', 78), userId: 'L9' });
    let waiting = false;
    while (m.phase !== 'final') {
      // Se ofrece cerca de la jugada y, cuando le viene el balón, corre hacia él con hasta 60 grados de error.
      const me = m.players.find((p) => p.id === 'L9');
      if (!me) break;
      const goal = waiting ? m.ball : { x: Math.min(30, m.ball.x + 9), y: m.ball.y * 0.6 + 6 };
      const gap = Math.hypot(goal.x - me.pos.x, goal.y - me.pos.y);
      const a = Math.atan2(goal.y - me.pos.y, goal.x - me.pos.x) + (waiting ? Math.sin(sent * 2.4) * 1.05 : 0);
      const push = gap > 1.5 ? 1 : 0;
      stepMatch(m, { ...NO_INPUT, move: { x: Math.cos(a) * push, y: Math.sin(a) * push }, command: m.ballOwnerId === 'L9' ? { type: 'pase', kind: 'raso', power: 0.5 } : null });
      const now = m.pass?.toId === 'L9';
      if (now && !waiting) sent++;
      if (waiting && !now && m.ballOwnerId === 'L9') got++;
      waiting = now;
    }
    for (const t of Object.values(m.teams)) { all += t.stats.passes; ok += t.stats.passesCompleted; }
  }
  console.log(on ? 'con ayuda' : 'sin ayuda', { pases: sent, recibidos: `${Math.round(got / sent * 100)} %`, aciertoGeneral: `${Math.round(ok / all * 100)} %` });
}
