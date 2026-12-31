import { ACADEMY } from '../../config/academy.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { Archetype, CareerState, Club, Mentality, PlayStyle, Position, SheetPlayer, SquadStatus, TeamSheet } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { FORMATIONS, lineOf, STREET_FORMATION } from '../match/formations.ts';
import { bootBoost } from './life.ts';
import { attributesForOverall } from './rating.ts';
import { clubOf, userOvr } from './world.ts';

const { status: LIMITS } = BALANCE_CONFIG.season;

export function archetypeOf(position: Position): Archetype {
  switch (position) {
    case 'POR': case 'MCD': case 'DC': case 'DFC': return position;
    case 'LI': case 'LD': return 'DFC';
    case 'MC': case 'MCO': return 'MC';
    case 'EI': case 'ED': return 'EXT';
  }
}

function misfit(player: Position, slot: Position): number {
  if (player === slot) return 0;
  if (player === 'POR' || slot === 'POR') return 60;
  if (archetypeOf(player) === archetypeOf(slot)) return 2;
  return lineOf(player) === lineOf(slot) ? 4 : 11;
}

/** Hash estable: el mismo compañero tiene siempre la misma cara. */
export function lookOf(id: string): SheetPlayer['look'] {
  let h = 17;
  for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return { skin: h % 6, hair: (h >>> 4) % 7, hairColor: (h >>> 8) % 6 };
}

/** Qué papel te da el DT hoy: nivel frente al equipo, confianza y forma. */
export function computeStatus(st: CareerState): SquadStatus {
  const { player, contract } = st;
  const club = clubOf(st, player.clubId);
  const score = userOvr(st) - club.ovr + (player.relationships.coach - 50) / 8 + player.form * 2
    + (contract.promisedStatus === 'titular' || contract.promisedStatus === 'estrella' ? 1.5 : 0);
  if (score >= LIMITS.titular) {
    const c = BALANCE_CONFIG.relationships.captaincy;
    const seasons = new Set(st.history.filter((h) => h.clubId === club.id).map((h) => h.year)).size;
    const age = st.date.year - player.birth.year;
    if (age >= c.minAge && player.relationships.dressingRoom >= c.minDressingRoom && seasons >= c.minSeasonsAtClub) return 'capitan';
  }
  if (score >= LIMITS.estrella) return 'estrella';
  if (score >= LIMITS.titular) return 'titular';
  if (score >= LIMITS.rotacion || (contract.bet && st.date.year - player.birth.year <= ACADEMY.betUntil)) return 'rotacion';
  return score >= LIMITS.suplente ? 'suplente' : 'juvenil';
}

export type UserRole = 'titular' | 'banquillo' | 'fuera';

export function userSheetPlayer(st: CareerState): SheetPlayer {
  const p = st.player;
  const penalty = p.injury?.pacePenalty ?? 0;
  const { skin, hair, hairColor } = p.appearance;
  const skill = { ...p.attributes, pace: Math.max(1, p.attributes.pace - penalty) };
  for (const [key, by] of Object.entries(bootBoost(st)) as [keyof typeof skill, number][]) skill[key] = Math.min(99, skill[key] + by);
  return {
    id: p.id, name: p.name, jersey: p.jersey, position: p.position, energy: Math.round(p.energy), look: { skin, hair, hairColor },
    skill, ...(p.celebration ? { celebration: p.celebration } : {}),
  };
}

const STYLE_ORDER: readonly PlayStyle[] = ['presion', 'contra', 'posesion', 'directo', 'cierre', 'equilibrio'];
/** Identidad del club: la que le conocemos, o una estable según su id. Los pequeños tienden a encerrarse. */
export function styleOf(club: Club): PlayStyle {
  if (club.style) return club.style;
  const known = BALANCE_CONFIG.knownStyles[club.id];
  if (known) return known;
  const h = [...club.id].reduce((n, c) => (Math.imul(n, 33) + c.charCodeAt(0)) >>> 0, 5);
  return club.tier === 5 ? (h % 2 ? 'directo' : 'equilibrio') : STYLE_ORDER[h % STYLE_ORDER.length]!;
}

/** Once y banquillo. El dorsal repetido con el tuyo cede. */
export function teamSheet(st: CareerState, club: Club, role: UserRole | null, street: boolean, mentality: Mentality = club.mentality): TeamSheet {
  const slots = street ? STREET_FORMATION : FORMATIONS[club.formation];
  const user = role && role !== 'fuera' ? userSheetPlayer(st) : null;
  const free = club.squad.map((p): SheetPlayer & { ovr: number } => ({
    id: p.id, name: p.name, position: p.position, ovr: p.ovr, energy: 96, look: p.look ?? lookOf(p.id),
    jersey: user && p.jersey === user.jersey ? 40 + p.jersey : p.jersey, skill: attributesForOverall(archetypeOf(p.position), p.ovr),
  }));
  const chosen: (SheetPlayer | null)[] = slots.map(() => null);
  if (user && role === 'titular') {
    let at = 0;
    slots.forEach((s, i) => { if (misfit(user.position, s.position) < misfit(user.position, slots[at]!.position)) at = i; });
    chosen[at] = user;
  }
  // Los que fija el mánager van por delante, siempre que haya un puesto para ellos.
  const fixed = st.manager?.clubId === club.id ? st.manager.picks : [];
  const worth = (p: SheetPlayer & { ovr: number }, slot: Position) => { const off = misfit(p.position, slot); return p.ovr - off + (off <= 4 && fixed.includes(p.id) ? 60 : 0); };
  slots.forEach((slot, i) => {
    if (chosen[i]) return;
    const best = free.reduce((a, b) => (worth(b, slot.position) > worth(a, slot.position) ? b : a));
    free.splice(free.indexOf(best), 1);
    chosen[i] = best;
  });
  const bench: SheetPlayer[] = free.sort((a, b) => b.ovr - a.ovr).slice(0, 7);
  if (user && role === 'banquillo') bench.unshift(user);
  return { style: styleOf(club), clubId: club.id, formation: club.formation, mentality, starters: chosen as SheetPlayer[], bench };
}

/** Nivel de un equipo; tu presencia lo mueve. */
export function strength(st: CareerState, club: Club, role: UserRole | null): number {
  if (!role || role === 'fuera') return club.ovr;
  const share = role === 'titular' ? 0.14 : 0.05;
  const mood = (st.player.relationships.dressingRoom - 50) / 50 * BALANCE_CONFIG.relationships.chemistryMaxOvrBonus * 0.5;
  return club.ovr + clamp(userOvr(st) - club.ovr, -12, 20) * share + mood;
}
