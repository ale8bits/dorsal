import type { SkillId } from '../types/index.ts';
export const SKILLS: Record<SkillId, { name: string; text: string; how: string }> = {
  ruleta: { name: 'Ruleta', text: 'El regate sale más veces y te deja solo más rato', how: 'J' },
  elastica: { name: 'Elástica', text: 'Regatear cansa la mitad y tumba más rivales', how: 'J' },
  rosca: { name: 'Rosca', text: 'Desde fuera del área, el tiro busca la escuadra', how: 'K' },
  vaselina: { name: 'Vaselina', text: 'Un toque corto pasa por encima del portero adelantado', how: 'K corto' },
  misil: { name: 'Misil', text: 'A plena carga, el balón sale mucho más fuerte', how: 'K a tope' },
  cabezazo: { name: 'Cabezazo', text: 'De cabeza rematas más fuerte y más colocado', how: 'Automático' },
  rabona: { name: 'Rabona', text: 'Centros precisos aunque te aprieten', how: 'I' },
  'pase-magico': { name: 'Pase mágico', text: 'Los pases filtrados casi no se desvían', how: 'L' },
  robo: { name: 'Guante', text: 'Ganas más entradas y haces menos faltas', how: 'Espacio' },
  lanzador: { name: 'Lanzador', text: 'Tiras las faltas y los penaltis, y los clavas', how: 'Balón parado' },
  pulmon: { name: 'Tres pulmones', text: 'Gastas un tercio menos de energía', how: 'Automático' },
  muralla: { name: 'Muralla', text: 'De portero, llegas a más balones', how: 'Lanzarse' },
};
