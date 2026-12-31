/** Qué pasa con los pases de una persona que apunta y mide regular. Uso: node scripts/passes.ts [segundos] [semilla] [barrio] */
import { createMatch } from '../src/engine/match/setup.ts';
import { NO_INPUT, stepMatch } from '../src/engine/match/step.ts';
import type { MatchInput } from '../src/types/index.ts';
import { sheet } from '../tests/team.ts';

const street = process.argv[4] === 'barrio';
const team = (id: string) => { const t = sheet(id, 80); return street ? { ...t, starters: t.starters.filter((_, i) => [0, 2, 5, 8, 9].includes(i)) } : t; };
const until = Date.now() + Number(process.argv[2] ?? 40) * 1000;
const out: Record<string, number> = { bien: 0, cortado: 0, fuera: 0, fueraDeJuego: 0, perdido: 0 };
let total = 0;
for (let seed = Number(process.argv[3] ?? 1); Date.now() < until; seed += 10) {
  const m = createMatch({ id: 'x', competitionId: 'x', seed: seed * 733, home: team('L'), away: team('V'), street });
  m.humans = ['local'];
  let r = seed * 9301 + 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  let hold = 0, power = 0, aim = 0, flying = 0, target = '';
  while (m.phase !== 'final' && Date.now() < until) {
    const me = m.players.find((p) => p.id === m.controlledPlayerId);
    const input: MatchInput = { ...NO_INPUT, move: { x: 0, y: 0 }, press: true };
    if (me && m.ballOwnerId === me.id && m.phase === 'en-juego') {
      if (hold <= 0) {
        // Elige a un compañero visible, por delante si puede, con hasta 30 grados de error y la fuerza a ojo.
        const mates = m.players.filter((p) => p.side === 'local' && p !== me && p.position !== 'POR' && Math.hypot(p.pos.x - me.pos.x, p.pos.y - me.pos.y) < 32 && p.pos.x > me.pos.x - 8);
        const to = mates[Math.floor(rnd() * mates.length)];
        const d = to ? Math.hypot(to.pos.x - me.pos.x, to.pos.y - me.pos.y) : 15;
        aim = to ? Math.atan2(to.pos.y - me.pos.y, to.pos.x - me.pos.x) + (rnd() * 2 - 1) * 0.52 : 0;
        power = Math.min(1, Math.max(0.05, (d - 5) / 30 + (rnd() * 2 - 1) * 0.3));
        hold = 0.35 + power * 0.75;
      }
      hold -= 1 / 60;
      input.move = { x: Math.cos(aim), y: Math.sin(aim) };
      input.passCharge = power;
      if (hold <= 0) { input.command = { type: 'pase', kind: 'raso', power }; }
    } else { hold = 0; if (flying) input.move = { x: Math.cos(aim), y: Math.sin(aim) }; } // Tras pasar, el pulgar sigue en la palanca.
    const phase = m.phase;
    stepMatch(m, input);
    if (input.command && m.pass) { total++; flying = 1; target = m.pass.toId ?? ''; continue; }
    if (!flying) continue;
    const owner = m.players.find((p) => p.id === m.ballOwnerId);
    if (owner) { out[owner.side === 'local' ? 'bien' : 'cortado']!++; flying = 0; }
    else if (phase === 'en-juego' && m.phase !== 'en-juego') { out[m.setPiece?.type === 'falta' ? 'fueraDeJuego' : 'fuera']!++; flying = 0; }
    else if (!m.players.some((p) => p.id === target) && target) { out.perdido!++; flying = 0; }
  }
}
console.log(JSON.stringify({ pases: total, ...Object.fromEntries(Object.entries(out).map(([k, v]) => [k, `${Math.round(v / total * 100)} %`])) }));
