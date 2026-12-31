import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState, Side } from '../../types/index.ts';
import { byId, emote } from './geometry.ts';

const DT = BALANCE_CONFIG.match.fixedDt;
const SECONDS = 2.5;

/** Botón C sin balón cuando llevas a un solo jugador: con el rival, otro sube a apretar contigo; con los tuyos, la pides al hueco. */
export function askHelp(s: MatchState, p: MatchPlayer): void {
  const owner = byId(s, s.ballOwnerId);
  if (!p.heading) emote(p, 'pide', 0.8);
  if (owner && owner.side !== p.side) { s.help = { side: p.side, left: SECONDS, kind: 'presion' }; return; }
  s.help = { side: p.side, left: SECONDS, kind: 'hueco' };
  s.callForBall = 1.6;
  if (owner) owner.think = Math.min(owner.think, 0.12);
}
export function stepHelp(s: MatchState): void { if (s.help && (s.help.left -= DT) <= 0) delete s.help; }
/** Uno más a por quien la lleva. */
export const extraPress = (s: MatchState, side: Side): number => (s.help?.kind === 'presion' && s.help.side === side ? 1 : 0);
/** ¿Se la pone por delante? Solo a quien la ha pedido así. */
export const wantsAhead = (s: MatchState, to: MatchPlayer): boolean => s.help?.kind === 'hueco' && to.id === s.userId;
