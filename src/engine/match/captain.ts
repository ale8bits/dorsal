import { CAPTAIN as C } from '../../config/captain.ts';
import type { CaptainMove, CaptainState, CoinFace, MatchEvent, MatchPlayer, MatchState, TossPick } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { book } from './brawl.ts';
import { emote, rival, rnd } from './geometry.ts';
import { placeForKickoff } from './setup.ts';

const me = (s: MatchState): MatchPlayer | undefined => s.players.find((p) => p.id === s.userId && !p.sentOff);

/** Te dan el brazalete. `voice`: lo que pesa tu palabra, 0–1. */
export function makeCaptain(s: MatchState, voice: number): void {
  const p = me(s);
  if (p && s.pitch.boundary === 'lineas') s.captain = { side: p.side, voice: clamp(voice, 0, 1), talks: C.talks, mood: { local: { cards: 1, fouls: 1 }, visitante: { cards: 1, fouls: 1 } }, calmed: 0 };
}

/** La moneda al aire. Si pierdes, elige el otro capitán. */
export function flipCoin(s: MatchState, call: CoinFace): CaptainState['toss'] {
  const c = s.captain;
  if (!c || c.toss || s.tick > 0) return c?.toss;
  const fell: CoinFace = rnd(s) < 0.5 ? 'cara' : 'cruz';
  c.toss = { call, fell, won: call === fell };
  if (!c.toss.won) pickSide(s, rnd(s) < 0.5 ? 'saque' : 'campo');
  return c.toss;
}
/** Quien gana elige: sacar, o el campo con el sol a la espalda. */
export function pickSide(s: MatchState, pick: TossPick): void {
  const c = s.captain;
  if (!c?.toss || c.toss.pick || s.tick > 0) return;
  c.toss.pick = pick;
  const winner = c.toss.won ? c.side : rival(c.side);
  s.kickoffSide = c.first = pick === 'saque' ? winner : rival(winner);
  if (pick === 'campo') for (const p of s.players) if (p.side !== winner) p.energy = Math.max(5, p.energy - C.sun);
  placeForKickoff(s);
}

const soften = (s: MatchState, side: MatchPlayer['side'], cards: number, fouls: number): void => { const m = s.captain!.mood[side]; m.cards *= cards; m.fouls *= fouls; };

/** ¿Te toca hablar por algo que acaba de pasar? */
export function captainCall(s: MatchState, events: MatchEvent[]): 'arbitro' | 'rina' | null {
  const c = s.captain;
  if (!c || !me(s) || s.controlledPlayerId !== s.userId) return null;
  if (events.some((e) => e.type === 'rina')) return 'rina';
  return c.talks > 0 && events.some((e) => (e.type === 'amarilla' || e.type === 'roja') && e.side === c.side) ? 'arbitro' : null;
}

/** Devuelve si te salió bien. En una riña, `events` son los de la bronca. */
export function captainMove(s: MatchState, move: CaptainMove, events: MatchEvent[]): boolean {
  const [c, p] = [s.captain, me(s)];
  if (!c || !p) return false;
  const style = s.referee?.style ?? 'normal';
  if (move === 'callar' || move === 'apartarse') return true;
  if (move === 'respeto' || move === 'protestar') {
    if (c.talks <= 0) return false;
    c.talks--;
    if (move === 'respeto') {
      const ok = rnd(s) < C.respect.base[style] + (c.voice - 0.5) * 2 * C.respect.voice;
      if (ok) soften(s, c.side, C.respect.cards, C.respect.fouls);
      emote(p, 'protesta', 1.5);
      return ok;
    }
    const ok = rnd(s) < C.protest.base[style];
    if (ok) soften(s, rival(c.side), C.protest.cards, C.protest.fouls);
    else if (rnd(s) < C.protest.card) book(s, p, false);
    emote(p, 'protesta', 2.5);
    return ok;
  }
  if (move === 'calmar') {
    if (rnd(s) < C.brawl.risk) { book(s, p, false); return false; }
    if (rnd(s) >= C.brawl.calm + (c.voice - 0.5) * 2 * C.brawl.voice) return false;
    // La peor tarjeta de un compañero: llegas antes de que la saque.
    const mine = events.filter((e) => (e.type === 'roja' || e.type === 'amarilla') && e.side === c.side && e.playerId !== p.id);
    const worst = mine.find((e) => e.type === 'roja') ?? mine[0];
    const gone = s.teams[c.side].replaced;
    const mate = worst && [...s.players, ...gone].find((x) => x.id === worst.playerId);
    if (worst && mate) {
      s.events.splice(s.events.indexOf(worst), 1);
      if (worst.type === 'roja') { 
        mate.sentOff = false; mate.rating += 1.5;
        if (!worst.second) mate.yellow = true;
        // Ya había salido del campo: vuelve.
        if (gone.includes(mate)) { gone.splice(gone.indexOf(mate), 1); s.players.push(mate); }
      }
      else { mate.yellow = false; mate.rating += 0.25; }
      c.calmed++;
    }
    return true;
  }
  for (const x of s.players) if (x.side === c.side) x.energy = clamp(x.energy + C.brawl.fire, 0, 100);
  s.userTrust = clamp(s.userTrust + C.brawl.trust, 0, 100);
  if (rnd(s) >= C.brawl.card) return true;
  book(s, p, false);
  return false;
}
