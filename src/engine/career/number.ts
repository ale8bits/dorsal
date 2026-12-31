import { JOURNEY } from '../../config/journey.ts';
import type { CareerState, Club, SquadPlayer } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { journeyOf } from './aims.ts';
import { clubOf, pushLog, userOvr } from './world.ts';

const N = JOURNEY.number;
const RANK = ['juvenil', 'suplente', 'rotacion', 'titular', 'estrella', 'capitan'];
export const ownerOf = (club: Club, n: number): SquadPlayer | undefined => club.squad.find((q) => q.jersey === n);
/** Un número alto de los que nadie quiere. */
export function spareNumber(club: Club, salt: number): number {
  const free = Array.from({ length: N.last - N.first + 1 }, (_, i) => N.first + i).filter((n) => !ownerOf(club, n));
  return free[Math.abs(salt) % free.length] ?? 50;
}
/** Al llegar a un club: el tuyo si está libre o si eres figura; si no, te dan uno. */
export function welcomeNumber(st: CareerState, club: Club): number {
  const p = st.player;
  const owner = ownerOf(club, p.jersey);
  if (!owner) return p.jersey;
  if (p.squadStatus === 'estrella' || p.squadStatus === 'capitan') { swap(club, owner, p.jersey); return p.jersey; }
  return spareNumber(club, st.date.year * 7 + club.id.length);
}
function swap(club: Club, owner: SquadPlayer, n: number): void { owner.jersey = spareNumber(club, n * 3 + owner.ovr); }

/** Pides un número: libre, te lo dan; ocupado, hay que ser mejor que quien lo lleva y tener al DT de tu parte. Una vez por curso. */
export function askNumber(st: CareerState, n: number): { ok: true } | { ok: false; reason: string } {
  const p = st.player;
  const club = clubOf(st, p.clubId);
  const j = journeyOf(st);
  if (!Number.isInteger(n) || n < 1 || n > 99) return { ok: false, reason: 'El dorsal va del 1 al 99.' };
  if (n === p.jersey) return { ok: false, reason: 'Ese ya es el tuyo.' };
  if (p.career.appearances < N.minGames) return { ok: false, reason: `Acabas de llegar: juega ${N.minGames} partidos y pídelo.` };
  if (j.askedNumber === st.season.year) return { ok: false, reason: 'Ya pediste dorsal este curso.' };
  if (n === 1 && p.position !== 'POR') return { ok: false, reason: 'El 1 es del portero.' };
  const owner = ownerOf(club, n);
  if (owner) {
    if (RANK.indexOf(p.squadStatus) < 3) return { ok: false, reason: `Lo lleva ${owner.name}. Primero hazte titular.` };
    if (p.relationships.coach < N.coach) return { ok: false, reason: `Lo lleva ${owner.name}, y el DT todavía no te respalda.` };
    j.askedNumber = st.season.year;
    if (userOvr(st) < owner.ovr + N.gap) {
      p.relationships.dressingRoom = clamp(p.relationships.dressingRoom + N.mateMood, 0, 100);
      return { ok: false, reason: `${owner.name} no lo suelta: todavía rinde más que tú. Vuelve el curso que viene.` };
    }
    swap(club, owner, n);
    p.relationships.dressingRoom = clamp(p.relationships.dressingRoom + N.mateMood, 0, 100);
  }
  j.askedNumber = st.season.year;
  p.jersey = n;
  const star = p.position === 'POR' ? 1 : 10;
  if (n === star) {
    p.relationships.fans = clamp(p.relationships.fans + N.tenFans, 0, 100);
    p.reputation = clamp(p.reputation + N.tenFame, 0, 100);
    p.morale = clamp(p.morale + N.tenMorale, 0, 100);
  }
  pushLog(st, n === star ? `${star === 1 ? '🧤' : '🔟'} El ${star} es tuyo${owner ? `: ${owner.name} te lo cede` : ''}.` : `👕 Desde hoy llevas el ${n}${owner ? `, que era de ${owner.name}` : ''}.`);
  return { ok: true };
}
