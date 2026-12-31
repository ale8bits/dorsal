import { isDerby } from '../engine/career/story.ts';
import { CATALOG } from '../data/catalog.ts';
import { teamSheet } from '../engine/career/squads.ts';
import { clubOf, createCareer } from '../engine/career/world.ts';
import { createMatch } from '../engine/match/setup.ts';
import type { CareerState, Club, MatchState } from '../types/index.ts';
import { leagueName } from './labels.ts';
import { clubView } from './views.ts';

export interface QuickSetup { home: string; away: string; players: 1 | 2; street: boolean }

/** Mundo de prestado: solo pone clubes y plantillas; no se guarda ni se mezcla con tu carrera. */
export const quickWorld = (seed: number): CareerState => createCareer(CATALOG, {
  name: 'Invitado', nationId: 'es', archetype: 'DC', position: 'DC', jersey: 99, seed, clubId: 'barrio-norte', aliases: false, look: { skin: 1, hair: 1, hairColor: 1, boots: 0 },
});
export function quickOptions(st: CareerState) {
  // Los clubes sueltos de otros países van juntos.
  const group = (c: Club) => (c.competitionId === 'sudamerica' ? 'mundo' : c.competitionId);
  const ids = [...new Set(st.clubs.map(group))];
  return ids.map((id) => ({
    name: id === 'seleccion' ? 'Selecciones' : leagueName(id),
    clubs: st.clubs.filter((c) => group(c) === id).sort((a, b) => b.ovr - a.ovr).map(clubView),
  }));
}
export function quickMatch(st: CareerState, q: QuickSetup, seed: number, halfSeconds: number, offside: boolean): MatchState {
  const team = (id: string) => teamSheet(st, clubOf(st, id), null, q.street);
  const m = createMatch({ official: true, id: 'rapido', competitionId: 'amistoso', seed, home: team(q.home), away: team(q.away), street: q.street, halfSeconds: q.street ? halfSeconds * 0.5 : halfSeconds, offside: offside && !q.street, spicy: isDerby(q.home, q.away) });
  m.humans = q.players === 2 ? ['local', 'visitante'] : ['local'];
  return m;
}
