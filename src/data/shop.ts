import type { ItemKind } from '../types/index.ts';
export const KINDS: Record<ItemKind, { name: string; text: string }> = {
  casa: { name: 'Casa', text: 'Más moral y mejor trato con los tuyos cada fecha.' }, coche: { name: 'Coche', text: 'Da fama al comprarlo.' }, botas: { name: 'Botas', text: 'Mejoran un atributo en el campo.' },
  ropa: { name: 'Estilo', text: 'Carisma al estrenarlo y mejores patrocinios.' }, personal: { name: 'Tu equipo', text: 'Cobran cada fecha, juegues o no.' },
};
export const SHOP: Record<string, { name: string; text: string; color?: string }> = {
  'casa-1': { name: 'Piso compartido', text: 'Dos compañeros y una nevera con nombres' }, 'casa-2': { name: 'Piso en el centro', text: 'Tuyo, con balcón' }, 'casa-3': { name: 'Chalé', text: 'Jardín y portería' }, 'casa-4': { name: 'Villa', text: 'Piscina y cine' }, 'casa-5': { name: 'Mansión', text: 'Campo propio, con focos' },
  'coche-1': { name: 'Utilitario usado', text: 'Arranca casi siempre', color: '#8fa3a8' }, 'coche-2': { name: 'Compacto nuevo', text: 'Huele a estreno', color: '#3f86d0' }, 'coche-3': { name: 'Todoterreno', text: 'Cabe el vestuario entero', color: '#23272f' }, 'coche-4': { name: 'Deportivo', text: 'Se oye desde la otra calle', color: '#e0342b' }, 'coche-5': { name: 'Edición única', text: 'Solo hay tres', color: '#ffd166' },
  'botas-rayo': { name: 'Rayo', text: 'Ritmo +2', color: '#38d6e8' }, 'botas-bisturi': { name: 'Bisturí', text: 'Pase +2', color: '#f4f4ee' }, 'botas-martillo': { name: 'Martillo', text: 'Remate +2', color: '#ff6b4a' }, 'botas-rayo-pro': { name: 'Rayo Pro', text: 'Ritmo +4', color: '#7af0ff' }, 'botas-bisturi-pro': { name: 'Bisturí Pro', text: 'Pase +4', color: '#e6c8ff' }, 'botas-martillo-pro': { name: 'Martillo Pro', text: 'Remate +4', color: '#ff2f5e' },
  'botas-asfalto': { name: 'Asfalto', text: 'Regate +2', color: '#8d97a5' }, 'botas-corona': { name: 'Corona', text: 'Regate +4', color: '#ffd166' },
  'ropa-1': { name: 'Urbano', text: 'Sudadera y gorra', color: '#6b3fa0' }, 'ropa-2': { name: 'Elegante', text: 'Traje a medida', color: '#26324a' }, 'ropa-3': { name: 'Alta costura', text: 'Portada de revista', color: '#c8a244' },
  chef: { name: 'Chef', text: '+4 de energía por fecha' }, preparador: { name: 'Preparador', text: 'Entrenas un 15 % mejor y te cuidas más' }, fisio: { name: 'Fisio personal', text: 'Un 25 % menos de lesiones' }, psicologo: { name: 'Psicólogo', text: 'Moral más alta' }, representante: { name: 'Representante', text: 'Ofertas con un 12 % más de sueldo' },
};
