import type { ScoutLine, ScoutProfile } from '../types/index.ts';
/** Textos del mercado, los ojeadores y la cantera. */
export const LINES: Record<ScoutLine, string> = { todas: 'Todos', POR: 'Porteros', DEF: 'Defensas', MED: 'Medios', ATA: 'Atacantes' };
export const PROFILES: Record<ScoutProfile, { name: string; text: string }> = {
  promesa: { name: 'Promesas', text: 'Hasta 21 años y con recorrido.' }, listo: { name: 'Para jugar ya', text: 'Con nivel de titular en tu equipo.' },
  ganga: { name: 'Gangas', text: 'Buenos para lo que cuestan.' }, juvenil: { name: 'Juveniles', text: 'Chicos que se vienen directos a tu cantera.' },
};
export const MOODS = { encantado: 'Encantado de venir', abierto: 'Dispuesto a escuchar', dudas: 'No lo ve claro', no: 'No le interesa' } as const;
export const SAID = {
  club: { abre: 'Su club pone precio.', cerca: 'Casi. Suben un poco tu cifra.', sube: 'Lejos de lo que quieren.', pactado: 'Trato hecho con su club.' },
  jugador: { abre: 'Su agente pone cifras.', cerca: 'Está a punto de firmar.', sube: 'Quiere bastante más.', pactado: 'Los clubes se entienden. Falta él.' },
} as const;
export const COUNTRIES: Record<string, string> = { mundo: 'Todo el mundo' };
