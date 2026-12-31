/** Calibra el motor: medias de N partidos. Uso: node scripts/match-stats.ts [partidos] [ovrLocal] [ovrVisitante] */
import { createMatch } from '../src/engine/match/setup.ts';
import { runMatch } from '../src/engine/match/step.ts';
import { sheet } from '../tests/team.ts';

const [n = 30, a = 78, b = 78] = process.argv.slice(2).map(Number);
const sum: Record<string, number> = {};
const add = (k: string, v: number) => { sum[k] = (sum[k] ?? 0) + v; };
const t0 = Date.now();
for (let i = 0; i < n; i++) {
  const m = createMatch({ id: 'x', competitionId: 'x', seed: i * 7919 + 1, home: sheet('L', a), away: sheet('V', b) });
  runMatch(m);
  const { local: l, visitante: v } = m.teams;
  add('golL', l.goals); add('golV', v.goals); add('ganaL', +(l.goals > v.goals)); add('empate', +(l.goals === v.goals));
  for (const k of ['shots', 'shotsOnTarget', 'xg', 'passes', 'passesCompleted', 'fouls', 'corners'] as const) add(k, l.stats[k] + v.stats[k]);
  add('posL', l.stats.possessionSeconds / (l.stats.possessionSeconds + v.stats.possessionSeconds));
  for (const e of m.events) if (['amarilla', 'roja', 'parada', 'poste'].includes(e.type)) add(e.type, 1);
  for (const p of m.players) { add('nota', p.rating / m.players.length); add('energia', p.energy / m.players.length); }
}
console.log(Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, +(v / n).toFixed(2)])), `${((Date.now() - t0) / n).toFixed(0)} ms/partido`);
