import { PARK } from '../config/park.ts';
import { PARK_LADDER } from '../data/park.ts';
import { parkBlocked, parkOf, parkTeams, settlePark, unlocked } from '../engine/career/park.ts';
import { clubOf } from '../engine/career/world.ts';
import { createPark } from '../engine/match/park.ts';
import type { CareerState, MatchVisuals, Park, ParkChallenge } from '../types/index.ts';
import { clubView, kitOf } from './views.ts';

export { stepPark } from '../engine/match/park.ts';
const versus = (c: ParkChallenge): string => `${c.sides[0]} contra ${c.sides[1]}`;
export const ruleOf = (c: ParkChallenge): string => c.seconds ? `Marca ${c.goals} en ${c.seconds} segundos` : c.clean ? `Marca ${c.goals} sin que te metan ninguno` : `Gana quien llegue a ${c.goals}`;
export const challengeOf = (id: string): ParkChallenge | undefined => PARK_LADDER.find((c) => c.id === id);

export function parkView(st: CareerState) {
  const s = parkOf(st);
  const blocked = parkBlocked(st);
  return {
    blocked, energy: PARK.energy, wins: s.wins, losses: s.losses, king: s.beaten.length === PARK_LADDER.length, beaten: s.beaten.length, total: PARK_LADDER.length,
    list: PARK_LADDER.map((c) => {
      const open = unlocked(st, PARK_LADDER, c.id);
      const done = s.beaten.includes(c.id);
      return { id: c.id, open, done, name: open ? c.name : '¿?', text: open ? c.text : 'Gana al anterior para que venga.', look: c.look, kit: c.kit, versus: versus(c), rule: ruleOf(c), prize: done ? 'Revancha: dinero y moral' : c.prize.text, now: open && !done };
    }),
  };
}
export type ParkView = ReturnType<typeof parkView>;

export const openPark = (st: CareerState, c: ParkChallenge, seed: number): Park => {
  const [mine, others] = parkTeams(st, c);
  return createPark(mine, others, c.sides, { goals: c.goals, ...(c.seconds ? { seconds: c.seconds } : {}), ...(c.clean ? { clean: true as const } : {}) }, seed);
};
export function parkVisuals(st: CareerState, c: ParkChallenge): MatchVisuals {
  const own = kitOf(clubView(clubOf(st, st.player.clubId)));
  // Si se parecen, tú llevas el peto lima.
  const near = (a: string, b: string) => [1, 3, 5].reduce((n, i) => n + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0) < 190;
  const mine = near(own.primary, c.kit.primary) ? { primary: '#c8f04b', secondary: '#15181c', pattern: 'liso' as const, text: '#15181c' } : own;
  const keeper = (primary: string) => ({ primary, secondary: '#15181c', pattern: 'liso' as const, text: '#15181c' });
  return { kits: { local: mine, visitante: c.kit }, keepers: { local: keeper('#38b6e8'), visitante: keeper('#ff9d3c') }, stadium: 'barrio', ground: c.ground, light: c.light, weather: 'seco', boards: ['EL PARQUE', 'QUIOSCO TOÑO', 'DORSAL', 'LENTEJAS FINA'] };
}
export function parkHud(p: Park, c: ParkChallenge) {
  const left = Math.max(0, (p.rule.seconds ?? PARK.seconds) - p.time);
  const { local, visitante } = p.match.teams;
  return { score: `${local.goals} – ${visitante.goals}`, name: c.name, rule: ruleOf(c), clock: `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, hurry: p.rule.seconds !== undefined && left < 20 };
}
/** Cierra el reto y lo cobra. */
export function finishPark(st: CareerState, p: Park, c: ParkChallenge) {
  const won = p.state === 'ganado';
  const lines = settlePark(st, c, won);
  return { won, title: won ? '¡El parque es tuyo!' : 'Hoy no', text: won ? c.win : c.lose, score: parkHud(p, c).score, lines, look: c.look, kit: c.kit, name: c.name };
}
export type ParkEnd = ReturnType<typeof finishPark>;
