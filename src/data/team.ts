import type { ChatTone, DialId, KnockId, LeaveId, StaffRole, TakerId, WorkId } from '../types/index.ts';

/** Textos de la pizarra, el estado del equipo y el cuerpo técnico. */
export const DIALS: Record<DialId, { name: string; steps: readonly [string, string, string] }> = {
  press: { name: 'Presión', steps: ['Esperar', 'Media', 'Asfixiar'] }, line: { name: 'Línea defensiva', steps: ['Atrás', 'Normal', 'Adelantada'] },
  tempo: { name: 'Ritmo', steps: ['Pausado', 'Normal', 'Vertical'] }, width: { name: 'Amplitud', steps: ['Por dentro', 'Normal', 'Por fuera'] },
};
export const TAKERS: Record<TakerId, string> = { captain: 'Capitán', penalty: 'Penales', freeKick: 'Faltas' };
export const WORKS: Record<WorkId, { name: string; text: string }> = {
  suave: { name: 'Descanso', text: 'Recuperan más y se lesionan menos. Pierden algo de forma.' }, normal: { name: 'Normal', text: 'Un poco de todo.' },
  fuerte: { name: 'Intenso', text: 'Mejor forma y los jóvenes crecen antes. Más cansancio y más lesiones.' }, tactico: { name: 'Táctico', text: 'El equipo aprende antes tu dibujo.' },
};
export const KNOCKS: Record<KnockId | LeaveId, string> = { permiso: 'tiene permiso', enfermo: 'está enfermo', golpe: 'un golpe', sobrecarga: 'una sobrecarga', muscular: 'una lesión muscular', esguince: 'un esguince de tobillo', rotura: 'una rotura de fibras', cruzado: 'una rotura del ligamento cruzado' };
export const STAFF: Record<StaffRole, { name: string; text: string; icon: string }> = {
  asistente: { name: 'Asistente', text: 'Lee al rival y hace que el equipo aprenda antes tus dibujos.', icon: '📋' }, fisico: { name: 'Preparador físico', text: 'Recuperan antes y se lesionan menos.', icon: '🏃' },
  porteros: { name: 'Entrenador de porteros', text: 'Tu portero rinde por encima de su nivel.', icon: '🧤' }, medico: { name: 'Médico', text: 'Las lesiones duran menos.', icon: '⛑️' },
  ojeador: { name: 'Jefe de ojeadores', text: 'Más viajes a la vez y mejores informes.', icon: '🔭' }, cantera: { name: 'Director de cantera', text: 'Llegan mejores chicos y crecen antes.', icon: '🌱' },
};
export const CHATS: Record<ChatTone, { name: string; text: string }> = {
  animar: { name: 'Animarle', text: 'Funciona con quien está bajo de moral.' }, exigir: { name: 'Exigirle más', text: 'Funciona con quien está contento y juega.' }, prometer: { name: 'Prometer minutos', text: 'Sube mucho la moral. Tienes tres partidos para cumplir.' },
};
