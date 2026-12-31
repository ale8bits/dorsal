/** Cómo se porta el cambio automático con alguien que defiende sin tocar C. Uso: node scripts/switching.ts [segundos] [semilla] [modo] */
import { createMatch } from '../src/engine/match/setup.ts';
import { NO_INPUT, stepMatch } from '../src/engine/match/step.ts';
import { interceptPoint } from '../src/engine/match/geometry.ts';
import { sheet } from '../tests/team.ts';

const until = Date.now() + Number(process.argv[2] ?? 40) * 1000;
let defend = 0, changes = 0, flicker = 0, beaten = 0, loose = 0, best = 0, won = 0, lost = 0;
for (let seed = Number(process.argv[3] ?? 1); Date.now() < until; seed += 10) {
  const m = createMatch({ id: 'x', competitionId: 'x', seed: seed * 911, home: sheet('L', 80), away: sheet('V', 80) });
  m.humans = ['local'];
  if (process.argv[4]) Object.assign(m, { switching: process.argv[4] });
  let last = '', since = 9;
  while (m.phase !== 'final' && Date.now() < until) {
    const me = m.players.find((p) => p.id === m.controlledPlayerId);
    const owner = m.players.find((p) => p.id === m.ballOwnerId);
    const mine = owner?.side === 'local' || m.pass?.side === 'local';
    const a = me ? Math.atan2(m.ball.y - me.pos.y, m.ball.x - me.pos.x) + Math.sin(m.tick / 50) * 0.5 : 0;
    const chase = me && owner && !mine && Math.hypot(owner.pos.x - me.pos.x, owner.pos.y - me.pos.y) < 12;
    stepMatch(m, { ...NO_INPUT, move: mine ? { x: 1, y: 0 } : { x: Math.cos(a), y: Math.sin(a) }, sprint: true, press: Boolean(chase),
      command: owner && owner.id === me?.id && m.tick % 50 === 0 ? { type: 'pase', kind: 'raso', power: 0.1 } : null });
    if (m.phase !== 'en-juego') { last = ''; continue; }
    if (owner?.side === 'visitante' && m.ballOwnerId !== owner.id) { if (m.players.find((p) => p.id === m.ballOwnerId)?.side === 'local' || !m.pass) won++; }
    if (mine) { last = ''; continue; }
    const now = m.players.find((p) => p.id === m.controlledPlayerId);
    if (!now) continue;
    defend++; since += 1 / 60;
    if (last && now.id !== last) { changes++; if (since < 0.6) flicker++; since = 0; }
    last = now.id;
    // El rival ya te ha dejado atrás: la portería propia está en x negativa.
    if (owner && now.pos.x > owner.pos.x + 2.5) beaten++;
    if (!owner) {
      loose++;
      const t = m.players.filter((p) => p.side === 'local' && p.position !== 'POR').map((p) => ({ id: p.id, t: interceptPoint(m, p).t })).sort((x, y) => x.t - y.t);
      if ((t.find((x) => x.id === now.id)?.t ?? 9) <= t[0]!.t + 0.3) best++;
    }
  }
  lost += m.teams.visitante.goals;
}
const min = defend / 3600;
console.log(process.argv[4] ?? 'actual', JSON.stringify({ minutos: +min.toFixed(1), cambiosPorMin: +(changes / min).toFixed(1), parpadeo: `${Math.round(flicker / Math.max(1, changes) * 100)} %`, superado: `${Math.round(beaten / defend * 100)} %`, mejorEnSueltos: `${Math.round(best / Math.max(1, loose) * 100)} %`, robosPorMin: +(won / min).toFixed(1), golesContra: +(lost / min).toFixed(2) }));
