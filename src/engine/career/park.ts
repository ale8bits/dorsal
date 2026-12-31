import { PARK as P } from '../../config/park.ts';
import type { CareerState, ParkChallenge, ParkState, SheetPlayer } from '../../types/index.ts';
import { attributesForOverall } from './rating.ts';
import { clamp } from '../core/math.ts';
import { applyEffects } from './drama.ts';
import { note } from './memory.ts';
import { givePoints } from './skills.ts';
import { lookOf, userSheetPlayer } from './squads.ts';
import { userOvr } from './world.ts';

const NONE: ParkState = { beaten: [], wins: 0, losses: 0, played: '' };
export const parkOf = (st: CareerState): ParkState => st.park ?? NONE;
const today = (st: CareerState): string => `${st.season.year}-${st.season.cursor}`;

/** Por qué hoy no se puede jugar en el parque; null si se puede. */
export function parkBlocked(st: CareerState): string | null {
  if (st.phase !== 'semana') return 'Vuelve entre partido y partido.';
  if (st.player.injury) return 'Lesionado no se juega: el fisio te mata.';
  if (parkOf(st).played === today(st)) return 'Hoy ya jugaste. Vuelve después del próximo partido.';
  if (st.player.energy < P.least) return 'Estás fundido: descansa antes.';
  return null;
}
export const unlocked = (st: CareerState, ladder: readonly ParkChallenge[], id: string): boolean => { const i = ladder.findIndex((c) => c.id === id); return i === 0 || (i > 0 && parkOf(st).beaten.includes(ladder[i - 1]!.id)); };

const SPOTS = ['POR', 'DFC', 'EI', 'ED', 'DC'] as const;
const KIND = { POR: 'POR', DFC: 'DFC', EI: 'EXT', ED: 'EXT', DC: 'DC' } as const;
/** Los dos equipos: tú con gente del barrio y quien te reta con la suya, a la altura de tu nivel. */
export function parkTeams(st: CareerState, c: ParkChallenge): [SheetPlayer[], SheetPlayer[]] {
  const mine = userOvr(st);
  const level = clamp(mine + c.gap, 45, 97);
  const person = (side: string, i: number, ovr: number, name: string, boss = false): SheetPlayer => ({ id: `${side}-${i}`, name, jersey: i + 1, position: SPOTS[i]!, energy: 95, look: boss ? c.look : lookOf(`${c.id}${side}${i}`), skill: attributesForOverall(KIND[SPOTS[i]!], clamp(Math.round(ovr), 45, 97)) });
  const you = userSheetPlayer(st);
  return [
    [...SPOTS.slice(0, 4).map((_, i) => person('barrio', i, mine - 3, 'Vecino')), { ...you, position: 'DC' }],
    SPOTS.map((_, i) => person(c.id, i, level - (i === 4 ? 0 : 3), i === 4 ? c.name : 'Su gente', i === 4)),
  ];
}

/** Cobra el reto: la primera vez, el premio; después, algo para el bolsillo. */
export function settlePark(st: CareerState, c: ParkChallenge, won: boolean): string[] {
  if (parkBlocked(st)) return [];
  const s = (st.park ??= { beaten: [], wins: 0, losses: 0, played: '' });
  const p = st.player;
  s.played = today(st);
  p.energy = clamp(p.energy - P.energy, 0, 100);
  if (!won) { s.losses++; applyEffects(st, P.lost); return ['Sin premio. El parque no se mueve de sitio.']; }
  s.wins++;
  const pay = (euros: number): string => { p.bank += euros; st.careerEarnings += euros; return `+${euros.toLocaleString('es')} €`; };
  if (s.beaten.includes(c.id)) {
    applyEffects(st, { morale: P.rematch.morale, fans: P.rematch.fans });
    return [`${pay(Math.round(P.rematch.cash + st.contract.weeklyWage * P.rematch.wages))} de la apuesta`, 'El barrio te vuelve a ver ganar'];
  }
  s.beaten.push(c.id);
  const { cash = 0, wages = 0, points, item, effects, text } = c.prize;
  const out = [text];
  const money = Math.round(cash + st.contract.weeklyWage * wages);
  if (money) out.push(pay(money));
  if (points) givePoints(st, points);
  if (effects) applyEffects(st, effects);
  if (item) { const life = (st.life ??= { owned: [], using: {}, staff: [], broke: 0 }); if (!life.owned.includes(item)) life.owned.push(item); out.push('Las tienes en la pestaña Vida: póntelas cuando quieras'); }
  note(st, `Ganas a ${c.name} en el parque.`);
  return out;
}
