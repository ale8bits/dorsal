import { BALANCE_CONFIG } from '../config/balance.ts';
import { lineOf } from '../engine/match/formations.ts';
import { minuteOf } from '../engine/match/kicks.ts';
import { substitute } from '../engine/match/setup.ts';
import { runMatch } from '../engine/match/step.ts';
import type { CareerState, MatchState } from '../types/index.ts';
import { bootColor } from './life.ts';

/** Empiezas sentado: se juega solo hasta que te llaman, y entras por el más cansado de tu línea. */
export function waitOnBench(st: CareerState, m: MatchState): void {
  const minute = BALANCE_CONFIG.match.benchEntryMinute;
  runMatch(m, (s) => minuteOf(s) >= minute && s.phase === 'en-juego' && s.ballOwnerId !== null);
  const side = m.teams.local.bench.some((p) => p.id === m.userId) ? 'local' : 'visitante';
  const line = lineOf(st.player.position);
  const mates = m.players.filter((p) => p.side === side && p.id !== m.ballOwnerId && (line === 'POR') === (p.position === 'POR'));
  const out = mates.sort((a, b) => Number(lineOf(b.position) === line) - Number(lineOf(a.position) === line) || a.energy - b.energy)[0];
  if (!out) return;
  m.teams[side].substitutionsLeft = Math.max(1, m.teams[side].substitutionsLeft);
  substitute(m, side, out.id, m.userId!, minute);
}
/** Las botas que llevas puestas también se ven en el campo. */
export function dressUp(st: CareerState, m: MatchState): void {
  const color = bootColor(st);
  if (color) for (const p of [...m.players, ...m.teams.local.bench, ...m.teams.visitante.bench]) if (p.id === m.userId) p.look = { ...p.look, bootColor: color };
}
