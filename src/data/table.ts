import type { Answer, Move, Taste } from '../types/index.ts';

/** Lo que se oye en una mesa de negociación. Varias maneras de decir cada cosa, para que no suene a disco. */
export const OPEN_BUY = {
  compra: ['{who} no está en venta… salvo que nos hagáis cambiar de idea. Hablemos de {fee}.', 'Sé a qué vienes. {who} vale {fee}, y no me lo invento yo: lo dice el mercado.', 'Te seré franco: ayer ya llamaron otros por {who}. Empecemos en {fee}.'],
  cesion: ['¿Cedido? {who} necesita minutos, eso es verdad. Pero alguien tendrá que pagar la fiesta.', 'Una cesión… Siéntate. Depende de quién ponga el sueldo.'],
} as const;
export const OPEN_SELL = ['Iré al grano: queremos a {who}. Traigo {fee} y un bolígrafo.', 'Nuestro entrenador solo habla de {who}. Hemos llegado hasta {fee}.', 'Gracias por recibirnos. {who} encaja en lo que buscamos: {fee} y nos vamos todos contentos.'] as const;
export const OPEN_SELL_LOAN = ['Nos gustaría llevarnos a {who} hasta el verano. Jugaría cada semana.', 'Vosotros no lo usáis y a nosotros nos hace falta. ¿Nos dejáis a {who}?'] as const;
export const OPEN_AGENT = ['Los clubes ya se entienden. Ahora hablemos de mi jugador: {wage} por semana.', '{who} tiene ganas, pero las ganas no pagan una casa. Pedimos {wage} por semana.', 'Bonito despacho. Mi jugador quiere {wage} por semana y un proyecto serio.'] as const;

/** Cómo contestan a una oferta. */
export const REACT: Record<Exclude<Answer, 'trato'>, readonly string[]> = {
  cerca: ['Mmm… Nos falta un empujón. Uno pequeño.', 'Casi me levanto a darte la mano. Casi.', 'Estamos a un paso. No lo estropeemos por calderilla.'],
  sube: ['Vas por buen camino, pero esto no se firma así.', 'Con eso no puedo volver a mi club. Me echan.', 'Es una oferta seria. Todavía no es una buena oferta.'],
  lejos: ['¿Es una broma? Llevo dos horas de viaje.', 'Así no vamos a ninguna parte. Míralo otra vez.', 'Con ese papel ni siquiera llamo a mi presidente.'],
  insulto: ['Voy a hacer como que no he oído eso.', '¿Tú sabes de quién estamos hablando? Un respeto.'],
  fuera: ['Se acabó. Me has hecho perder la tarde.', 'Recojo mis cosas. No nos llames.'],
  'no-cede': ['¿Cederlo? Es de los que juegan siempre. O lo compras o no hay nada que hablar.', 'Ese no sale cedido. Si quieres hablar de una opción o de un traspaso, sigo aquí.'],
  'opcion-baja': ['¿Y por esa opción nos lo quitáis en verano? Ni hablar: súbela.', 'La cesión me vale. El precio de la opción, no.'],
};
export const DEAL: readonly string[] = ['Trato hecho. Dame esa mano.', 'Me duele, pero es justo. Trato hecho.', 'Eres duro. Me gusta. Firmamos.'];
/** La paciencia, como se ve en la cara. */
export const TEMPER = [[70, 'Cómodo'], [48, 'Atento'], [28, 'Se impacienta'], [12, 'Mira el reloj'], [0, 'A punto de levantarse']] as const;

export const ASKED: Record<Taste, string> = {
  contado: 'Si te soy sincero, tenemos pagos encima. El dinero de hoy nos vale mucho más que el de mañana.',
  futuro: 'Creemos que va a valer el doble. Danos un trozo de su próxima venta y seremos más flexibles.',
  prisa: 'El tiempo. Cuanto antes se cierre y se mueva, mejor para nosotros.',
  sueldo: 'Su sueldo nos ahoga. Quien nos lo quite de encima se gana mi cariño.',
};
/** Lo mismo, dicho por quien compra. */
export const ASKED_BUYER: Record<Taste, string> = {
  contado: 'No nos sobra caja. Si nos dejas pagar en varios años, podemos subir la cifra.', futuro: 'Lo de guardaros un porcentaje de su próxima venta no nos hace gracia. Mejor dinero ahora.',
  prisa: 'Lo necesitamos ya, este mismo mes. Si tiene que esperar al verano, pagamos menos.', sueldo: 'Con los sueldos vamos justos. Si es cedido, ayudadnos con el suyo.',
};
export const LIMIT = ['Entre tú y yo: alrededor de {fee} dejaría de discutir.', 'No debería decírtelo… por {fee} mi presidente firma.'] as const;
export const MOVE: Record<Exclude<Move, 'gusto' | 'limite'>, { say: string; ok: readonly string[]; bad: readonly string[] }> = {
  apretar: { say: 'Tengo a otros dos en la lista y un avión esperando. Decide tú.', ok: ['Está bien, está bien. Baja la voz: podemos mover un poco los números.', 'No me gusta que me aprieten… pero te escucho.'], bad: ['¿Me estás amenazando? Conmigo eso no funciona.', 'Pues coge ese avión. Yo no tengo prisa.'] },
  descanso: { say: '¿Un café? Llevamos demasiado rato mirando números.', ok: ['Con dos de azúcar. Se agradece.', 'Buena idea. Con el estómago lleno se firma mejor.'], bad: ['¿Otro café? Acabemos de una vez.'] },
  farol: { say: 'Lo siento. Así no puedo. Que tengáis buen día.', ok: ['Espera, espera… Siéntate. Hablemos otra vez de esos números.', 'Eh, no te vayas así. Algo podremos hacer.'], bad: ['Cierra la puerta al salir, por favor.', 'Suerte buscando a otro.'] },
};
/** Preguntas que te hacen. `fit`: qué respuesta ablanda, cuál ni fu ni fa y cuál molesta. */
export interface Quiz { ask: string; replies: readonly [label: string, fit: -1 | 0 | 1, back: string][] }
export const QUIZ_CLUB: readonly Quiz[] = [
  { ask: 'Antes de los números: ¿qué pensáis hacer con {who}?', replies: [['Construir el equipo a su alrededor', 1, 'Eso quería oír. Lo hemos criado nosotros.'], ['Que compita por el puesto', 0, 'Es lo justo. Sigamos.'], ['Eso es cosa mía', -1, 'Vaya. Empezamos bien.']] },
  { ask: 'Nuestra afición nos va a matar. ¿Qué les digo yo mañana?', replies: [['Que se va a un sitio donde lo van a cuidar', 1, 'Te robo la frase.'], ['Que el dinero hará mejor al equipo', 0, 'No les va a consolar, pero es verdad.'], ['Que se acostumbren', -1, 'Qué poca clase.']] },
  { ask: '¿Cuántos más tenéis en la lista? No quiero ser el segundo plato.', replies: [['Solo está {who}', 1, 'Entonces hablemos en serio.'], ['Alguno hay, no te miento', 0, 'Al menos eres honesto.'], ['Una docena, y más baratos', -1, 'Pues ve a verlos a ellos.']] },
];
export const QUIZ_BUYER: readonly Quiz[] = [
  { ask: 'Una cosa: ¿{who} está contento aquí?', replies: [['Encantado. Por eso no será barato', 1, 'Lo imaginaba. Habrá que esforzarse.'], ['Como todos: a ratos', 0, 'Entiendo.'], ['La verdad, quiere irse', -1, 'Ah. Entonces no hay prisa por subir la oferta.']] },
  { ask: 'Dicen que habéis tenido un mal mes. ¿Os hace falta vender?', replies: [['Dormimos muy tranquilos, gracias', 1, 'Tenía que intentarlo.'], ['Siempre viene bien un ingreso', 0, 'Claro, claro.'], ['Pues sí, nos vendría de perlas', -1, 'Es bueno saberlo…']] },
  { ask: '¿Lo pondrías tú en mi equipo, de inicio, mañana?', replies: [['Sin pensarlo. Y te lo haría ganar', 1, 'Eso vale dinero, sí.'], ['Depende del rival', 0, 'Respuesta de entrenador.'], ['Yo no lo pongo ni en el mío', -1, 'Gracias por la sinceridad. Tomo nota.']] },
];
export const QUIZ_AGENT: readonly Quiz[] = [
  { ask: '¿Qué papel va a tener? Y no me diga que «depende».', replies: [['Titular mientras rinda', 1, 'Eso es hablar claro.'], ['Lo que se gane cada semana', 0, 'Justo. Pero lo he oído muchas veces.'], ['De momento, banquillo', -1, 'Entonces habrá que pagarle la paciencia.']] },
  { ask: 'Tiene otra oferta en la mesa. ¿Por qué aquí?', replies: [['Porque aquí va a crecer', 1, 'Él dice lo mismo. No se lo cuente.'], ['Porque pagamos a tiempo', 0, 'No es poca cosa, créame.'], ['Si quiere la otra, que la coja', -1, 'Cuidado, que se lo digo.']] },
  { ask: 'Su familia pregunta por la ciudad. ¿Se vive bien?', replies: [['Mi gente les ayudará con todo', 1, 'Su madre lo va a adorar.'], ['Hay buenos restaurantes', 0, 'Con eso me conformo yo.'], ['Viene a jugar, no de vacaciones', -1, 'Anotado. No se lo diré a su madre.']] },
];
export const SIGNED_LATE = ['Firmado. Terminará el curso donde está y el verano que viene será nuestro.', 'Tinta seca. Hasta el verano sigue siendo suyo; después, nuestro.'] as const;
export const SIGNED_WINTER = ['Firmado. Se despide allí con calma: en el mercado de invierno cruza la puerta.', 'Tinta seca. En cuanto abra el mercado de invierno, es nuestro.'] as const;
export const SOLD_WINTER = ['{who} juega contigo hasta que abra el mercado de invierno. Después, hace las maletas.'] as const;
export const SIGNED_NOW = ['Firmado. Mañana ya se entrena con el grupo.', 'Tinta seca. Que alguien le prepare una taquilla.'] as const;
export const HAPPY = ['Tenía ganas de esto. Dígame a qué hora se entrena.', 'No se va a arrepentir, míster.', 'Llevo semanas mirando sus partidos. Estoy listo.'] as const;
export const SOLD_NOW = ['{who} vacía hoy su taquilla. El dinero entra en caja.', 'Un apretón de manos y {who} ya no es tuyo.'] as const;
export const SOLD_LATE = ['Acaba el curso contigo. Después, {who} hace las maletas.'] as const;
/** Suena el teléfono: preguntan por uno de los tuyos. */
export const INTEREST = [
  { at: 'despacho', by: 'director', say: 'Míster, los del {club} están abajo. Vienen por {who}. ¿Les digo que suban?' },
  { at: 'campo', by: 'ayudante', say: 'Ha venido un hombre con traje y zapatos poco aptos para el césped. Es del {club}, y pregunta por {who}.' },
  { at: 'pasillo', by: 'director', say: 'Tengo al {club} al teléfono desde hace diez minutos. Quieren a {who}. ¿Los recibes?' },
] as const;
