import type { Effect } from '../config/press.ts';
import type { Choice, DramaEffects } from '../types/index.ts';
import { choices } from './episode-kit.ts';

/** Respuestas de escenas que se repiten cada curso: varias tandas, para no contestar siempre lo mismo. */
type Sets<E> = readonly (readonly Choice<E>[])[];
const me = (...sets: (readonly [string, DramaEffects])[][]): Sets<DramaEffects> => sets.map((x) => choices(x));
const boss = (...sets: (readonly [string, Effect])[][]): Sets<Effect> => sets.map((x) => choices(x));

export const MY_CHOICES = {
  pre: me([['Veinte, si hacen falta|Las das. El entrenador finge que no cuenta. Cuenta.', { coach: 4, learn: { stamina: 0.4 }, energy: -4 }], ['¿Y si lo jugamos en un rondo?|Lo pierde el entrenador. Corréis igual, pero riendo.', { dressingRoom: 5, coach: -1 }]],
    [['Yo llevo al grupo|Nadie se descuelga. Ni el que fingía una lesión.', { dressingRoom: 4, charisma: 1, energy: -3 }], ['Quedarte con los nuevos|Al final de la mañana ya tienen mote. Buena señal.', { dressingRoom: 6 }]],
    [['Este año va en serio|Te mira un segundo de más. Te ha creído.', { coach: 5 }], ['Firmar en la valla antes de empezar|Llegas tarde a la fila. La valla te adora.', { fans: 6, coach: -2 }]]),
  bien: me([['El mérito es de todos|Lo repiten en la radio. En el vestuario te hacen una reverencia de broma.', { dressingRoom: 5, press: 2 }], ['Y el que viene, más|La grada se guarda la frase para agosto.', { fans: 6 }]],
    [['Invitar a todo el equipo a cenar|Veintitrés postres. Un solo responsable.', { dressingRoom: 7, money: -0.5 }], ['Descansar de verdad|Dos semanas sin mirar un balón. Casi dos.', { energy: 10, morale: 3 }]]),
  normal: me([['Lo sé. Vuelvo en julio a buscarlo|Vuelves tres días antes que nadie. Ya había luz en su despacho.', { coach: 5, energy: -3 }], ['¿Y qué me falta?|Te da una lista. Corta y dura. La pegas en la nevera.', { learn: { positioning: 0.5 }, coach: 2 }]],
    [['Necesito jugar más|No dice que no. Lo apunta.', { coach: -1, charisma: 2, morale: 3 }], ['Yo estoy contento|Arquea una ceja. «Ese es el problema».', { morale: 5, coach: -3 }]]),
  mal: me([['Nada de playa: a trabajar|Un verano de cuestas. Nadie lo sabe. En agosto, todos lo ven.', { learn: { stamina: 0.6 }, morale: -3 }], ['A la playa, entonces|Vuelves moreno y con ganas. Hacía falta.', { morale: 9 }]],
    [['Pedir perdón a la grada|Silencio. Luego, un aplauso suelto. Luego, muchos.', { fans: 7, morale: -2 }], ['Hablar con el entrenador|Os contáis las verdades. Salís los dos más ligeros.', { coach: 6 }]]),
  lesion: me([['Hacerlo todo al pie de la letra|El médico enmarca tu ficha. Nunca le había pasado.', { morale: 3, energy: 6 }], ['Seguir yendo al vestuario|Te ponen una silla. La llaman «el trono».', { dressingRoom: 6 }]],
    [['Aprovechar para ver partidos|Cuarenta partidos en un mes. Empiezas a ver huecos en la sopa.', { learn: { vision: 0.6 } }], ['Estar con los tuyos|Hacía años que no desayunabais todos juntos.', { innerCircle: 7, morale: 3 }]]),
  alta: me([['¿Ahora? Ahora mismo juego|«Ahora te duchas», dice el médico. Pero sonríe.', { morale: 6 }], ['Dar las gracias al médico|Nadie lo hace nunca. Se queda sin palabras y sin vendas.', { morale: 3, dressingRoom: 3, energy: 4 }]]),
  final: me([['Tocarla al pasar|Está helada. Alguien grita «¡gafe!». Alguien más la toca también.', { morale: 8, fans: 2 }], ['Pasar sin mirarla|«Luego», piensas. Luego.', { morale: 4, form: 0.05 }], ['Decirle algo al más joven|«Mírame a mí, no a la copa». Deja de temblar.', { dressingRoom: 6, charisma: 1 }]]),
  convocatoria: me([['Saludar a todas las ventanas|Tardas una hora en cruzar la calle. La mejor hora del año.', { fans: 5, innerCircle: 4 }], ['Jugar un rato antes de irte|Pierdes contra los de diez años. Lo anuncian por el barrio.', { morale: 8, energy: -3 }]]),
  renovacion: me([['Salir a saludarlos|Acabas cantando tu propia canción. Te sabías la letra demasiado bien.', { fans: 7 }], ['Preguntar por el equipo|El presidente apunta dos cosas. Una la cumple.', { board: 4, dressingRoom: 3 }]]),
  cruce: me([['Los favoritos son ellos|Mañana ese titular ya es suyo. Que lo carguen.', { dressingRoom: 4, press: 2 }], ['Vamos a pasar nosotros|La grada lo pinta en una pancarta.', { fans: 5, press: 2, morale: -1 }]],
    [['Hay que ir partido a partido|Nadie apunta nada. El entrenador te lo agradece.', { coach: 4 }], ['Quería que nos tocaran ellos|Alguien enfoca a los otros. No les ha hecho gracia.', { fans: 6, press: 3, coach: -2 }]]),
  traspaso: me([['Un saludo para los que dejo atrás|La despedida se comparte más que la firma.', { reputation: 2, fans: 2 }], ['¿Cuándo entrenamos?|«Mañana a las nueve». Llegas a las ocho.', { coach: 5 }]]),
} satisfies Record<string, Sets<DramaEffects>>;

export const DT_CHOICES = {
  pre: boss([['Otra vez la cuesta. Dos veces|Nadie habla en la ducha. En octubre te lo agradecerán.', { legs: -4, known: 8 }], ['Hoy, balón. La cuesta, mañana|Se oye un «¡vamos!» que llega al aparcamiento.', { team: 6 }]],
    [['Yo subo con vosotros|Llegas el último. Te esperan arriba aplaudiendo.', { team: 7, legs: -2 }], ['Empezamos por la pizarra|Dos horas de flechas. Al final las dibujan ellos.', { known: 10, team: -1 }]],
    [['Puertas abiertas: que venga la gente|Trescientos niños y ningún cono en su sitio.', { fans: 6, known: -2 }], ['Trabajo a puerta cerrada|El presidente asoma la cabeza. Le gusta lo que ve.', { board: 4, known: 4, fans: -2 }]]),
  bien: boss([['El mérito es de los que corren|Mañana lo leerán ellos. Conviene.', { team: 6 }], ['Entonces, hablemos de fichajes|Se atraganta con el vino. Pero lo apunta.', { board: 2, pot: 0.5 }]],
    [['Brindo por la grada|El camarero lo cuenta. Al día siguiente lo sabe la ciudad.', { fans: 6 }], ['Y por usted, que aguantó|Se le humedecen los ojos. Dice que es la cebolla.', { board: 6 }]]),
  normal: boss([['El año que viene, cohetes|Encarga los cohetes. Literalmente.', { board: 4, fans: 2 }], ['Cumplimos con lo que había|«Es verdad», dice. Y mira la factura de la luz.', { team: 4, board: -1 }]],
    [['Necesito más para llegar más lejos|Suspira. Abre un cajón. Algo había.', { pot: 0.5, board: -2 }], ['Con los chicos de abajo llegaremos|La cantera amanece con luz hasta tarde.', { fans: 4, team: 2 }]]),
  mal: boss([['Lo sé. No he dormido pensando en ellas|Te sirve un café. Es la primera vez.', { board: 5 }], ['Hemos sufrido, pero seguimos juntos|El vestuario lo oye a través de la puerta.', { team: 6, board: -1 }]],
    [['La culpa es mía|No esperaba oírlo. Guarda los papeles que traía.', { board: 6, team: 3, fame: -0.5 }], ['Traigo un plan|Doce páginas. Se las lee las doce.', { board: 4, known: 4 }]]),
  ultimatum: boss([['Con esos me basta|Lo dices mirando al director. Él mira al suelo.', { board: 2, team: 2 }], ['Contárselo al vestuario|Nadie habla. Ese día nadie falta a un solo cruce.', { team: 8 }], ['Que se entere la grada|Mañana llenarán el fondo. El presidente aprieta la mandíbula.', { fans: 8, board: -3 }]]),
  cruce: boss([['Los favoritos son ellos|Mañana ese titular ya es suyo.', { team: 4 }], ['Vamos a por ellos|La grada lo borda en una bufanda.', { fans: 5, board: -1 }]],
    [['Ya los tenemos estudiados|Mentira. Esa noche, sí.', { known: 5, legs: -1 }], ['Quería que nos tocaran ellos|El otro banquillo toma nota. El tuyo sonríe.', { fans: 5, team: 2, board: -2 }]]),
  obras: boss([['Que corte la cinta un niño|La corta torcida. Es la mejor foto del año.', { fans: 5 }], ['Gracias, presidente|Se sujeta la corbata, orgulloso.', { board: 4 }]]),
  baja: boss([['Gracias por todo. Te ayudo a buscar equipo|Le encuentras uno en dos días. El vestuario se entera.', { team: 5 }], ['Es fútbol|Recoge solo. Alguien le lleva la bolsa hasta el coche.', { team: -2, board: 2 }]]),
} satisfies Record<string, Sets<Effect>>;
