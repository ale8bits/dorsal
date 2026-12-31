import type { Focus, MissionId, PlayKind, PlotId, PrepId, TwistId } from '../types/index.ts';

/** `{who}`: su figura, su portero o quien te marca. `{rival}`: el otro equipo. */
export const PLOT_TEXT: Record<PlotId, { title: string; text: string; done: string; fail: string }> = {
  revancha: { title: 'Cuentas pendientes', text: 'La última vez te ganaron y lo celebraron en tu cara. Hoy se les puede devolver.', done: 'Cuenta saldada. En el vestuario no se hablaba de otra cosa.', fail: 'Otra vez ellos. Esta derrota se te va a quedar dentro.' },
  'te-esperan': { title: 'Te están esperando', text: 'No olvidan lo que les hiciste. {who} tiene una sola orden: no dejarte respirar.', done: 'Fueron a por ti y aun así decidiste.', fail: 'Esta vez sabían cómo pararte.' },
  ex: { title: 'Vuelves a casa', text: 'Tu antiguo club. Conoces cada rincón de ese vestuario, y ellos te conocen a ti.', done: 'Volviste y dejaste claro a quién dejaron ir.', fail: 'Tu antigua afición se fue riendo.' },
  cima: { title: 'Pelea por lo más alto', text: '{rival} está ahí arriba, contigo. Lo de hoy se recordará en la última jornada.', done: 'Golpe en la mesa: la liga ha tomado nota.', fail: 'Ellos se escapan y en los despachos hay caras largas.' },
  hundidos: { title: 'Animal herido', text: '{rival} se juega la vida: once atrás, balón fuera y a rezar. Perder aquí no tiene excusa.', done: 'Con paciencia, como los equipos serios.', fail: 'Dejaste vivo a quien se hundía. La grada no lo perdona.' },
  'al-filo': { title: 'Al borde del abismo', text: 'Tu equipo mira hacia abajo y tiembla. Hoy un punto vale oro.', done: 'Se respira. Hoy el equipo durmió tranquilo.', fail: 'Un poco más cerca del agujero.' },
  examen: { title: 'El DT duda de ti', text: 'No te lo ha dicho, pero hay alguien esperando tu puesto. Hoy mira cada balón que tocas.', done: 'El DT cerró la libreta: el puesto sigue siendo tuyo.', fail: 'El DT apuntó algo y no te miró al salir.' },
  'sin-balon': { title: 'No te la dan', text: 'El vestuario está frío contigo y se nota: te ven solo y buscan a otro. Regálales un gol.', done: 'Una asistencia arregla más que diez charlas.', fail: 'Siguen jugando como si no estuvieras.' },
  pitos: { title: 'Tu propia grada', text: 'Hoy los pitos son para ti. Solo hay una forma de callarlos.', done: 'De los pitos a cantar tu nombre.', fail: 'Te fuiste entre silbidos.' },
  derbi: { title: 'El derbi', text: 'La ciudad lleva una semana sin hablar de otra cosa. Aquí no se juega: se gana.', done: 'La ciudad es tuya hasta el próximo.', fail: 'Mañana mejor no salir a la calle.' },
  duelo: { title: 'Tú contra {who}', text: 'Todos comparan. Hoy os tienen a los dos en el mismo campo.', done: 'Esta noche no hay debate: fuiste mejor que {who}.', fail: 'Los titulares se los lleva {who}.' },
  gigante: { title: 'David contra Goliat', text: 'Nadie apuesta por vosotros. {rival} saldrá a pasar por encima, y dejará campo a la espalda.', done: 'Todo el mundo preguntaba quién eras.', fail: 'Era lo que todos esperaban.' },
  favorito: { title: 'Prohibido fallar', text: 'Todos dan por hecho que ganáis. {rival} lo sabe y ha venido a encerrarse.', done: 'Trabajo hecho y sin sustos.', fail: 'La sorpresa de la fecha, y te tocó a ti.' },
  ojeador: { title: 'Hay alguien en la grada', text: 'Un ojeador de un club grande tiene entrada para hoy. No ha venido a ver al resto.', done: 'El ojeador se fue escribiendo tu nombre.', fail: 'El ojeador se marchó antes del final.' },
  sombra: { title: 'Tu sombra', text: '{who} te va a seguir hasta el banquillo. Si solo la pasas o tiras, no hará falta más: muévelo.', done: '{who} todavía te está buscando.', fail: '{who} te borró del partido.' },
  muralla: { title: 'La muralla', text: '{who} lleva semanas parándolo todo. De lejos no entra: hay que llegar hasta él.', done: 'Encontraste la grieta en la muralla.', fail: '{who} se fue con el balón debajo del brazo.' },
  goleador: { title: 'Que no la toque', text: '{who} está en el mejor momento de su vida. Si le llega limpia, es gol.', done: '{who} ni apareció.', fail: 'Le dejaron una y no falló.' },
  cerrojo: { title: 'El candado', text: '{rival} ha venido a que no pase nada. Paredes, desborde y balón parado: así se abre.', done: 'Se abrió la lata.', fail: 'No pasó nada, que era justo lo que querían.' },
  asfixia: { title: 'Sin aire', text: '{rival} te va a apretar arriba desde el primer minuto. Quien pase esa presión se queda solo.', done: 'Les diste la vuelta: su presión fue tu autopista.', fail: 'No hubo manera de respirar.' },
  barro: { title: 'Barro hasta las rodillas', text: 'Lleva días lloviendo: el balón se frena y las piernas pesan. Hoy manda el físico.', done: 'La camiseta para la lavadora y los puntos para casa.', fail: 'El campo se tragó al equipo.' },
  silbato: { title: 'Árbitro de gatillo fácil', text: 'Pita todo y saca tarjeta por mirar mal. Y ellos lo saben: te van a buscar.', done: 'Cabeza fría: ni una tarjeta.', fail: 'Entraste en su juego.' },
  promesa: { title: 'Una promesa', text: 'En la grada hay alguien de los tuyos que nunca te ha visto jugar. Le dijiste que hoy pasaría algo.', done: 'Miraste a la grada y te devolvieron la mirada.', fail: 'Te dijeron que no pasa nada. Sí pasa.' },
  abierto: { title: 'A tumba abierta', text: 'Ninguno de los dos sabe defender ganando. Va a haber goles: que sean tuyos.', done: 'Un partido loco, y tú en medio.', fail: 'Hubo fiesta y no estabas invitado.' },
  desgaste: { title: 'Las piernas no van', text: 'Demasiados partidos seguidos. Llegas justo y toca elegir bien cada carrera.', done: 'Con la reserva encendida y aun así diste la talla.', fail: 'El cuerpo dijo basta antes que tú.' },
  bombardeo: { title: 'Bombardeo', text: '{rival} tira de todas partes y no se cansa. Hoy el partido se juega en tu área.', done: 'Les faltó campo y les sobraste tú.', fail: 'Tanto fue el cántaro a la fuente…' },
  'por-alto': { title: 'Lluvia de centros', text: 'En {rival} todos miden dos metros y todo acaba en un balón al área. Manda ahí arriba.', done: 'El cielo del área era tuyo.', fail: 'Ganaron una por arriba. Con una basta.' },
  'zaga-nueva': { title: 'La defensa de circunstancias', text: 'Entre bajas y sanciones, hoy tienes al lado a gente que casi no se conoce. Te van a mirar a ti.', done: 'Los llevaste de la mano los noventa minutos.', fail: 'Se notó que no habían jugado juntos.' },
  'racha-cero': { title: 'La racha', text: 'Lleváis varios partidos sin encajar y ya se habla de ello. Nadie en el vestuario quiere decirlo en alto.', done: 'La cuenta sigue. Y tú, como si nada.', fail: 'Todas las rachas se acaban. Empieza otra.' },
  error: { title: 'La repiten en la tele', text: 'Los goles del otro día salen en todos los programas, y tú en todas las repeticiones. Hoy se tapa con otro partido.', done: 'Ya nadie habla del otro día.', fail: 'Otra semana de repeticiones.' },
  marcaje: { title: 'Tu hombre', text: 'El DT te ha dado un papel con un nombre: {who}. Donde vaya, vas tú.', done: '{who} pidió el cambio con la mirada.', fail: 'Lo perdiste una vez y fue la que contó.' },
  pulso: { title: 'La batalla del medio', text: '{rival} quiere el balón los noventa minutos. Quien lo recupere antes, gana.', done: 'Les quitaste el juguete.', fail: 'Corriste detrás del balón toda la tarde.' },
  batuta: { title: 'Lleva la batuta', text: 'El DT lo ha dicho delante de todos: hoy el equipo juega como juegues tú.', done: 'Sonó como tú querías.', fail: 'La orquesta fue por un lado y tú por otro.' },
  novato: { title: 'Hay un novato', text: 'Quien va a defenderte es {who}, y llega verde. Encáralo desde el primer balón.', done: '{who} va a soñar contigo esta semana.', fail: '{who} se fue con una sonrisa. No tenía que ser así.' },
  sequia: { title: 'La sequía', text: 'Llevas varios partidos sin marcar y ya cuentan los minutos en la radio. Solo hace falta una.', done: 'Se abrió la lata. Ahora vendrán todas.', fail: 'Un partido más para la cuenta.' },
  'racha-gol': { title: 'En racha', text: 'Marcas en cada partido y hoy te van a poner a dos encima. Que siga.', done: 'Otro más. Ya no saben cómo pararte.', fail: 'Hoy tocó descansar de goles.' },
};
export const MISSION_TEXT: Record<MissionId, string> = {
  ganar: 'Gana el partido', 'no-perder': 'No pierdas', gol: 'Marca un gol', asistencia: 'Da una asistencia', participar: 'Gol o asistencia', doble: 'Dos goles o asistencias', nota: 'Nota de 7,2 o más', secar: 'Que {who} no marque', superar: 'Haz más goles y asistencias que {who}',
  limpio: 'Sin tarjetas y con buena nota', candado: 'Que os marquen un gol como mucho', repertorio: 'Cuatro jugadas: pared, regate, robo, centro…',
  paradas: 'Haz {n} paradas', muro: 'Que no os marquen', robos: 'Roba {n} balones', crear: 'Da {n} pases que hagan daño: al hueco o centros', desborde: 'Vete de {n} rivales regateando',
};
export const PREP_TEXT: Record<Exclude<PrepId, Focus>, { name: string; gives: string }> = {
  descansar: { name: 'Descanso', gives: 'aguantas los 90' }, vestuario: { name: 'Vestuario', gives: 'te buscan más' }, 'hablar-dt': { name: 'El DT', gives: 'no te cambia' }, familia: { name: 'Los tuyos', gives: 'todo un poco mejor' },
  plaza: { name: 'La plaza', gives: 'la grada los aprieta' }, prensa: { name: 'Prensa', gives: 'la grada los aprieta' },
};
export const TWIST_TEXT: Record<TwistId, [title: string, text: string]> = {
  asedio: ['¡SE VUELCAN!', 'Atacan con todos: hay campo a su espalda'], encierro: ['SE ENCIERRAN', 'Defienden la ventaja: toca abrir el candado'], 'portero-tocado': ['PORTERO TOCADO', '{who} cojea: ponlo a prueba'],
  arenga: ['¡ARRIBA!', 'Tu equipo aprieta los dientes y te busca'], 'sin-piernas': ['SIN PIERNAS', 'El rival ya no corre: encara'], despierta: ['OJO', '{who} ha despertado'],
};
export const PLAY_TEXT: Record<PlayKind, string> = { regate: 'Regate', pared: '¡Pared!', robo: 'Robo', hueco: 'Pase al hueco', centro: 'Centro al área', desmarque: 'Desmarque' };
