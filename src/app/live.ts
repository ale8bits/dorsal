import { duoOf } from '../engine/match/flair.ts';
import { attackingSide, homePosition } from '../engine/match/ai.ts';
import { clockText, minuteOf } from '../engine/match/kicks.ts';
import { kickIntent } from '../engine/match/intent.ts';
import type { Shootout } from '../engine/match/shootout.ts';
export type { Shootout };
import { offsideLine } from '../engine/match/geometry.ts';
import { nextOf } from '../engine/match/duel.ts';
import { airMove } from '../engine/match/aerial.ts';
import type { CareerState, MatchState, Side, Vec2 } from '../types/index.ts';
import { MENTALITY } from './labels.ts';
import { clubView } from './views.ts';
import { clubOf } from '../engine/career/world.ts';

/** Entre dos celulares, cada uno se ve a sí mismo como el primer jugador. */
export const linkedView = (m: MatchState, host: boolean): MatchState => (host || !m.humans ? m : { ...m, controlledPlayerId: m.secondPlayerId ?? null, secondPlayerId: m.controlledPlayerId, humans: [...m.humans].reverse() });
export const linkedShootout = (s: Shootout, host: boolean): Shootout => (host ? s : { ...s, humans: [...s.humans].reverse(), match: { ...s.match, controlledPlayerId: s.match.secondPlayerId ?? null, secondPlayerId: s.match.controlledPlayerId } });

/** Datos del marcador y del panel durante el partido. */
export function hudView(st: CareerState, m: MatchState) {
  const user = m.players.find((p) => p.id === m.userId);
  const side: Side = m.humans?.[0] ?? user?.side ?? (m.teams.local.clubId === st.player.clubId || m.teams.local.clubId === `nat-${st.player.nationality}` ? 'local' : 'visitante');
  const { local, visitante } = m.teams;
  const possession = local.stats.possessionSeconds + visitante.stats.possessionSeconds;
  const line = (s: Side) => {
    const t = m.teams[s].stats;
    return { shots: t.shots, onTarget: t.shotsOnTarget, xg: t.xg.toFixed(2), passes: t.passes ? Math.round(t.passesCompleted / t.passes * 100) : 0, corners: t.corners, fouls: t.fouls };
  };
  const controlled = m.players.find((p) => p.id === m.controlledPlayerId);
  return {
    home: clubView(clubOf(st, local.clubId)), away: clubView(clubOf(st, visitante.clubId)), score: [local.goals, visitante.goals] as const,
    minute: minuteOf(m), clock: clockText(m), added: m.added ?? 0, side, mentality: MENTALITY[m.teams[side].mentality], onPitch: Boolean(user),
    energy: Math.round(controlled?.energy ?? 0), rating: (user?.rating ?? 6).toFixed(1), controlling: controlled ? (controlled.id === m.userId ? 'Tú' : controlled.name) : '',
    possession: possession ? Math.round(local.stats.possessionSeconds / possession * 100) : 50, local: line('local'), visitante: line('visitante'),
    duel: m.humans?.length === 2, team: m.humans !== undefined,
    aiming: controlled !== undefined && m.ballOwnerId === controlled.id && m.forcedKick === 'tiro',
    diving: controlled !== undefined && m.penalty?.keeperId === controlled.id && m.penalty.stage !== 'tirado',
    penalty: m.penalty != null,
    corner: m.cornerAim != null && controlled !== undefined && m.ballOwnerId === controlled.id,
    aerial: controlled !== undefined && aerialFor(m, controlled),
    keeper: controlled?.position === 'POR', shot: m.shot !== null && m.shot.side !== side,
    rivalHas: m.players.some((p) => p.id === m.ballOwnerId && p.side !== side),
    owns: controlled !== undefined && m.ballOwnerId === controlled.id,
  };
}

/** Qué hacen los botones de un jugador ahora mismo. */
export function padFor(m: MatchState, id: string | null): 'mio' | 'rival' | 'nadie' | 'aire' | 'corner' {
  const p = m.players.find((x) => x.id === id);
  if (!p) return 'nadie';
  const owner = m.players.find((x) => x.id === m.ballOwnerId);
  if (owner?.id === p.id) return m.cornerAim != null ? 'corner' : 'mio';
  return aerialFor(m, p) ? 'aire' : owner && owner.side !== p.side ? 'rival' : 'nadie';
}

/** Nombre de los botones con balón según a dónde apuntas; null si cada uno hace lo de siempre. */
export function aimedPads(m: MatchState, id: string | null, aim: { x: number; y: number }): [string, string, string] | null {
  const p = m.players.find((x) => x.id === id);
  // Por el aire, el botón dice cómo vas a rematar.
  if (p && aerialFor(m, p)) return ['PASE', AIR[airMove(m, { ...p, heading: { left: 1, power: 0, aim } })], 'ELEVADO'];
  if (!p || m.ballOwnerId !== p.id || m.cornerAim || m.forcedKick) return null;
  const [b, a, c] = (['pase', 'tiro', 'elevado'] as const).map((k) => kickIntent(m, p, aim, k));
  return [b === 'tira' ? 'TIRO' : 'PASE', a === 'pasa' ? 'PASE' : 'TIRO', c === 'tira' ? 'VASELINA' : c === 'pasa' ? 'CENTRO' : 'ELEVADO'];
}

/** Saque pendiente: dónde está el balón hasta que alguien lo juega. `spot` es el último saque visto. */
export function restartSpot(m: MatchState, spot: { x: number; y: number } | null): { x: number; y: number } | null {
  if (m.phase === 'saque-centro' || (m.phase === 'balon-parado' && m.staged)) return { x: m.ball.x, y: m.ball.y };
  return spot && m.phase === 'en-juego' && Math.hypot(m.ball.x - spot.x, m.ball.y - spot.y) < 2 ? spot : null;
}

/** ¿Está el balón suelto y puede ir a rematarlo? No, si es él quien acaba de soltarlo. */
export const looseFor = (m: MatchState, p: MatchState['players'][number] | undefined): boolean =>
  p !== undefined && p.position !== 'POR' && m.phase === 'en-juego' && !m.ballOwnerId && !m.shot && m.pass?.fromId !== p.id && m.barredId !== p.id;

/** ¿Viene un balón por alto que este jugador puede cabecear? */
export function aerialFor(m: MatchState, p: MatchState['players'][number] | undefined): boolean {
  const b = m.ball;
  if (!p || m.phase !== 'en-juego' || m.ballOwnerId || m.shot || p.position === 'POR' || (b.z < 1.2 && b.vz < 3)) return false;
  // Cuándo baja a la altura de la cabeza, y dónde.
  const peak = b.vz * b.vz + 2 * 9.81 * (b.z - 2.2);
  if (peak < 0) return false;
  const t = (b.vz + Math.sqrt(peak)) / 9.81;
  return t > 0.02 && Math.hypot(b.x + b.vx * t * 0.88 - p.pos.x, b.y + b.vy * t * 0.88 - p.pos.y) < 4 + t * 6;
}

/** Línea del fuera de juego cuando atacas y estás cerca de ella. */
export function offsideHint(m: MatchState): { x: number; off: boolean } | null {
  const me = m.players.find((p) => p.id === m.controlledPlayerId);
  if (!me || !m.offside || m.restart || m.phase !== 'en-juego' || m.pitch.boundary === 'muros' || m.ballOwnerId === me.id || attackingSide(m) !== me.side) return null;
  const d = me.side === 'local' ? 1 : -1;
  const line = offsideLine(m, me.side);
  return me.pos.x * d > line - 7 && line > 1 ? { x: line * d, off: me.pos.x * d > line + 0.35 } : null;
}

/** A quién pasarías ahora con el botón de cambiar: se marca antes de pulsarlo. */
export const nextHint = (m: MatchState): string | null =>
  !m.humans || m.phase !== 'en-juego' || !m.controlledPlayerId || m.pass?.side === m.humans[0] ? null : nextOf(m, m.humans[0]!, m.controlledPlayerId);

/** Dónde te espera el DT, si estás lejos y el balón no depende de ti. */
export function zoneHint(m: MatchState): { x: number; y: number } | null {
  const me = m.players.find((p) => p.id === m.controlledPlayerId);
  if (!me || m.humans || me.position === 'POR' || m.phase !== 'en-juego' || m.ballOwnerId === me.id || m.pass?.toId === me.id) return null;
  const z = homePosition(m, me, attackingSide(m) === me.side);
  const at = { x: Math.max(-m.pitch.length / 2 + 4, Math.min(m.pitch.length / 2 - 4, z.x)), y: Math.max(-m.pitch.width / 2 + 3, Math.min(m.pitch.width / 2 - 3, z.y)) };
  return Math.hypot(at.x - me.pos.x, at.y - me.pos.y) > (m.pitch.boundary === 'muros' ? 9 : 13) ? at : null;
}

/** Marcador de la tanda. */
export function shootoutView(st: CareerState, s: Shootout, linked = false) {
  const m = s.match;
  const taker = s.cast.find((p) => p.id === s.takerId)!;
  const me = m.controlledPlayerId;
  const duel = s.humans.length === 2 && !linked;
  const side: Side = s.humans[0] ?? hudView(st, { ...m, players: s.cast }).side;
  const team = (x: Side) => {
    const kicks = s.kicks[x];
    return { club: clubView(clubOf(st, m.teams[x].clubId)), goals: kicks.filter(Boolean).length, dots: Array.from({ length: Math.max(5, kicks.length) }, (_, i) => (kicks[i] === undefined ? '' : kicks[i] ? 'ok' : 'ko')) };
  };
  return {
    side, won: s.winner === side, duel, linked, winner: s.winner ? clubOf(st, m.teams[s.winner].clubId).identity.name : '', turn: s.turn === 'local' ? 0 : 1, teams: [team('local'), team('visitante')] as const, key: `${s.stage}${s.kicks.local.length}${s.kicks.visitante.length}`,
    taker: duel ? `Tira ${taker.name}` : taker.id === me ? 'Te toca a ti' : `Tira ${taker.name}`,
    hint: duel ? (taker.id === me ? 'Jugador 1 tira: W o S y mantén G · Jugador 2 para: flechas' : 'Jugador 2 tira: flechas y mantén L · Jugador 1 para: W o S') : taker.id === me ? 'W o S para elegir palo · Mantén y suelta: K tiro, I picado, Espacio raso' : me ? 'W o S para elegir tu lado · Te lanzas cuando tire' : 'Sufre con los tuyos',
  };
}

const AIR = { cabezazo: 'CABEZA', volea: 'VOLEA', chilena: 'CHILENA' } as const;
const TEXT: Partial<Record<MatchState['events'][number]['type'], string>> = {
  rina: '¡Riña!', ventaja: '¡Sigue! Ventaja',
  gol: '¡GOL!', amarilla: 'Amarilla', roja: '¡Roja!', parada: '¡Paradón!', poste: '¡Al palo!', cambio: 'Cambio', lesion: 'Se duele', falta: 'Falta', 'fuera-de-juego': 'Fuera de juego',
};
/** Eventos nuevos desde el índice dado, con texto listo. */
export function newEvents(m: MatchState, from: number) {
  const people = [...m.players, ...m.teams.local.replaced, ...m.teams.visitante.replaced];
  return m.events.slice(from).map((e) => {
    const who = people.find((p) => p.id === e.playerId);
    return { duo: e.type === 'gol' && duoOf(m, e) !== null, type: e.type, side: e.side, mine: e.playerId === m.userId, minute: e.minute, how: e.how ?? null, text: TEXT[e.type] ?? '', who: who?.name ?? (e.type === 'gol' ? 'En propia puerta' : '') };
  });
}

/** Fotografía ligera para la repetición de un gol. */
export interface Frame { ball: MatchState['ball']; owner: string | null; players: { x: number; y: number; vx: number; vy: number; facing: number; action: MatchState['players'][number]['action']; lock: number; save: MatchState['players'][number]['save']; hands: boolean; dive: MatchState['players'][number]['dive'] }[] }
export const capture = (m: MatchState): Frame => ({
  ball: { ...m.ball }, owner: m.ballOwnerId,
  players: m.players.map((p) => ({ x: p.pos.x, y: p.pos.y, vx: p.vel.x, vy: p.vel.y, facing: p.facing, action: p.action, lock: p.actionLock, save: p.save, hands: p.hands === true, dive: p.dive ? { ...p.dive } : null })),
});
/** Estado falso, solo para dibujar. No toca el partido real. */
export function replayState(m: MatchState, f: Frame): MatchState {
  return {
    ...m, ball: f.ball, ballOwnerId: f.owner, controlledPlayerId: null, passTarget: null, phase: 'en-juego',
    players: m.players.map((p, i) => { const q = f.players[i]; return q ? { ...p, pos: { x: q.x, y: q.y }, vel: { x: q.vx, y: q.vy }, facing: q.facing, action: q.action, actionLock: q.lock, save: q.save, hands: q.hands, dive: q.dive } : p; }),
  };
}

/** Hacia dónde se dibuja la flecha de quien juega solo; null si no hay penalti o si la vería el contrario. */
export function penaltyArrow(s: MatchState): Vec2 | null {
  const k = s.penalty;
  if (!k || k.stage === 'tirado' || s.secondPlayerId) return null;
  const d = Math.sign(k.spot.x) || 1;
  return s.controlledPlayerId === k.takerId ? { x: d, y: k.aim * 0.8 } : s.controlledPlayerId === k.keeperId ? { x: -d * (k.dive ? 0.25 : 1), y: k.dive } : null;
}
