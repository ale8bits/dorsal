import type { PlayStyle } from '../types/index.ts';
export const STYLES: Record<PlayStyle, { name: string; tip: string }> = {
  presion: { name: 'Presión alta', tip: 'Muerden arriba. Suelta rápido y busca su espalda con pases filtrados.' },
  cierre: { name: 'Se encierran', tip: 'Todos atrás. Paciencia, centros y tiros de lejos.' },
  contra: { name: 'Contragolpe', tip: 'Te esperan y salen volando. No te vayas todo el equipo arriba.' },
  posesion: { name: 'Posesión', tip: 'No la sueltan. Corta líneas de pase antes de entrar.' },
  directo: { name: 'Juego directo', tip: 'Balones largos y cuerpo a cuerpo. Gana el rechace.' },
  bandas: { name: 'Juego por bandas', tip: 'Abren el campo y centran. Dobla la marca en los costados.' },
  equilibrio: { name: 'Equilibrado', tip: 'Sin rarezas. Gana quien acierte más.' },
};
