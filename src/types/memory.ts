import type { ClubId, PlayerId } from './common.ts';
import type { Look } from './match.ts';

/** Algo que volverá: el hecho ya pasó, la consecuencia espera su fecha. */
export interface Echo { eventId: string; who: string; due: number; year: number; clubId: ClubId }
export type PromiseKind = 'goles' | 'participar' | 'victorias' | 'ceros';
export interface Pledge { to: 'prensa' | 'dt'; who: string; kind: PromiseKind; need: number; done: number; left: number; clubId: ClubId; /** Ya se habló de tu lesión: la promesa espera sin contar partidos. */ hurt?: true }
export interface Friend { id: PlayerId; name: string; look: Look; clubId: ClubId; bond: number; /** Curso en que ya os enfrentasteis. */ faced: number }
/** Alguien de tu equipo: partidos juntos y goles a medias. */
export interface Partner { id: PlayerId; name: string; games: number; links: number }
export interface Mentor { name: string; clubId: ClubId }
export interface Exit { clubId: ClubId; fans: number; year: number; /** Último curso en que se habló de tu vuelta. */ back: number }
export interface Memory {
  /** Fechas jugadas en toda la carrera: el reloj de los ecos. */
  turn: number;
  queue: Echo[]; pledge: Pledge | null; friend: Friend | null; mentor: Mentor | null; exits: Exit[];
  partners?: Partner[];
  kept: number; broken: number;
  diary: { year: number; text: string }[];
}
