import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchInput, MatchPlayer, MatchState, Side } from '../../types/index.ts';
import { dirOf, isKeeper, rival, rnd } from './geometry.ts';
import { beginPenalty, onLine } from './penalty.ts';
import { stepMatch } from './step.ts';

const P = BALANCE_CONFIG.shootout;
/** Tanda de penaltis sobre el mismo motor: se tira y se para de verdad. */
export interface Shootout {
  match: MatchState;
  cast: MatchPlayer[];
  order: Record<Side, string[]>;
  kicks: Record<Side, boolean[]>;
  turn: Side;
  takerId: string;
  stage: 'listo' | 'vuelo' | 'resultado' | 'fin';
  timer: number;
  winner: Side | null;
  humans: Side[];
}

export function createShootout(played: MatchState): Shootout {
  // Copia: los goles de la tanda no cuentan en el partido.
  const m = structuredClone(played);
  const order = (side: Side) => {
    const list = m.players.filter((p) => p.side === side && !isKeeper(p) && !p.sentOff).sort((a, b) => b.skill.setPieces + b.skill.finishing - a.skill.setPieces - a.skill.finishing).map((p) => p.id);
    const first = m.teams[side].takers?.penalty;
    if (first && list.includes(first)) list.unshift(...list.splice(list.indexOf(first), 1));
    // Tú tiras el tercero: siempre te toca, y casi nunca está decidido.
    if (m.userId && list.includes(m.userId)) { list.splice(list.indexOf(m.userId), 1); list.splice(2, 0, m.userId); }
    return list;
  };
  m.halfSeconds = 1e9;
  // Aquí nadie cambia de jugador: tirador y portero son de cada persona.
  const humans = m.humans ?? [];
  delete m.humans;
  const s: Shootout = { match: m, cast: m.players, order: { local: order('local'), visitante: order('visitante') }, kicks: { local: [], visitante: [] }, turn: rnd(m) < 0.5 ? 'local' : 'visitante', takerId: '', stage: 'listo', timer: 0, winner: null, humans };
  place(s);
  return s;
}

/** En la tanda el portero no abandona su línea ni cuando el tiro ya acabó. */
function guard(s: Shootout): void {
  const keeper = s.match.players.find((p) => p.id !== s.takerId);
  if (keeper) onLine(s.match, keeper);
}

function place(s: Shootout): void {
  const m = s.match;
  const list = s.order[s.turn];
  s.takerId = list[s.kicks[s.turn].length % list.length]!;
  const taker = s.cast.find((p) => p.id === s.takerId)!;
  const keeper = s.cast.find((p) => p.side !== s.turn && isKeeper(p)) ?? s.cast.find((p) => p.side !== s.turn)!;
  const d = dirOf(s.turn);
  const L = m.pitch.length / 2;
  const put = (p: MatchPlayer, x: number, facing: number) => Object.assign(p, { pos: { x, y: 0 }, vel: { x: 0, y: 0 }, facing, action: 'libre', actionLock: 0, touchLock: 0, think: 99, energy: Math.max(p.energy, 45) });
  put(taker, d * (L - 11.5), d === 1 ? 0 : Math.PI);
  put(keeper, d * (L - 0.7), d === 1 ? Math.PI : 0);
  m.players = [taker, keeper];
  Object.assign(m, { phase: 'en-juego', setPiece: null, shot: null, pass: null, lastPasser: null, forcedKick: 'tiro', ownerImmune: 99, still: [taker.id], clock: 0, events: [], ballOwnerId: taker.id, lastTouchId: taker.id });
  const of = (side: Side | undefined) => (side === undefined ? null : side === s.turn ? taker.id : keeper.id);
  m.controlledPlayerId = s.humans.length ? of(s.humans[0]) : m.players.some((p) => p.id === m.userId) ? m.userId : null;
  m.secondPlayerId = of(s.humans[1]);
  Object.assign(m.ball, { x: d * (L - 11), y: 0, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 });
  beginPenalty(m, taker);
  s.stage = 'listo';
  s.timer = 0;
}

/** Decide quién gana, si ya no se puede alcanzar o en muerte súbita. */
export function shootoutWinner(kicks: Record<Side, readonly boolean[]>): Side | null {
  const goals = (side: Side) => kicks[side].filter(Boolean).length;
  const left = (side: Side) => Math.max(0, P.rounds - kicks[side].length);
  for (const side of ['local', 'visitante'] as const) if (goals(side) > goals(rival(side)) + left(rival(side)) && (left(side) > 0 || left(rival(side)) > 0 || kicks.local.length === kicks.visitante.length)) return side;
  return null;
}

export function stepShootout(s: Shootout, input: MatchInput, second: MatchInput = input): void {
  if (s.stage === 'fin') return;
  const m = s.match;
  s.timer += BALANCE_CONFIG.match.tickDt;
  if (s.stage === 'resultado') {
    stepMatch(m);
    guard(s);
    if (s.timer < P.resultSeconds) return;
    s.winner = shootoutWinner(s.kicks);
    if (s.winner) { s.stage = 'fin'; return; }
    s.turn = rival(s.turn);
    place(s);
    return;
  }
  const taker = m.players.find((p) => p.id === s.takerId)!;
  if (s.stage === 'listo') {
    // Los dos eligen a escondidas; el motor del partido hace el resto.
    stepMatch(m, input, second);
    if (m.ballOwnerId !== taker.id) { s.stage = 'vuelo'; s.timer = 0; }
    return;
  }
  stepMatch(m, input, second);
  guard(s);
  const goal = m.phase === 'gol';
  const over = goal || m.phase !== 'en-juego' || m.ballOwnerId !== null || m.events.some((e) => e.type === 'parada') || m.ball.vx * dirOf(s.turn) < 0.5 || s.timer > 2.2;
  if (!over) return;
  s.kicks[s.turn].push(goal);
  s.stage = 'resultado';
  s.timer = 0;
}

/** Sin gráficos, con la IA tirando y parando también por ti. */
export function runShootout(s: Shootout): Side {
  const user = s.match.userId;
  s.match.userId = null;
  s.humans = [];
  s.match.controlledPlayerId = s.match.secondPlayerId = null;
  for (let i = 0; s.stage !== 'fin' && i < 400_000; i++) stepShootout(s, { move: { x: 0, y: 0 }, sprint: false, shield: false, command: null });
  s.match.userId = user;
  return s.winner ?? 'local';
}
