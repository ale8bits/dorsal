import { RESERVE, RESERVES } from '../config/academy.ts';
import { YOUTH } from '../data/youth.ts';
import { COMPETITION_NAMES, CUP_NAMES } from '../data/catalog.ts';
import { isEuropean, summerCup } from '../engine/career/national.ts';
import { CONTINENTAL } from '../engine/career/schedule.ts';
import { clubOf, ownNation } from '../engine/career/world.ts';
import type { Archetype, CareerStage, CareerState, Mentality, Position, SquadStatus } from '../types/index.ts';

export const STAGE: Record<CareerStage, string> = {
  barrio: 'Barrio y juvenil', escaparate: 'Escaparate', consolidacion: 'Consolidación', elite: 'Élite', ocaso: 'Último baile', epilogo: 'Retirado',
};
export const STATUS: Record<SquadStatus, string> = {
  juvenil: 'Fuera de los planes', suplente: 'Suplente', rotacion: 'Rotación', titular: 'Titular', estrella: 'Estrella', capitan: 'Capitán',
};
export const POSITION: Record<Position, string> = {
  POR: 'Portero', DFC: 'Defensa central', LI: 'Lateral izquierdo', LD: 'Lateral derecho', MCD: 'Mediocentro defensivo', MC: 'Mediocentro',
  MCO: 'Mediapunta', EI: 'Extremo izquierdo', ED: 'Extremo derecho', DC: 'Delantero centro',
};
export const ARCHETYPE: Record<Archetype, { name: string; text: string }> = {
  DC: { name: 'Goleador', text: 'Vive del área. Remate, colocación y ritmo.' },
  EXT: { name: 'Extremo', text: 'Regate y velocidad por fuera. Sufre al perder ritmo.' },
  MC: { name: 'Cerebro', text: 'Pase y visión. Envejece mejor que nadie.' },
  MCD: { name: 'Ancla', text: 'Roba, ordena y sale jugando.' },
  DFC: { name: 'Muralla', text: 'Entradas, fuerza y colocación.' },
  POR: { name: 'Portero', text: 'Carrera especial: el equipo te sostiene y tú a él.' },
};
export const MENTALITY: Record<Mentality, string> = {
  ultraofensiva: 'Ultraofensiva', ofensiva: 'Ofensiva', equilibrada: 'Equilibrada', defensiva: 'Defensiva', bus: 'Autobús',
};
/** El fútbol de barrio del país en el que está la liga juvenil de esta partida. */
const youthOf = (st: CareerState) => YOUTH[(st.clubs.find((c) => c.competitionId === 'juvenil')?.identity.country ?? 'ES').toLowerCase()];
/** La liga donde juega el filial de un club de este país. */
export const reserveLeague = (country: string): string => (RESERVES[country] ?? RESERVE).league;
export const leagueName = (id: string): string => COMPETITION_NAMES[id] ?? id;
/** Nombre oficial. La copa depende del país del club; el torneo continental, de tu selección. */
export function competitionName(st: CareerState, id: string, clubId: string | null = null, year = st.season.year): string {
  const europe = isEuropean(ownNation(st));
  if (id === 'copa') {
    const club = clubOf(st, clubId ?? st.player.clubId);
    if (club.parentId) return (RESERVES[club.identity.country] ?? RESERVE).cup ?? 'Copa';
    return club.competitionId === 'juvenil' ? youthOf(st)?.cup ?? 'Copa Juvenil' : CUP_NAMES[club.identity.country] ?? 'Copa nacional';
  }
  if (id === 'juvenil') return youthOf(st)?.league ?? leagueName(id);
  if (id.startsWith('filial-')) return (RESERVES[id.slice(7).toUpperCase()] ?? RESERVE).league;
  if (id === 'continental') return europe ? 'Eurocopa (UEFA EURO)' : 'CONMEBOL Copa América';
  if (id === 'clasificacion') return `Clasificación para ${summerCup(year) === 'mundial' ? 'el Mundial' : europe ? 'la Eurocopa' : 'la Copa América'}`;
  return leagueName(id);
}

export function euros(value: number): string {
  if (value >= 1e9) return `${(value / 1e9).toFixed(2).replace('.', ',')} mil M€`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(value >= 1e8 ? 0 : 1).replace('.', ',')} M€`;
  if (value >= 1e4) return `${Math.round(value / 1e3)} mil €`;
  return `${Math.round(value).toLocaleString('es')} €`;
}

export function roundName(st: CareerState, competitionId: string, round: number): string {
  if (competitionId === 'mundial' || competitionId === 'continental') return ['Grupo · 1.ª fecha', 'Grupo · 2.ª fecha', 'Grupo · 3.ª fecha', ...(st.season.slots.some((s) => s.kind === 'N' && s.round === 6) ? ['Cuartos'] : []), 'Semifinal', 'Final'][round - 1] ?? '';
  if (competitionId === 'copa') return ['Cuartos', 'Semifinal', 'Final'][round - 1] ?? '';
  if (competitionId === 'clubes') return ['Grupo · 1.ª fecha', 'Grupo · 2.ª fecha', 'Grupo · 3.ª fecha', 'Cuartos', 'Semifinal', 'Final'][round - 1] ?? '';
  if (CONTINENTAL.includes(competitionId)) {
    // Se cuenta desde la final: las partidas de antes empezaban en octavos.
    const left = st.season.slots.filter((s) => s.kind === 'E').length - round;
    return left > 4 ? `${competitionId === 'libertadores' ? 'Grupo' : 'Fase de liga'} · ${round}.ª fecha` : ['Final', 'Semifinal', 'Cuartos', 'Octavos', 'Play-off'][left] ?? '';
  }
  return `Jornada ${round}`;
}
