import type { AimId, DareId, Trait } from '../types/index.ts';

export const AIM_TEXT: Record<AimId, string> = {
  goles: 'Marca {n} goles', asistencias: 'Da {n} asistencias', cero: '{n} porterías a cero', partidos: 'Juega {n} partidos', nota: 'Nota media de {n}', puesto: 'Acabad {n} o mejor en la liga', titulo: 'Gana un título', encargos: 'Cumple {n} encargos del DT',
  paradas: 'Haz {n} paradas', robos: 'Roba {n} balones', crear: 'Da {n} pases que hagan daño', desborde: 'Vete de {n} rivales',
};
export const DARE_TEXT: Record<DareId, string> = {
  marca: 'Reto: gol o asistencia antes del descanso', remonta: 'Reto: empata con un gol o pase tuyo', desempata: 'Reto: ganad antes del final', aguanta: 'Reto: que no os marquen más', brilla: 'Reto: acaba con 7,6 o más de nota',
  para: 'Reto: haz {n} paradas más', roba: 'Reto: roba {n} balones más',
};
export const TRAIT_TEXT: Record<Trait, { names: [string, string, string]; text: string; how: string }> = {
  lider: { names: ['Voz escuchada', 'Líder', 'Líder nato'], text: 'El vestuario te sigue: sube solo cada partido.', how: 'Habla de fútbol y une al grupo' },
  humilde: { names: ['Trabajador', 'Humilde', 'Ejemplo'], text: 'El DT se fía de ti: su confianza sube cada partido.', how: 'Responde con humildad' },
  estrella: { names: ['Con chispa', 'Mediático', 'Estrella'], text: 'Fama y grada crecen con cada partido.', how: 'Sé ambicioso y bromea' },
  rebelde: { names: ['Respondón', 'Rebelde', 'Indomable'], text: 'La grada te adora; al DT le cuesta más.', how: 'Pon excusas, planta cara, pelea' },
};
export const CHAPTERS: { name: string; title: string; text: string }[] = [
  { name: 'La cancha', title: 'Capítulo 1', text: '' },
  { name: 'La oportunidad', title: 'La oportunidad', text: 'Maleta pequeña, autobús temprano. {club} te abre la puerta y nadie te conoce. Mejor: todo lo que hagas será la primera impresión.' },
  { name: 'Hacerse un nombre', title: 'Hacerse un nombre', text: 'Ya no preguntan quién eres. Ahora preguntan hasta dónde vas a llegar, y en {club} esperan la respuesta cada domingo.' },
  { name: 'La cima', title: 'La cima', text: 'Los niños llevan tu dorsal. Desde aquí se ve todo el camino, y también lo fácil que es caerse.' },
  { name: 'El último baile', title: 'El último baile', text: 'Las piernas tardan un poco más; la cabeza llega antes que nadie. Queda tiempo para elegir cómo quieres que te recuerden.' },
];
export const MILESTONE_TEXT: Record<string, string> = {
  'partidos-barrio': 'Juega 10 partidos', participaciones: 'Goles, pases de gol o porterías a cero', dt: 'Confianza del DT en 60', debut: 'Debuta con los mayores', minutos: '15 partidos de profesional', primeras: 'Goles, pases de gol o porterías a cero',
  partidos: 'Partidos de profesional', nivel: 'Tu nivel', titulo: 'Tu primer título', seleccion: 'Partidos con la selección', grande: 'Un título internacional', cuerpo: 'Cuidado físico', vitrina: 'Títulos de club',
};
export const POSITION_TEXT: Record<string, { text: string; x: number; y: number }> = {
  POR: { text: 'Paradas, salidas y saques. Se entrena, se cuenta y se vive distinto.', x: 50, y: 92 }, LD: { text: 'Defiendes la banda derecha y subes a centrar.', x: 83, y: 72 }, DFC: { text: 'Frenas al delantero: entradas, fuerza y colocación.', x: 50, y: 76 }, LI: { text: 'Defiendes la banda izquierda y subes a centrar.', x: 17, y: 72 },
  MCD: { text: 'Robas delante de la defensa y sacas el balón.', x: 50, y: 59 }, MC: { text: 'Llevas el ritmo: pases, visión y llegada.', x: 24, y: 47 }, MCO: { text: 'Juegas detrás del delantero y das el último pase.', x: 50, y: 34 },
  EI: { text: 'Encaras por la izquierda: velocidad y regate.', x: 17, y: 24 }, ED: { text: 'Encaras por la derecha: velocidad y regate.', x: 83, y: 24 }, DC: { text: 'Vives cerca del arco: tu trabajo es el gol.', x: 50, y: 13 },
};
