/** Mide robos: cuántas veces por partido el balón pasa directo de un pie al rival, y qué acierto tiene quien entra. Uso: node scripts/steals.ts [partidos] */
import { createMatch } from '../src/engine/match/setup.ts';
import { stepMatch } from '../src/engine/match/step.ts';
import { sheet } from '../tests/team.ts';

const n = Number(process.argv[2] ?? 12);
const t = { entradas: 0, ganadas: 0, faltas: 0, goles: 0, tiros: 0, corners: 0, penaltis: 0, pases: 0 };
for (let i = 0; i < n; i++) {
  const m = createMatch({ id: 'x', competitionId: 'x', seed: i * 7919 + 1, home: sheet('L', 78), away: sheet('V', 78) });
  let pen = false;
  while (m.phase !== 'final') {
    const locks = new Map(m.players.map((p) => [p.id, p.actionLock]));
    const owner = m.players.find((p) => p.id === m.ballOwnerId);
    stepMatch(m);
    t.entradas += m.players.filter((p) => (p.action === 'entrada' || p.action === 'barrida' || p.action === 'suelo') && p.actionLock > locks.get(p.id)! + 0.1 && p.side !== owner?.side).length;
    if (owner && m.ballOwnerId !== owner.id && owner.touchLock > 0.5 && m.phase === 'en-juego' && !m.pass && !m.shot) t.ganadas++;
    if (m.setPiece?.type === 'penalti' && !pen) t.penaltis++;
    pen = m.setPiece?.type === 'penalti';
  }
  for (const side of ['local', 'visitante'] as const) { const s = m.teams[side].stats; t.faltas += s.fouls; t.goles += m.teams[side].goals; t.tiros += s.shots; t.corners += s.corners; t.pases += s.passesCompleted / s.passes / 2; }
}
console.log(Object.fromEntries(Object.entries(t).map(([k, v]) => [k, +(v / n).toFixed(2)])));
