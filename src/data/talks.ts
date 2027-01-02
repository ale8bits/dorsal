import { AT_THE_BACK, MY_GOAL } from './match-questions-loss.ts';
import { MATCH_ROWS } from './match-questions.ts';
import { TALKS_MORE } from './talks-more.ts';
import type { Talk, TalkKind, TalkTone, Temper } from '../types/index.ts';

type Row = [text: string, options: [TalkTone, string][], extra?: Partial<Talk>];
const rows = (kind: TalkKind, list: Row[], tag = ''): Talk[] => list.map(([text, options, extra], i) => ({ id: `${kind}-${tag}${i}`, kind, text, options: options.map(([tone, label]) => ({ tone, label })), ...extra }));

const plan = (id: string, who: string, text: string, options: Talk['options']): Talk => ({ id, kind: 'familia', who, text, options });

const street = (id: string, who: string, text: string, options: Talk['options'], when?: NonNullable<Talk['when']>): Talk => ({ id, kind: 'plaza', who, text, options, ...(when ? { when } : {}) });
/** Las preguntas de después del partido: las mismas que oye un entrenador, y las de quien marcó o defiende. */
const after = (when: NonNullable<Talk['after']>, rows: readonly string[]): Talk[] => rows.map((row, i) => { const [text, humilde, ambicioso, broma] = row.split('|') as [string, string, string, string]; return { id: `tras-${when}-${i}`, kind: 'prensa', text, after: when, options: [{ tone: 'humilde', label: humilde }, { tone: 'ambicioso', label: ambicioso }, { tone: 'broma', label: broma }] }; });
export const TALKS: Talk[] = [
  ...Object.entries(MATCH_ROWS).flatMap(([id, rows]) => after(id as NonNullable<Talk['after']>, rows)), ...after('mio', MY_GOAL),
  ...Object.entries(AT_THE_BACK).flatMap(([id, rows]) => after(`atras-${id}` as NonNullable<Talk['after']>, rows)),
  ...TALKS_MORE,
  ...rows('hablar-dt', [
    ['¿Querías verme? Tengo cinco minutos antes del vídeo.', [['ambicioso', 'Quiero jugar más. Estoy listo.'], ['humilde', '¿Qué tengo que mejorar para ayudar más?'], ['tactico', 'He visto cómo presiona el próximo rival. Creo que puedo hacer daño ahí.'], ['broma', 'Venía a pedirle el puesto, míster. El suyo.']]],
    ['En el último entrenamiento te noté lejos del grupo. ¿Qué pasó?', [['humilde', 'Tiene razón, no fue mi mejor día. No se repite.'], ['excusa', 'El césped estaba fatal y dormí poco.'], ['ambicioso', 'Me guardo para el partido. Ahí me va a ver.'], ['tactico', 'No entendí mi posición en la salida de balón. ¿La repasamos?']]],
    ['Estoy pensando en cambiarte un poco el sitio en el campo.', [['tactico', 'Si me explica los movimientos, me adapto.'], ['ambicioso', 'Donde más cerca esté de decidir, mejor.'], ['humilde', 'Donde haga falta, míster.'], ['excusa', 'Ahí no rindo, siempre me lo dicen.']]],
    ['Necesito gente que tire del carro. ¿Puedo contar contigo?', [['ambicioso', 'Deme el balón en los momentos difíciles.'], ['humilde', 'Voy a correr por el que tengo al lado.'], ['broma', 'Mientras el carro tenga aire acondicionado…'], ['tactico', 'Si ajustamos la presión, el equipo entero tira.']]],
    ['Hay quien dice que no aprovechas tus minutos.', [['humilde', 'Lo acepto. Se lo voy a demostrar trabajando.'], ['excusa', 'Con tan pocos minutos nadie rinde.'], ['ambicioso', 'Póngame de inicio y se callan todos.'], ['broma', 'Es que los cuento muy despacio, míster.']], { when: 'poco' }],
    ['Buena victoria. ¿Qué has sacado en claro del partido?', [['tactico', 'Que cuando juntamos líneas no nos hacen daño.'], ['ambicioso', 'Que podemos ganar a cualquiera.'], ['humilde', 'Que el grupo estuvo enorme.'], ['broma', 'Que la ducha del estadio no tiene agua caliente.']], { when: 'victoria' }],
    ['La derrota me ha dejado sin dormir. ¿Y a ti?', [['humilde', 'También. Vi mis errores dos veces.'], ['excusa', 'El árbitro nos mató.'], ['tactico', 'Nos ganaron la espalda del lateral. Hay que cerrar ahí.'], ['ambicioso', 'Quiero el siguiente partido ya.']], { when: 'derrota' }],
    ['Con ese gol todos te van a mirar. ¿Cómo lo llevas?', [['humilde', 'Fue del equipo; yo solo la empujé.'], ['ambicioso', 'Acostúmbrese, vendrán más.'], ['tactico', 'El hueco salía siempre en el mismo sitio. Lo buscaré otra vez.'], ['broma', 'Ya he pedido una estatua pequeña, nada exagerado.']], { when: 'gol' }],
  ]),
  ...rows('vestuario', [
    ['Estoy seco, no meto una ni al arcoíris. Ya no sé qué hacer.', [['humilde', 'A mí me pasó. Quédate conmigo después y tiramos juntos.'], ['ambicioso', 'Deja de pensar y pide el balón. El gol llega.'], ['broma', 'Tranquilo, el arcoíris tampoco tenía portero.'], ['tactico', 'Entras un segundo antes. Espera al primer palo.']]],
    ['¿Has visto quién ha puesto la música hoy? Es insoportable.', [['broma', 'Mañana llevo yo la playlist. Prepárate para sufrir de verdad.'], ['humilde', 'Que elija cada uno un día y en paz.'], ['ambicioso', 'Quien marque el finde, elige la música.'], ['excusa', 'A mí no me metas, yo acabo de llegar.']]],
    ['El otro día no me la pasaste estando solo.', [['humilde', 'Culpa mía, no te vi. La próxima es tuya.'], ['excusa', 'Me tapaban, ¿qué querías que hiciera?'], ['tactico', 'Si arrancas por fuera te veo antes.'], ['ambicioso', 'Tenía el gol en la bota. Lo volvería a intentar.']]],
    ['Los nuevos no se integran. Comen siempre aparte.', [['humilde', 'Hoy me siento yo con ellos.'], ['broma', 'Les hacemos cantar encima de la mesa y listo.'], ['ambicioso', 'Que se integren ganando partidos.'], ['tactico', 'En el rondo los pongo en mi grupo, así hablamos.']]],
    ['¿Tú crees que vamos a algo este año?', [['ambicioso', 'Vamos a por todo. Díselo a los demás.'], ['tactico', 'Si cuidamos los partidos de casa, sí.'], ['humilde', 'Partido a partido, pero todos juntos.'], ['excusa', 'Con esta plantilla, difícil.']]],
    ['Se comenta que te van a dar más galones. ¿Es verdad?', [['humilde', 'Los galones son del que más corre.'], ['ambicioso', 'Si me los dan, los llevo.'], ['broma', '¿Galones? Yo pedí litros.'], ['excusa', 'Yo no he dicho nada, será la prensa.']]],
    ['Vaya cara lleváis todos desde la derrota.', [['ambicioso', 'El próximo lo ganamos. Cabeza arriba.'], ['humilde', 'Invito a cenar, y hoy no se habla de fútbol.'], ['broma', 'La mía es así de serie.'], ['tactico', 'Vemos el vídeo entre nosotros y lo arreglamos.']], { when: 'derrota' }],
    ['¡Menudo partido hicimos! ¿Lo celebramos?', [['broma', 'Yo pongo el karaoke; tú, los tapones.'], ['humilde', 'Sí, y que vengan también los que no jugaron.'], ['ambicioso', 'Celebramos cuando haya copa.'], ['tactico', 'Un rato, que el miércoles toca correr.']], { when: 'victoria' }],
  ]),
  ...rows('prensa', [
    ['¿Se ve usted como la estrella de este equipo?', [['humilde', 'Aquí la estrella es el escudo.'], ['ambicioso', 'Quiero ser el mejor, no lo escondo.'], ['broma', 'De noche brillo un poco, sí.'], ['excusa', 'Siguiente pregunta, por favor.']]],
    ['Se habla de clubes interesados en ficharle.', [['humilde', 'Mi cabeza está aquí.'], ['ambicioso', 'Es normal que se fijen en mí.'], ['broma', 'Mi madre también está interesada en que recoja el cuarto.'], ['excusa', 'De eso habla mi agente.']]],
    ['¿Qué opina de las críticas al entrenador?', [['humilde', 'Es el mejor que podemos tener.'], ['tactico', 'La idea es buena; nos falta ajustar la salida.'], ['ambicioso', 'Con más valentía ganaríamos más.'], ['excusa', 'Yo ahí no entro.']]],
    ['¿Cómo se prepara para el próximo partido?', [['tactico', 'Estudiando dónde dejan espacio.'], ['ambicioso', 'Pensando en ganar por goleada.'], ['humilde', 'Entrenando como todos mis compañeros.'], ['broma', 'Con siesta, mucha siesta.']]],
    ['La afición le pide más compromiso.', [['humilde', 'Tienen razón en exigir. Daré más.'], ['ambicioso', 'Que miren mis números.'], ['broma', 'Me he comprometido hasta con el utillero.'], ['excusa', 'No leo lo que se dice por ahí.']]],
    ['¿A quién dedica el gol?', [['humilde', 'A los que me dieron el pase y a mi gente.'], ['ambicioso', 'A los que dudaban de mí.'], ['broma', 'Al poste, por apartarse.'], ['tactico', 'Al cuerpo técnico: la jugada estaba ensayada.']], { when: 'gol' }],
    ['¿Qué ha fallado en la derrota?', [['humilde', 'Yo el primero. Hay que mejorar.'], ['tactico', 'Nos partieron en dos en el centro del campo.'], ['excusa', 'El árbitro. Lo vio todo el mundo.'], ['ambicioso', 'Nada que no arreglemos el domingo.']], { when: 'derrota' }],
    ['Triunfo importante. ¿Son candidatos al título?', [['ambicioso', 'Claro que sí. Salimos a por él.'], ['humilde', 'Queda muchísimo, vamos poco a poco.'], ['broma', 'Candidatos a llegar tarde al autobús, seguro.'], ['tactico', 'Defendiendo así, cualquiera puede serlo.']], { when: 'victoria' }],
    ['Apenas ha jugado. ¿Está molesto?', [['humilde', 'Respeto al que juega y espero mi turno.'], ['ambicioso', 'Molesto no: con hambre.'], ['excusa', 'Pregúntele al entrenador.'], ['broma', 'El banquillo es comodísimo, pero ya me lo sé.']], { when: 'poco' }],
  ]),
  ...rows('hablar-dt', [
    ['Desde el banquillo no se te oye. Un portero habla, ¿qué pasa?', [['humilde', 'Tiene razón. Mañana me oyen hasta en la grada.'], ['tactico', 'Si adelantamos la línea dos pasos, los ordeno mejor.'], ['ambicioso', 'Cuando paro, hablo menos.'], ['broma', 'Me guardo la voz para los penaltis.']], { when: 'portero' }],
    ['Cero goles en contra. ¿De quién es el mérito?', [['humilde', 'De los que corrieron delante de mí.'], ['ambicioso', 'De la mejor defensa de la liga, y estoy en ella.'], ['tactico', 'Cerramos por dentro y los mandamos fuera.'], ['broma', 'Del poste, que hoy vino a trabajar.']], { when: 'cero' }],
    ['El delantero del domingo es rápido. ¿Cómo lo paramos?', [['tactico', 'Dándole la banda y quitándole el centro.'], ['ambicioso', 'Déjemelo a mí.'], ['humilde', 'Entre dos, y ayudándonos.'], ['excusa', 'Si me ayudan los de arriba…']], { when: 'defensa' }],
  ], 'p'),
  ...rows('vestuario', [
    ['¿Cuándo salgo yo y cuándo sales tú? El domingo casi chocamos.', [['tactico', 'Si grito «mía», te apartas. Si no, es tuya.'], ['humilde', 'Culpa mía, dudé. Esta semana lo ensayamos.'], ['broma', 'Quien llegue segundo paga la cena.'], ['ambicioso', 'En el área mando yo.']], { when: 'portero' }],
  ], 'p'),
  ...rows('prensa', [
    ['Ese gol le entró cerca. ¿Fue error suyo?', [['humilde', 'Sí, puedo hacer más. Ya lo he visto diez veces.'], ['tactico', 'Tapaba el otro palo; tiró bien.'], ['excusa', 'Me desvió la vista el sol.'], ['ambicioso', 'Mañana pararé tres iguales.']], { when: 'encajado' }],
    ['Portería a cero. ¿Su secreto?', [['humilde', 'Los diez de delante.'], ['ambicioso', 'Trabajo y un poco de talento.'], ['broma', 'Los guantes de mi abuelo.'], ['tactico', 'Estudiar dónde tira cada uno.']], { when: 'cero' }],
  ], 'p'),
  plan('f-madre', 'Tu madre', 'Hace semanas que no vienes a comer. ¿Este domingo?', [
    { tone: 'humilde', label: 'Voy, y cocino yo', effects: { innerCircle: 9, morale: 6, energy: -3 }, reply: 'Se quema el arroz y os reís toda la tarde.' },
    { tone: 'ambicioso', label: 'Mejor venid vosotros a mi casa', effects: { innerCircle: 6, morale: 4 }, reply: 'Traen comida para un mes.' },
    { tone: 'excusa', label: 'Imposible, tengo sesión extra', effects: { innerCircle: -6, form: 0.08 }, reply: '«Ya será otro día.» Se le nota en la voz.' }]),
  plan('f-amigo', 'Un amigo del barrio', '¡Hay partidito en la cancha de siempre! ¿Te vienes?', [
    { tone: 'ambicioso', label: 'Juego un rato con vosotros', effects: { innerCircle: 8, morale: 8, energy: -9 }, reply: 'Pierdes 5–4 contra un chaval de doce años. Te encanta.' },
    { tone: 'humilde', label: 'Voy a animar, sin jugar', effects: { innerCircle: 6, morale: 5 }, reply: 'Firmas camisetas hasta que se va la luz.' },
    { tone: 'excusa', label: 'Hoy no puedo', effects: { innerCircle: -4, energy: 6 }, reply: 'Descansas, pero el móvil no para de sonar con las fotos.' }]),
  plan('f-hermana', 'Tu hermana', 'Mañana tengo la final del cole. ¿Vas a estar?', [
    { tone: 'humilde', label: 'En primera fila', effects: { innerCircle: 10, morale: 5, energy: -4 }, reply: 'Marca y te señala a ti.' },
    { tone: 'broma', label: 'Le mando un vídeo con todo el equipo', effects: { innerCircle: 5, dressingRoom: 2, morale: 3 }, reply: 'Lo enseña a toda la clase.' },
    { tone: 'excusa', label: 'No llego, lo siento', effects: { innerCircle: -8, morale: -3 }, reply: '«Vale.» Solo eso.' }]),
  plan('f-abuelo', 'Tu abuelo', 'En mis tiempos se jugaba con botas de clavos. ¿Te cuento?', [
    { tone: 'humilde', label: 'Cuéntamelo todo', effects: { innerCircle: 7, morale: 6, training: 1 }, reply: 'Entre batallitas suelta un truco de colocación que funciona.' },
    { tone: 'broma', label: '¿Clavos? ¿Y casco también?', effects: { innerCircle: 6, morale: 7 }, reply: 'Se ríe hasta toser.' },
    { tone: 'excusa', label: 'Otro día, abuelo', effects: { innerCircle: -5, energy: 4 }, reply: 'Vuelve a su periódico.' }]),
  plan('f-regalo', 'Tu padre', 'La furgoneta ha dicho basta. No pasa nada, iré en autobús.', [
    { tone: 'ambicioso', label: 'Te compro una nueva', effects: { innerCircle: 14, morale: 6, money: -3 }, reply: 'No dice nada. Te abraza muy fuerte.' },
    { tone: 'humilde', label: 'Pago yo la reparación', effects: { innerCircle: 8, morale: 3, money: -1 }, reply: 'Arranca a la tercera, pero arranca.' },
    { tone: 'excusa', label: 'El autobús va muy bien', effects: { innerCircle: -7 }, reply: 'Asiente despacio y cambia de tema.' }]),
  // La plaza: de juvenil, quien te para es la gente del barrio.
  street('pl-kiosko', 'La del quiosco', '¡Que sales en la hoja del barrio! Tres líneas, pero te la he guardado. ¿La firmas para mi nieto?', [
    { tone: 'humilde', label: 'Claro. ¿Cómo se llama?', effects: { fans: 4, charisma: 1 }, reply: 'La pega en el escaparate. Se ve desde la parada del autobús.' },
    { tone: 'broma', label: 'Guárdala, que valdrá una fortuna', effects: { charisma: 2, fans: 2 }, reply: 'Se ríe tanto que te regala un chicle.' },
    { tone: 'ambicioso', label: 'La próxima será la portada', effects: { fans: 3, morale: 2 }, reply: '«Pues date prisa, que me jubilo en junio».' }]),
  street('pl-ninos', 'Los pequeños de la plaza', '¡Nos falta uno! ¿Juegas? Cinco minutitos y ya.', [
    { tone: 'humilde', label: 'Cinco, y me pongo de portero', effects: { fans: 5, energy: -3 }, reply: 'Fueron cuarenta. Te metieron nueve y lo contaron en todo el colegio.' },
    { tone: 'ambicioso', label: 'Yo solo contra todos', effects: { fans: 3, charisma: 2, energy: -4 }, reply: 'Perdiste. Nadie en la plaza lo va a olvidar.' },
    { tone: 'excusa', label: 'Hoy no, mañana hay partido', effects: { energy: 2, fans: -1 }, reply: 'Se quedan mirando cómo te vas. Luego ponen una mochila de poste.' }]),
  street('pl-bar', 'El dueño del bar', 'Aquí se discute si eres bueno o es que los demás son muy malos. ¿Tú qué dices?', [
    { tone: 'humilde', label: 'Que me queda mucho por aprender', effects: { fans: 4, morale: 1 }, reply: 'La barra asiente. Alguien paga una ronda a tu salud.' },
    { tone: 'broma', label: 'Un poco de las dos', effects: { charisma: 2, fans: 3 }, reply: 'Carcajada general. Tu foto acaba junto a la máquina de café.' },
    { tone: 'ambicioso', label: 'Pregúntamelo en Primera', effects: { charisma: 1, fans: 2, morale: 2 }, reply: 'Lo apuntan en una servilleta con la fecha.' }]),
  street('pl-ojeador', 'Un señor con libreta', 'Llevo tres sábados viéndote. No digo de qué club vengo. ¿Por qué juegas tú?', [
    { tone: 'humilde', label: 'Porque es lo que más me gusta', effects: { fans: 1, morale: 3 }, reply: 'Escribe una línea entera y cierra la libreta.' },
    { tone: 'tactico', label: 'Me gusta entender el partido', effects: { coach: 2, charisma: 1 }, reply: 'Levanta las cejas. Te pregunta por la presión del domingo.' },
    { tone: 'ambicioso', label: 'Para llegar a lo más alto', effects: { charisma: 2, fans: 2 }, reply: '«Eso lo dicen todos». Pero lo apunta.' }]),
  street('pl-profe', 'Tu profe de Lengua', 'Muy bonito lo del sábado, me han dicho. El comentario de texto, en cambio, sigo esperándolo.', [
    { tone: 'humilde', label: 'Mañana lo tiene, de verdad', effects: { innerCircle: 3, morale: 1 }, reply: 'Lo entregaste. Un siete. En casa lo celebraron más que el gol.' },
    { tone: 'broma', label: '¿Vale un comentario del partido?', effects: { charisma: 2, fans: 1 }, reply: 'Contra todo pronóstico, dice que sí. Dos caras, mínimo.' },
    { tone: 'excusa', label: 'Es que entre entrenamientos…', effects: { energy: 2, innerCircle: -2 }, reply: 'Llama a tu casa esa misma tarde.' }]),
  street('pl-veterano', 'Alguien que jugó en el club', 'Yo llevé ese mismo número. La rodilla dijo basta a los veinte. ¿Te cuidas?', [
    { tone: 'humilde', label: '¿Qué harías distinto?', effects: { fans: 2, morale: 2, energy: 2 }, reply: '«Estirar y dormir». Lo dice como quien da la clave de una caja fuerte.' },
    { tone: 'tactico', label: 'Caliento siempre antes de jugar', effects: { energy: 3, coach: 1 }, reply: 'Te enseña dos ejercicios contra el banco de la plaza.' },
    { tone: 'broma', label: 'Duermo de sobra, sobre todo en clase', effects: { charisma: 2, fans: 1 }, reply: 'Se ríe con la rodilla estirada.' }]),
  street('pl-derrota', 'Quien barre la plaza', 'Lo de este fin de semana, mal. Pero os vi correr hasta el final.', [
    { tone: 'humilde', label: 'Gracias por venir a vernos', effects: { fans: 4, morale: 2 }, reply: '«Voy siempre. Me pilla de paso», miente.' },
    { tone: 'ambicioso', label: 'La siguiente la ganamos', effects: { fans: 3, morale: 1 }, reply: 'Choca la escoba contra el suelo, como si fuera un trato.' },
    { tone: 'broma', label: 'Correr detrás del balón también cuenta', effects: { charisma: 2, fans: 1 }, reply: 'Se apoya en la escoba para reírse mejor.' }], 'derrota'),
  street('pl-gol', 'La panadería de la esquina', '¡Se oyó tu gol desde el horno! Toma, esta barra es para tu casa.', [
    { tone: 'humilde', label: 'Muchas gracias, de verdad', effects: { fans: 3, innerCircle: 2 }, reply: 'No llegó entera a casa.' },
    { tone: 'broma', label: '¿Y si meto dos?', effects: { charisma: 2, fans: 2 }, reply: '«Dos goles, bollo». Ya hay tarifa.' },
    { tone: 'ambicioso', label: 'Ve encendiendo el horno del domingo', effects: { fans: 3, morale: 2 }, reply: 'Apunta tu nombre en el saco de harina.' }], 'gol'),
];

export const TEMPER_TEXT: Record<Temper, { name: string; hint: string }> = {
  exigente: { name: 'Exigente', hint: 'Valora el trabajo y la humildad. No soporta excusas ni bromas.' },
  cercano: { name: 'Cercano', hint: 'Le gusta la gente sencilla y con humor. La frialdad táctica le aburre.' },
  estratega: { name: 'Estratega', hint: 'Le conquistan las ideas de juego. Los egos, poco.' },
  orgulloso: { name: 'Orgulloso', hint: 'Respeta a quien tiene ambición. Demasiada modestia le parece debilidad.' },
};
/** Reacciones de peor a mejor. */
export const REACTIONS: [string[], string[], string[]] = [
  ['Frunce el ceño y mira el reloj.', 'Se hace un silencio incómodo.', '«Esperaba otra cosa de ti.»'],
  ['Asiente sin mucho entusiasmo.', '«Bueno, ya veremos.»', 'Se encoge de hombros.'],
  ['Sonríe y te da una palmada en la espalda.', '«Eso es justo lo que quería oír.»', 'Se le ilumina la cara.'],
];
export const PRESS_REACTIONS: Record<TalkTone, string> = {
  humilde: 'Titular correcto. En el vestuario gusta leerlo.', ambicioso: 'La grada lo comparte; el míster levanta una ceja.', tactico: 'Los periodistas toman nota: sabes de lo que hablas.',
  broma: 'Risas en la sala. Mañana serás un meme, de los buenos.', excusa: 'Murmullos. La sala esperaba una respuesta.',
};
