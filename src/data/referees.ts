import type { RefereeStyle } from '../types/index.ts';

const NAMES = ['Nicolás', 'Ernesto', 'Valeria', 'Ramiro', 'Bruno', 'Tomás', 'Elena', 'Gonzalo', 'Iván', 'Marina', 'Darío', 'Óscar', 'Lucía', 'Fabián', 'Héctor', 'Paula', 'Andrés'];
const SURNAMES = ['Ferrán', 'Quiroga', 'Montalvo', 'Arce', 'Sorolla', 'Vidaurre', 'Cárdenas', 'Lacunza', 'Peralta', 'Bescós', 'Tejedor', 'Olmedo', 'Rivadeneira'];
/** Gente inventada: el carácter que se les da aquí no es el de nadie. */
export const refereeName = (n: number): string => `${NAMES[n % NAMES.length]} ${SURNAMES[Math.floor(n / NAMES.length) % SURNAMES.length]}`;
export const REFEREE_STYLES: Record<RefereeStyle, { name: string; text: string }> = {
  normal: { name: 'Pita lo que ve', text: 'ni blando ni duro' },
  dialogante: { name: 'Deja jugar', text: 'pocas faltas, muchas ventajas y pocas tarjetas' },
  estricto: { name: 'Lo corta todo', text: 'cualquier roce es falta' },
  tarjetero: { name: 'Gatillo fácil', text: 'saca la tarjeta a la primera: cuidado con las barridas' },
  casero: { name: 'Barre para casa', text: 'se deja llevar por la grada local' },
};
