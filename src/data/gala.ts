import type { AwardId, DramaEffects } from '../types/index.ts';

/** Todo lo que se dice en la gala. Huecos: {me} {club} {winner} {award} {a} {b} {c} {n} {year} {rival}. */
export const AWARDS: Record<AwardId, { name: string; intro: string; won: string }> = {
  club: { name: 'Club del Año', intro: 'Empezamos con el Club del Año. Optan {a}, {b} y {c}.', won: 'Esto es de la gente que viaja cada domingo.' },
  entrenador: { name: 'Trofeo Johan Cruyff', intro: 'El Trofeo Johan Cruyff, al mejor entrenador. Los nominados: {a}, {b} y {c}.', won: 'Yo solo pinto flechas en una pizarra. Corren ellos.' },
  kopa: { name: 'Trofeo Kopa', intro: 'El Trofeo Kopa, al mejor joven del mundo. Los nominados: {a}, {b} y {c}.', won: 'Hace nada veía esta gala en pijama. Gracias.' },
  yashin: { name: 'Trofeo Yashin', intro: 'El Trofeo Yashin, al mejor portero. Bajo palos: {a}, {b} y {c}.', won: 'Se lo dedico a mis defensas. A casi todos.' },
  muller: { name: 'Trofeo Gerd Müller', intro: 'El Trofeo Gerd Müller, al mejor delantero. Los nominados: {a}, {b} y {c}.', won: 'Me gusta el gol. Tampoco tiene más misterio.' },
  'bota-de-oro': { name: 'Bota de Oro', intro: 'La Bota de Oro no se vota: se cuenta. Los tres que más marcaron: {a}, {b} y {c}.', won: '{n} goles. Y me acuerdo de los que fallé.' },
  'balon-de-oro': { name: 'Balón de Oro', intro: 'Y ahora sí. El premio que todos soñaron en una cancha de barrio. El Balón de Oro {year}.', won: 'No tengo palabras. Bueno, una: gracias.' },
};

export interface Reply { label: string; line: string; effects: DramaEffects }
export const CARPET = {
  nominado: ['{me}, estás entre los nominados. ¿Preparaste discurso?', 'Tu nombre suena en todas las quinielas, {me}. ¿Hay nervios?'],
  invitado: ['{me}, este año vienes de invitado. ¿Cuándo te veremos ahí arriba?', '¡{me}, aquí! ¿Quién se lleva hoy el Balón de Oro?'],
  replies: [
    { label: 'Con humildad', line: 'Estar aquí ya es un premio. Lo demás no depende de mí.', effects: { dressingRoom: 1, coach: 1 } },
    { label: 'Con ambición', line: 'He venido a mirar de cerca lo que quiero levantar.', effects: { fans: 2, coach: -1 } },
    { label: 'Con una broma', line: 'Yo venía por los canapés. ¿No es por aquí?', effects: { press: 2 } },
  ] satisfies Reply[],
};
export const HOME = [
  ['Tu madre', 'Hazte a un lado, que empieza. ¿Ese traje cuánto costará?'], ['Tu abuelo', 'En mis tiempos daban una placa y un bocadillo.'], ['Tu hermana', 'El año que te toque a ti, yo elijo la corbata.'],
] as const;
export const HOME_END = ['Algún día dirán tu nombre en esa sala.', 'Mañana hay entrenamiento. Se empieza por ahí.'];
export const HOST = {
  name: 'Presentadora',
  open: ['Buenas noches desde el Théâtre du Châtelet. Un curso entero cabe en una noche.', 'Bienvenidos a París. Los abrigos, a la izquierda; los egos, donde quepan.'],
  envelope: '¿Quién abre el sobre? El {award} es para…',
  eleven: 'En pie para el Once del Año.',
  drum: 'Quedan dos nombres: {a} y {b}. Que no respire nadie.',
  close: 'Gracias por acompañarnos. El balón vuelve a rodar en unas semanas.',
};
export const LOST = ['Aplaudes. Por dentro ya estás entrenando.', 'Sonríes para la cámara. La cámara se va; tú sigues mirando el trofeo.', 'Se te queda el discurso doblado en el bolsillo.'];
export const RIVAL = { line: 'Este va por quien me obligó a mejorar cada año. {me}, te veo ahí. No te acomodes.', replies: [
  { label: 'Aplaudir de pie', line: 'Aplaudes el primero. La sala lo ve.', effects: { fans: 2, press: 2, morale: -1 } },
  { label: 'Sostenerle la mirada', line: 'No parpadeas. Él tampoco.', effects: { morale: 3, press: -1 } },
] satisfies Reply[] };
export const SPEECH: Reply[] = [
  { label: 'Por mi barrio', line: 'Esto se queda en una cancha de cemento con las redes rotas. De ahí vengo y ahí vuelvo mañana.', effects: { innerCircle: 6, fans: 3 } },
  { label: 'Por mi equipo', line: 'Lleva mi nombre porque no cabían veinte. Levantaos, que es vuestro.', effects: { dressingRoom: 6, coach: 3 } },
  { label: 'Soy el mejor', line: 'Me dijeron que no llegaría. Miradme bien. Y esto no ha terminado.', effects: { charisma: 3, press: 3, dressingRoom: -3 } },
];
