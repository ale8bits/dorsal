import { FLOW as F } from '../../config/plots.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { DeedId, Flow, MatchPlayer, MatchState, PlayKind } from '../../types/index.ts';
import { credit } from './roles.ts';
import { dirOf, isKeeper, isOffside, laneRisk, rnd } from './geometry.ts';

const M = BALANCE_CONFIG.match;
const { tickDt: DT } = M;
export const newFlow = (): Flow => ({ chain: [], left: 0, total: 0, last: null, cold: 0, dribbles: 0, sent: null, back: null, deeds: { saves: 0, steals: 0, made: 0, beats: 0 } });
const DEED: Partial<Record<PlayKind, DeedId>> = { robo: 'steals', hueco: 'made', centro: 'made', regate: 'beats' };

/** Has hecho una jugada. Si es distinta de las que llevas encadenadas, la defensa se abre un poco más. */
export function played(s: MatchState, p: MatchPlayer, kind: PlayKind): void {
  const f = s.flow;
  if (!f || p.id !== s.userId) return;
  if (f.left <= 0) f.chain = [];
  if (!f.chain.includes(kind)) { f.chain.push(kind); p.rating += F.rating; }
  f.left = F.seconds;
  const deed = DEED[kind];
  if (deed) f.deeds[deed]++;
  f.last = kind;
  f.total++;
  f.cold = 0;
  if (kind !== 'regate') f.dribbles = 0;
}
export const flowLevel = (s: MatchState): number => (s.flow && s.flow.left > 0 ? Math.min(3, s.flow.chain.length) : 0);

export function stepFlow(s: MatchState): void {
  const f = s.flow;
  if (!f) return;
  if (f.left > 0 && (f.left -= DT) <= 0) f.chain = [];
  if (f.back && (f.back.left -= DT) <= 0) f.back = null;
}

/** Un pase de los tuyos sale: se apunta cómo, para saber qué jugada era si llega. */
export function passSent(s: MatchState, p: MatchPlayer, kind: string): void {
  const f = s.flow;
  const user = f && s.players.find((o) => o.id === s.userId);
  if (!f || !user || user.side !== p.side) return;
  f.sent = { kind, from: p.id, wall: f.back?.id === p.id && f.sent?.wall === true };
  f.back = null;
}
/** Alguien se queda el balón. */
export function ballGained(s: MatchState, p: MatchPlayer): void {
  const f = s.flow;
  const user = f && s.players.find((o) => o.id === s.userId);
  if (!f || !user) return;
  if (p.side !== user.side) { Object.assign(f, { chain: [], left: 0, sent: null, back: null }); return; }
  const sent = s.pass?.side === p.side ? f.sent : null;
  f.sent = null;
  if (!sent || sent.from === p.id) return;
  const ahead = p.pos.x * dirOf(p.side);
  const deep = ahead > s.pitch.length * F.cross;
  if (sent.from === user.id) {
    if (sent.kind === 'filtrado' || (deep && sent.kind === 'centro')) { played(s, user, sent.kind === 'centro' ? 'centro' : 'hueco'); credit(user, 'made'); }
    if (!isKeeper(p)) f.back = { id: p.id, left: F.back.seconds };
  } else if (p.id === user.id) {
    if (sent.wall) played(s, user, 'pared');
    else if (sent.kind === 'filtrado') played(s, user, 'desmarque');
  }
}
/** Se la dejaste y has salido corriendo: te la devuelve al hueco sin pensárselo. */
export function wallMate(s: MatchState, p: MatchPlayer): MatchPlayer | null {
  const f = s.flow;
  if (!f?.back || f.back.id !== p.id || s.takerId === p.id) return null;
  const user = s.players.find((o) => o.id === s.userId);
  if (!user || user.vel.x * dirOf(user.side) < F.back.run || isOffside(s, user)) return null;
  const at = { x: user.pos.x + user.vel.x * 0.8, y: user.pos.y + user.vel.y * 0.8 };
  if (laneRisk(s, p.side, p.pos, at) > F.back.risk) return null;
  // Si no la pides, unas veces te la devuelve y otras juega él.
  if (s.callForBall <= 0 && rnd(s) > M.receive.ai.wall) { f.back = null; return null; }
  f.sent = { kind: 'filtrado', from: p.id, wall: true };
  return user;
}

/** Tu tiro, o el de un compañero al que pusiste a rematar: lo que le cuesta de más al portero. */
export function shotEdge(s: MatchState, p: MatchPlayer, far: number, plain: boolean): { tricky: number; aim: number } {
  const f = s.flow;
  const user = f && s.players.find((o) => o.id === s.userId);
  if (!f || !user || user.side !== p.side) return { tricky: 0, aim: 1 };
  const n = flowLevel(s);
  if (n || p.id !== user.id || !plain || far < F.read.far) { if (p.id === user.id) f.dribbles = 0; return { tricky: F.keeper[n]!, aim: F.aim[n]! }; }
  // Tirar de lejos sin haber movido a nadie: la primera vale; a fuerza de repetir, te esperan.
  const known = Math.min(F.read.most, f.cold);
  f.cold++;
  return { tricky: -known * F.read.shot, aim: 1 };
}
/** Regatear una y otra vez sin soltarla: el siguiente ya sabe por dónde vas. */
export function dribbleRead(s: MatchState, p: MatchPlayer): number {
  const f = s.flow;
  if (!f || p.id !== s.userId) return 0;
  return Math.max(0, f.dribbles++ - 1) * F.read.dribble;
}
