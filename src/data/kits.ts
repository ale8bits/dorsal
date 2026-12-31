import type { KitColors } from '../types/index.ts';

type Second = [primary: string, secondary: string, pattern: KitColors['pattern']];
/** Segunda camiseta, inspirada en las que han llevado. Quien no está aquí le da la vuelta a sus colores. */
export const SECOND_KITS: Record<string, Second> = {
  rmadrid: ['#1d2547', '#caa53d', 'liso'], barca: ['#f2c94c', '#1d2a5b', 'franja'], atletico: ['#16244f', '#d02737', 'liso'], athletic: ['#1b1b1b', '#e2211c', 'liso'], betis: ['#1b1b1b', '#0f9a4e', 'franja'],
  sociedad: ['#1b1b1b', '#f2c94c', 'liso'], villarreal: ['#1b2f6b', '#f8e34a', 'liso'], sevilla: ['#b3122a', '#f7f7f7', 'liso'], valencia: ['#f07d1a', '#1b1b1b', 'liso'], celta: ['#1b1b1b', '#8ac3ee', 'franja'],
  mancity: ['#1b1b1b', '#e9d44c', 'liso'], liverpool: ['#f4f1e4', '#c8102e', 'liso'], arsenal: ['#f2c94c', '#16244f', 'liso'], chelsea: ['#f7f4ea', '#e2553a', 'franja'], manutd: ['#f7f7f7', '#1b1b1b', 'rayas'],
  tottenham: ['#1b2754', '#f7f7f7', 'liso'], newcastle: ['#1f7a4c', '#f7f7f7', 'liso'], astonvilla: ['#f7f7f7', '#7a1b3d', 'liso'], brighton: ['#f2d53c', '#1b1b1b', 'liso'], westham: ['#f7f7f7', '#7c2c3b', 'franja'],
  inter: ['#f7f7f7', '#1257b0', 'franja'], milan: ['#f7f7f7', '#c8142b', 'franja'], juventus: ['#1c3f94', '#f2c94c', 'liso'], napoli: ['#f7f7f7', '#1f9ad6', 'liso'], roma: ['#f7f7f7', '#8e1f2f', 'franja'],
  lazio: ['#16244f', '#8fd0f2', 'liso'], atalanta: ['#f7f7f7', '#1e5fae', 'franja'], fiorentina: ['#f7f7f7', '#5b2c8c', 'liso'], bologna: ['#f7f7f7', '#a31d2e', 'franja'], torino: ['#f7f7f7', '#8a1e1e', 'franja'],
  bvb: ['#1b1b1b', '#fde100', 'rayas'], bayern: ['#f7f7f7', '#dc052d', 'franja'], leverkusen: ['#f7f7f7', '#e32221', 'liso'], leipzig: ['#1b2754', '#dd0741', 'liso'], frankfurt: ['#f7f7f7', '#1b1b1b', 'liso'],
  stuttgart: ['#c8102e', '#f7f7f7', 'liso'], freiburg: ['#f7f7f7', '#c8102e', 'liso'], gladbach: ['#1d6b3d', '#f7f7f7', 'liso'], bremen: ['#f7f7f7', '#1d9053', 'franja'], wolfsburg: ['#1b1b1b', '#65b32e', 'liso'],
  ajax: ['#16244f', '#38b6e8', 'liso'], psv: ['#1b1b1b', '#e01f2d', 'liso'], feyenoord: ['#1f5c43', '#f7f7f7', 'liso'],
  'ligapro-universitario': ['#8c1d2c', '#f4f1e4', 'liso'],
};
