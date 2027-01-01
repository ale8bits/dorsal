import type { Catalog, Position, RosterSeed } from '../types/index.ts';
import { EXTRAS } from './extras.ts';
import { HOME_CUPS, HOMES, MAJORS } from './homes.ts';
import { YOUTH } from './youth.ts';
import { LEAGUES, NATIONS, WORLD_CLUBS } from './clubs.ts';
import { LOOKS } from './looks.ts';
import { ROSTERS } from './rosters.ts';
import { COACHES, SITUATIONS } from './situation.ts';

const words = (text: string): string[] => text.trim().split(/\s+/);

const roster = ([coach, text]: readonly [string, string]): RosterSeed => ({
  coach,
  players: text.split(';').filter(Boolean).map((row) => {
    const [name, position, ovr, year, week, jersey] = row.split('/') as [string, Position, string, string, string, string];
    const look = LOOKS[name];
    return { name, position, ...(look ? { look } : {}), ovr: Number(ovr), birth: { year: Number(year), week: Number(week) }, jersey: Number(jersey) };
  }),
});

export const CATALOG: Catalog = {
  leagues: LEAGUES,
  nations: NATIONS,
  youth: YOUTH,
  homes: HOMES,
  majors: MAJORS,
  world: WORLD_CLUBS,
  rosters: Object.fromEntries(Object.entries(ROSTERS).map(([id, r]) => { const seed = roster([r[0], [r[1], EXTRAS[id]].filter(Boolean).join(';')]); return [id, { ...seed, coach: COACHES[id] ?? seed.coach }]; })),
  situations: SITUATIONS,
  extras: Object.fromEntries(Object.entries(EXTRAS).map(([id, text]) => [id, roster(['', text]).players])),
  firstNames: words('Adrián Bruno Carlos Dani Emil Fabio Gael Hugo Iker Jonas Kai Leo Marco Nico Óscar Pablo Quim Rafa Samu Teo Unai Víctor Yago Álex Bastian Cédric Diego Enzo Finn Giulio Henrik Ivo Joel Koen Lars Milan Noah Owen Pietro Ruben Sven Thijs Luca Matteo Jamal Kofi Tariq Amadou Yusuf Ibra Luka Mateo Tomás Joaquín Damián Rayan Elias Theo Max Felix'),
  lastNames: words('Aranda Benítez Cuesta Duarte Espino Ferrer Galván Herrero Ibarra Jurado Lozano Medrano Navas Ochoa Paredes Quiroga Robles Salinas Tejada Urrutia Valdés Zamora Bakker Dekker Visser Hendriks Mulder Smit Bosman Vermeer Keller Brandt Vogel Richter Lange Weber Kraus Rossi Moretti Conti Greco Ferri Marini Villa Bennett Clarke Foster Hughes Palmer Walsh Reid Diallo Traoré Mensah Okafor Camara Sané Bello Novak Petrov Kovac Horvat Silva Moura Teixeira Nunes Rocha Vidal Rojas Acosta Peralta Ríos Cabral Lemos Haddad Nasri Eriksen Lund Berg Olsen'),
};

export const COMPETITION_NAMES: Record<string, string> = {
  naciones: 'Liga de Naciones', seleccion: 'Selecciones',
  ...Object.fromEntries([...LEAGUES, ...Object.values(HOMES)].map((l) => [l.id, l.name])),
  europa: 'UEFA Champions League', libertadores: 'CONMEBOL Libertadores', sudamerica: 'Clubes de Sudamérica', uel: 'UEFA Europa League', uecl: 'UEFA Conference League', clubes: 'Copa Mundial de Clubes de la FIFA', despedida: 'Partido de despedida', mundo: 'Clubes del mundo', mundial: 'Copa Mundial de la FIFA',
};
/** Copa nacional según el país del club. */
export const CUP_NAMES: Record<string, string> = { ...HOME_CUPS, ES: 'Copa del Rey', EN: 'FA Cup', DE: 'DFB-Pokal', IT: 'Coppa Italia', NL: 'KNVB Beker' };
