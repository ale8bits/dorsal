import { MATCH_ROWS } from './match-questions.ts';
import { QUESTIONS_MORE } from './press-more.ts';
import type { EventId, LetterId, MatchStory, PostId, QuestionId, Tone, ScoopId } from '../types/index.ts';

/** Imprevistos: título, lo que pasa y qué puedes hacer. El orden de las respuestas es el de `config/press.ts`. */
export const EVENT_TEXT: Record<EventId, { icon: string; title: string; text: string; options: readonly string[] }> = {
  fiesta: { icon: '🌙', title: 'Una noche demasiado larga', text: 'Hay un vídeo de {who} saliendo de una discoteca a las cuatro de la mañana. Mañana todo el mundo lo habrá visto.', options: ['Multarle', 'Hablar a solas', 'Dejarlo pasar'] },
  pelea: { icon: '🥊', title: 'Empujones en el entrenamiento', text: '{who} y {other} llegan a las manos tras una entrada fuerte. El grupo mira hacia ti.', options: ['Castigar a los dos', 'Sentarlos a hablar', 'Que lo arreglen ellos'] },
  patrocinio: { icon: '🤝', title: 'Un viaje muy bien pagado', text: 'Un patrocinador quiere al equipo dos días de actos y fotos. Pagan bien, pero no se entrena.', options: ['Aceptar', 'Rechazar'] },
  aumento: { icon: '💶', title: 'Quiere cobrar más', text: 'El agente de {who} dice que está muy por debajo de lo que vale y pide un 20 % más.', options: ['Subirle el sueldo', 'Pedirle paciencia', 'Decirle que no'] },
  nostalgia: { icon: '🏠', title: 'Echa de menos su casa', text: '{who} lleva días apagado. Le cuesta estar tan lejos de su familia.', options: ['Darle unos días', 'Estar pendiente de él', 'Que espabile'] },
  puertas: { icon: '🎟️', title: 'Entrenamiento a puerta abierta', text: 'La afición pide ver un entrenamiento. El problema: el rival también puede venir a mirar.', options: ['Abrir las puertas', 'Entrenar en secreto'] },
  virus: { icon: '🤒', title: 'Un virus en el vestuario', text: '{who} y {other} tienen fiebre. El médico teme que se lo peguen al resto.', options: ['Aislarlos', 'Seguir como si nada'] },
  filtracion: { icon: '🕵️', title: 'Se filtró tu alineación', text: 'Un periódico publica tu once y hasta las jugadas ensayadas. Alguien de dentro habla.', options: ['Buscar al que habla', 'Cambiar los planes', 'Tomártelo a broma'] },
  familia: { icon: '❤️', title: 'Un problema en casa', text: 'La madre de {who} está ingresada. Te pide permiso para viajar.', options: ['Que se vaya ya', 'Pedirle que juegue'] },
  enchufe: { icon: '🪑', title: 'Una llamada del palco', text: 'Un directivo insiste en que {who} debería tener minutos. Dice que es cosa del presidente.', options: ['Darle minutos', 'La alineación es mía'] },
  cesped: { icon: '🌱', title: 'El césped está fatal', text: 'El campo de entrenamiento parece un patatal. Cambiarlo cuesta dinero de fichajes.', options: ['Cambiarlo ya', 'Aguantar así'] },
  hospital: { icon: '🧸', title: 'Visita al hospital', text: 'El hospital infantil de la ciudad invita al equipo a pasar una tarde con los niños.', options: ['Ir todos', 'Donar material', 'No hay hueco'] },
  redes: { icon: '📱', title: 'Un mensaje que sobra', text: '{who} contesta de malas maneras a un aficionado y el mensaje corre por todas partes.', options: ['Multarle', 'No comentar nada', 'Defenderle en público'] },
  leyenda: { icon: '🏅', title: 'Vuelve una leyenda', text: 'Un histórico del club se ofrece a pasar unas semanas con la plantilla. Pide cubrir sus gastos.', options: ['Traerle', 'Agradecérselo y nada más'] },
  concentracion: { icon: '🛏️', title: 'Cansados de hoteles', text: '{who}, tu capitán, pide que el equipo duerma en casa antes de los partidos.', options: ['Dormir en casa', 'Mantener la concentración'] },
  cena: { icon: '🍽️', title: 'Cena de equipo', text: '{who} organiza una cena para unir al grupo y te invita a pagarla.', options: ['Pagar la cena', 'Mejor otro día'] },
  ultras: { icon: '📣', title: 'La grada está harta', text: 'Un grupo de aficionados espera a la salida del entrenamiento. Quieren explicaciones.', options: ['Bajar a hablar', 'Salir por otra puerta', 'Llamar a seguridad'] },
  pique: { icon: '🔥', title: 'Calientan el derbi', text: 'El entrenador rival dice que tu equipo “solo sabe defenderse”. Los micrófonos te esperan.', options: ['Devolvérsela', 'No entrar al trapo'] },
  arbitro: { icon: '🟨', title: '¿Hablamos del árbitro?', text: 'Todos creen que el arbitraje del último partido os perjudicó. Protestar suele acabar en multa.', options: ['Decirlo claro', 'Respetar la decisión'] },
  abonos: { icon: '🎫', title: 'Todos quieren abono', text: 'Hay lista de espera para entrar al estadio. El club te pregunta qué hacer con los precios.', options: ['Bajarlos', 'Subirlos'] },
  riesgo: { icon: '⚠️', title: 'Aviso del médico', text: '{who} va muy cargado. Si juega el próximo partido puede romperse.', options: ['Que descanse', 'Arriesgar'] },
  estadio: { icon: '🏟️', title: 'El nombre del estadio', text: 'Una empresa paga una fortuna por poner su nombre al estadio. A la grada no le hace ninguna gracia.', options: ['Apoyar la venta', 'Ponerte del lado de la grada'] },
  veterano: { icon: '🧓', title: 'Un consejo de veterano', text: '{who} quiere ayudar a los jóvenes y te pide hablar en la próxima charla.', options: ['Darle la palabra', 'La charla es mía'] },
  agente: { icon: '📇', title: 'Un nombre en la mesa', text: 'Un agente te ofrece a {who}, que está sin equipo y vendría encantado.', options: ['Apuntarlo', 'No me interesa'] },
  documental: { icon: '🎬', title: 'Cámaras en el vestuario', text: 'Una plataforma quiere grabar un documental dentro del vestuario. Pagan y te harían famoso.', options: ['Dejarles entrar', 'El vestuario es sagrado'] },
  capitan: { icon: '©️', title: 'El capitán pide una reunión', text: 'Tras la derrota, {who} quiere reunir a la plantilla para decirse las cosas a la cara.', options: ['Reunión sin filtros', 'No hace falta', 'Mejor entrenar el doble'] },
};
export const LETTERS: Record<LetterId, { icon: string; title: string; text: string }> = {
  bienvenida: { icon: '👋', title: 'Te damos la bienvenida', text: 'El {club} confía en ti. En Despacho tienes lo que pedimos este curso; en Club, el dinero. Contesta a tiempo lo que llegue aquí: si no, se decide sin ti.' },
  balance: { icon: '📊', title: 'Informe de la directiva', text: '{say} Vais en el puesto {place} y pedimos el {target}. Confianza en ti: {board} %.' },
  contratos: { icon: '✍️', title: 'Contratos que se acaban', text: 'Hay {n} jugadores que se irán gratis en verano si no renuevan. Míralos en Equipo.' },
  cantera: { icon: '🌱', title: 'Uno que pide paso', text: 'El director de cantera dice que {who} ya puede ayudar arriba. Está en Club.' },
  mercado: { icon: '🛒', title: 'Se abre el mercado', text: 'Tienes {cash} para fichar. La ventana dura {n} fechas.' },
  campeon: { icon: '🏆', title: 'Enhorabuena', text: 'Este título ya es historia del {club}. Gracias.' },
};
export const TONES: Record<Tone, string> = { calma: 'Con calma', ambicion: 'Con ambición', pulla: 'Con una pulla' };
export const QUESTIONS: Record<QuestionId, { ask: string; say: Record<Tone, string> }> = {
  derbi: { ask: 'Llega el derbi contra el {rival}. ¿Es un partido más?', say: { calma: 'Son tres puntos, y mucho respeto.', ambicion: 'No. Este se gana como sea.', pulla: 'Para ellos es la final del año. Para nosotros, un martes.' } },
  favorito: { ask: 'Todos os dan por ganadores ante el {rival}. ¿Hay exceso de confianza?', say: { calma: 'Ninguno. Hay que jugarlo.', ambicion: 'Somos mejores y se va a notar.', pulla: 'Lo raro sería no golear.' } },
  pequeno: { ask: 'El {rival} es muy superior sobre el papel. ¿Con qué te conformas?', say: { calma: 'Con competir hasta el final.', ambicion: 'Con ganar. Vamos a por ellos.', pulla: 'Que se preocupen ellos: el papel no juega.' } },
  racha: { ask: 'Lleváis {n} victorias seguidas. ¿Dónde está el techo?', say: { calma: 'En el próximo entrenamiento.', ambicion: 'No lo hemos visto todavía.', pulla: 'Preguntádselo a los que nos daban por muertos.' } },
  crisis: { ask: 'Lleváis {n} partidos sin ganar. ¿Has perdido al vestuario?', say: { calma: 'Trabajamos bien. Los resultados llegarán.', ambicion: 'Ganamos el próximo y se acabó el tema.', pulla: 'Algunos llevan meses esperando para hacerme esa pregunta.' } },
  ultimatum: { ask: 'Se habla de tu despido. ¿Te ves aquí la semana que viene?', say: { calma: 'Solo pienso en el partido.', ambicion: 'Sí, y con tres puntos más.', pulla: 'Me han echado más veces en los periódicos que en la vida real.' } },
  suplente: { ask: '¿Por qué no juega {who}?', say: { calma: 'Su momento llegará. Está entrenando muy bien.', ambicion: 'Quiero a dos como él en cada puesto.', pulla: 'Que se lo pregunte a sí mismo.' } },
  fichaje: { ask: '¿Qué esperas de {who}, tu fichaje?', say: { calma: 'Que se adapte sin prisa.', ambicion: 'Que marque la diferencia ya.', pulla: 'Que justifique lo que costó, para empezar.' } },
  bajas: { ask: 'Tienes {n} bajas. ¿Alcanza la plantilla?', say: { calma: 'Es la oportunidad de otros.', ambicion: 'Con once me sobra para ganar.', pulla: 'Pedí refuerzos en verano. No digo más.' } },
  lider: { ask: 'Vais líderes. ¿Os veis campeones?', say: { calma: 'Queda muchísimo.', ambicion: 'Hemos venido a ganar esta liga.', pulla: 'Los de abajo ya pueden ir mirando hacia arriba.' } },
  europa: { ask: 'Noche europea ante el {rival}. ¿Qué equipo veremos?', say: { calma: 'Uno serio y ordenado.', ambicion: 'Uno que sale a mandar.', pulla: 'Uno que ellos no han estudiado bien, por lo que he leído.' } },
  rutina: { ask: '¿Cómo llega el equipo al partido contra el {rival}?', say: { calma: 'Bien. Con ganas y sin ruido.', ambicion: 'Mejor que nunca.', pulla: 'Mejor que el rival, seguro.' } },
  goleada: { ask: '{score} al {rival}. ¿Ha sido perfecto?', say: { calma: 'Hay cosas que mejorar.', ambicion: 'Esto es lo que quiero siempre.', pulla: 'Levantamos el pie por educación.' } },
  paliza: { ask: 'Un {score} que duele. ¿Qué ha pasado?', say: { calma: 'La culpa es mía. Lo arreglaremos.', ambicion: 'Una y no más. Vamos a responder.', pulla: 'Pregúntales a los que estaban en el campo.' } },
  victoria: { ask: 'Victoria ante el {rival}. ¿Qué te ha gustado más?', say: { calma: 'El trabajo de todos.', ambicion: 'El hambre. Queremos más.', pulla: 'La cara de los que apostaron en contra.' } },
  derrota: { ask: 'Derrota ante el {rival}. ¿Qué ha faltado?', say: { calma: 'Acierto. El camino es bueno.', ambicion: 'Nada que no se arregle ganando el siguiente.', pulla: 'Un árbitro, para empezar.' } },
  empate: { ask: 'Empate ante el {rival}. ¿Punto ganado o dos perdidos?', say: { calma: 'Un punto que suma.', ambicion: 'Dos perdidos. Aquí se juega a ganar.', pulla: 'Ellos lo han celebrado como un título.' } },
  figura: { ask: 'Partidazo de {who}. ¿Es el mejor del equipo?', say: { calma: 'Es uno más, y por eso es tan bueno.', ambicion: 'Puede ser de los mejores de la liga.', pulla: 'Hoy sí. Mañana ya veremos.' } },
};
/** Con qué palabras se pregunta esta vez: pasan todas antes de repetirse. */
export function questionOf(p: { id: QuestionId; story?: MatchStory; n?: number }): { ask: string; say: Record<Tone, string> } {
  if (p.story) { const rows = MATCH_ROWS[p.story]; const [ask, calma, ambicion, pulla] = rows[(p.n ?? 0) % rows.length]!.split('|') as [string, string, string, string]; return { ask, say: { calma, ambicion, pulla } }; }
  const more = QUESTIONS_MORE[p.id];
  const n = (p.n ?? 0) % (more.length + 1);
  if (!n) return QUESTIONS[p.id];
  const [ask, calma, ambicion, pulla] = more[n - 1]!;
  return { ask, say: { calma, ambicion, pulla } };
}
export const ACCOUNTS: readonly (readonly [string, string])[] = [['Grada Norte', '@gradanorte'], ['La Peña del Bocadillo', '@bocadillofc'], ['Pizarra y Tiza', '@pizarraytiza'], ['Marta desde el Fondo Sur', '@martafondosur'], ['El Descuento', '@eldescuento'], ['Abonado 4312', '@abonado4312'], ['Tercer Tiempo', '@tercertiempo'], ['Radio Vestuario', '@radiovestuario'], ['Nacho y su abuelo', '@nachoyabuelo'], ['Datos Sin Balón', '@datossinbalon'], ['La Bufanda', '@labufanda'], ['Fuera de Juego', '@fueradejuego']];
export const POSTS: Record<PostId, readonly string[]> = {
  triunfo: ['{score} y a dormir contentos. ¡Tres puntos más! 💪', 'Ganar al {rival} nunca cansa.', 'No fue bonito, pero {score} es {score}.', 'Qué manera de sufrir. Qué manera de disfrutar.'],
  triunfazo: ['{score}. Repito: {score}. 🔥', 'Lo del {rival} hoy ha sido una clase de fútbol gratis.', 'Que alguien avise al {rival} de que el partido ya acabó.', 'Guardad este partido para los nietos.'],
  empate: ['{score}. Ni frío ni calor.', 'Empatar con el {rival}… se me queda corto.', 'Un punto es un punto, dicen. No me convence.', 'Faltó una marcha más.'],
  derrota: ['{score}. Otra tarde para olvidar.', 'Perder con el {rival} duele el doble.', 'No sé qué he visto, pero fútbol no era.', 'Toca levantarse. No queda otra.'],
  desastre: ['{score}. Apago el móvil hasta el lunes. 📵', 'He visto calentamientos con más intensidad.', 'Me fui en el descanso y aun así llegué tarde a casa de la vergüenza.', 'Esto contra el {rival} no se puede repetir jamás.'],
  goleador: ['{who} otra vez. Este chico tiene imán. ⚽', 'Que nadie toque a {who}. Ni para saludarle.', '{who} hoy: {n}. No hago más preguntas.', 'Estatua para {who}. La pago yo.'],
  figura: ['Lo de {who} hoy es para verlo dos veces.', '{who} jugó con traje. 🎩', 'Partidazo silencioso de {who}. Y tan silencioso no.'],
  flojo: ['{who} hoy no era {who}.', 'A {who} le vendría bien un descanso.', 'Quiero a {who}, pero lo de hoy…'],
  'dt-dentro': ['Con {dt} hasta el fin del mundo.', '{dt} ha cambiado a este equipo. Quien no lo vea, no quiere verlo.', 'Renovación de por vida para {dt}. Gracias.'],
  'dt-fuera': ['{dt}, gracias por todo. Pero ya.', '¿Cuánto más vamos a esperar con {dt}?', 'El problema no son los jugadores. Es {dt}.'],
  fichaje: ['¡{who} ya está aquí! ✈️', 'Bienvenido, {who}. No la líes.', '¿{who}? Me gusta. Me gusta mucho.'],
  venta: ['Se va {who}. Dinero hay, ilusión ya veremos.', 'Suerte, {who}. Esta siempre será tu casa.', '{who} vendido. Que alguien me lo explique.'],
  cantera: ['¡Uno de casa! {who} sube al primer equipo. 🌱', 'A {who} lo vi yo jugar con once años. Avisados.', 'Más {who} y menos fichajes.'],
  'palabra-ok': ['{dt} lo dijo y lo hizo. Respeto.', 'Lo avisó en la rueda de prensa y el {rival} no escuchó.', 'Hablar antes del partido es fácil. Cumplir, no.'],
  'palabra-mal': ['Mucho hablar antes y {score} después.', '¿Alguien le ha enseñado a {dt} sus propias declaraciones?', 'El {rival} colgará esa rueda de prensa en el vestuario.'],
  rueda: ['{dt} en rueda de prensa: “{say}”', '“{say}” Titular del día, cortesía de {dt}.', '“{say}” Cada rueda de prensa de {dt} es un programa aparte.'],
  gesto: ['Esto también es ganar. 👏', 'Orgullo de club. Así sí.', 'Gestos como este no salen en la tabla, pero cuentan.'],
  polemica: ['Lo de {who} va a traer cola…', 'Palomitas. 🍿', 'Menos mensajes y más goles, por favor.'],
  titulo: ['¡CAMPEONES! 🏆 No hay más que decir.', 'Llevo dos días sin dormir y no pienso empezar hoy.', 'Papá, esto va por ti. ¡Campeones!'],
};
export const WORLD: Record<ScoopId, { icon: string; text: string }> = {
  lider: { icon: '🥇', text: 'El {club} es el nuevo líder de {league}.' }, goleada: { icon: '💥', text: 'El {club} arrolla al {other}: {score}.' }, sorpresa: { icon: '😮', text: 'Sorpresa: el {club} tumba al {other} ({score}).' }, racha: { icon: '📈', text: 'El {club} suma {n} victorias seguidas.' },
  fichaje: { icon: '🔄', text: '{who} deja el {from} y firma por el {club}.' }, banquillo: { icon: '🪑', text: '{who} es el nuevo entrenador del {club}.' }, campeon: { icon: '🏆', text: 'El {club} gana {league}.' },
};
