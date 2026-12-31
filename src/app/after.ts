import { CAPTAIN } from '../config/captain.ts';
import { MATCHDAY } from '../config/matchday.ts';
import { pledgeKept } from '../engine/match/halftime.ts';
import { rival } from '../engine/match/geometry.ts';
import { clubOf } from '../engine/career/world.ts';
import type { CareerState, DramaEffects, MatchPlayer, MatchState } from '../types/index.ts';
import { halftimeRole } from './halftime.ts';
import { roleFacts } from './roles.ts';
import { isYouth, matchVisuals } from './views.ts';

const S = MATCHDAY.star;
/** Todos los que jugaron. */
const played = (m: MatchState): MatchPlayer[] => [...m.players, ...m.teams.local.replaced, ...m.teams.visitante.replaced].filter((p) => p.enteredAt !== null);
const me = (m: MatchState) => played(m).find((p) => p.id === m.userId);

/** La mejor nota; ganar pesa un poco. */
export function bestOf(m: MatchState): MatchPlayer {
  const score = (p: MatchPlayer) => p.rating + (m.teams[p.side].goals > m.teams[rival(p.side)].goals ? S.win : 0) + p.goals * 0.05 - (p.sentOff ? 9 : 0);
  return played(m).reduce((a, b) => (score(b) > score(a) ? b : a));
}
/** ¿Partidazo tuyo, en un campo con grada? Entonces puedes regalar la camiseta. */
export function shirtOffer(st: CareerState, m: MatchState, quick: boolean): boolean {
  const p = me(m);
  return !quick && !!p && st.phase === 'semana' && !isYouth(st) && !p.sentOff && (bestOf(m).id === p.id || p.rating >= MATCHDAY.shirt.rating || p.goals >= 2);
}
export function afterView(st: CareerState, m: MatchState, quick: boolean) {
  const p = bestOf(m);
  const visuals = matchVisuals(st, m);
  const club = clubOf(st, m.teams[p.side].clubId);
  const own = me(m);
  const kit = (x: MatchPlayer) => (x.position === 'POR' ? visuals.keepers : visuals.kits)[x.side];
  const person = (x: MatchPlayer) => ({ look: x.look, jersey: x.jersey, keeper: x.position === 'POR', me: x.id === m.userId });
  const star = p.id === m.userId && m.flow && p.goals + p.assists === 0 ? roleFacts(p.position, { goals: 0, assists: 0, deeds: m.flow.deeds, conceded: m.teams[rival(p.side)].goals })[0]! : null;
  const deeds = star && star[0] !== 'Goles' && Number(star[1]) > 0 ? `${star[0]}: ${star[1]}` : [p.goals ? (p.goals === 1 ? '1 gol' : `${p.goals} goles`) : '', p.assists ? (p.assists === 1 ? '1 asistencia' : `${p.assists} asistencias`) : ''].filter(Boolean).join(' · ');
  return {
    star: { ...person(p), name: p.id === m.userId && !quick ? st.player.name : p.name, club: club.identity.name, rating: Math.min(10, p.rating).toFixed(1), deeds: deeds || (p.position === 'POR' ? 'Un muro bajo palos' : 'Mandó en el campo'), kit: kit(p) },
    shirt: shirtOffer(st, m, quick), mine: own ? { ...person(own), kit: kit(own) } : null,
    track: m.track && own ? { ...m.track, flip: own.side === 'visitante', rating: Math.min(10, own.rating).toFixed(1), facts: roleFacts(own.position, { goals: own.goals, assists: own.assists, deeds: m.flow?.deeds, conceded: m.teams[rival(own.side)].goals }), keeper: own.position === 'POR' } : null,
  };
}
export type AfterView = ReturnType<typeof afterView>;

/** Lo que deja el partido fuera del marcador: premio, camiseta regalada y palabra dada al descanso. */
export function extrasOf(m: MatchState, gave: boolean): { effects: DramaEffects; note: string }[] {
  const own = me(m);
  if (!own) return [];
  const kept = pledgeKept(m);
  return [
    ...(m.captain?.calmed ? [{ effects: CAPTAIN.calmed, note: '🎗️ Como capitán, libraste a un compañero de una tarjeta. En el vestuario te lo agradecen.' }] : []),
    ...(bestOf(m).id === own.id ? [{ effects: S.effects, note: '🏅 Te eligieron mejor del partido.' }] : []),
    ...(gave ? [{ effects: MATCHDAY.shirt.effects, note: '👕 Le regalaste tu camiseta a un niño de la grada. La foto dio la vuelta a la ciudad.' }] : []),
    ...(kept === null ? [] : [kept ? { effects: MATCHDAY.pledge.done, note: `🗣️ ${halftimeRole(own.position)?.kept ?? 'Dijiste en el descanso que ibas a aparecer… y apareciste.'}` } : { effects: MATCHDAY.pledge.failed, note: `🗣️ ${halftimeRole(own.position)?.broken ?? 'En el descanso prometiste aparecer y no pasó.'} El vestuario tomó nota.` }]),
    ...(m.said?.id === 'contestar' ? [{ effects: { coach: -3, dressingRoom: 1 }, note: '🗣️ Le contestaste al DT delante de todos.' }] : []),
  ];
}
