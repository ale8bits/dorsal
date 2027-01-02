import type { Cue, EventId, SceneReply, Script, SetId, Tone } from '../types/index.ts';

/** Guiones del Modo Mánager. Voces: yo, presi, director, capi, joven, prensa1, prensa2, hincha, ayudante, él (el jugador del que se habla). */
export const HELLO_ASK: readonly SceneReply[] = [
  { id: 'calma', label: 'Trabajo y paciencia', hint: 'Tranquiliza a la directiva' }, { id: 'ambicion', label: 'He venido a ganar', hint: 'Ilusiona a la grada' }, { id: 'pulla', label: 'Preguntad menos y mirad más', hint: 'Da que hablar' },
];
export const HELLO_SAY: Record<Tone, string> = {
  calma: 'No prometo milagros. Prometo que este equipo va a trabajar cada día y que se va a notar.',
  ambicion: 'No he venido a ver qué pasa. He venido a ganar, y quiero que el estadio lo crea desde hoy.',
  pulla: 'Lleváis semanas decidiendo quién soy sin haberme visto entrenar. Venid el domingo y luego hablamos.',
};
export const HELLO_BACK: Record<Tone, string> = {
  calma: 'Bolígrafos que se mueven despacio. Al fondo, el presidente asiente.', ambicion: 'Se oye un murmullo. Ese es el titular de mañana.', pulla: 'Silencio de un segundo. Después, todos escriben a la vez.',
};
export const TALK_ASK: readonly SceneReply[] = [
  { id: 'calma', label: 'Quiero conoceros', hint: 'El vestuario lo agradece' }, { id: 'ambicion', label: 'Aquí juega quien corre', hint: 'Exigencia para todos' }, { id: 'pulla', label: 'Se acabaron las excusas', hint: 'Duele, pero aprenden antes' },
];
export const TALK_SAY: Record<Tone, string> = {
  calma: 'Hoy no hay pizarra. Quiero saber quién sois, qué os gusta y qué os molesta. Mañana empezamos con el balón.',
  ambicion: 'Me da igual el nombre que lleváis en la espalda. El que más corra, juega. Y eso vale para todos, desde hoy.',
  pulla: 'He visto vuestros últimos partidos. No me gustó casi nada. La buena noticia es que todo eso se arregla trabajando.',
};
export const TALK_BACK: Record<Tone, string> = {
  calma: 'Alguien se ríe al fondo. Hacía tiempo que no se oía eso aquí.', ambicion: 'Los suplentes levantan la cabeza. Los titulares se miran entre ellos.', pulla: 'Nadie dice nada. Pero nadie mira al suelo.',
};

/** Llegada a un club. {real} y {goal} los pone la partida. */
export const ARRIVE: Script = [
  { at: 'fuera', with: ['yo', 'presi'], title: '{club}', say: 'Ocho de la mañana. El coche se para delante del estadio y ya hay gente esperando.', enter: ['yo'], sound: 'flash' },
  { by: 'hincha', with: ['yo', 'presi', 'hincha'], say: '¡{me}! ¡Aquí no se empata, eh! ¡Aquí se gana!', pose: { hincha: 'anima' } },
  { by: 'presi', with: ['yo', 'presi'], say: 'Bienvenido, {me}. Perdona el jaleo: llevan aquí desde que se filtró la noticia.', pose: { presi: 'palma' } },
  { at: 'pasillo', with: ['yo', 'presi'], by: 'presi', say: '{fame}', sound: 'puerta' },
  { by: 'presi', say: '{real}' },
  { at: 'despacho', with: ['presi', 'yo', 'director'], by: 'presi', say: 'Te lo digo claro, para que no haya sorpresas. Este curso te pedimos: {goal}.' },
  { by: 'director', say: 'Para fichar tienes {cash}. No es infinito, así que elige bien.' },
  { by: 'yo', say: 'Me gusta el {style}. Si me dais tiempo, este equipo va a jugar así.' },
  { by: 'presi', say: 'Tiempo es lo único que no te puedo firmar. Lo demás está en ese papel.', sound: 'flash' },
  { say: 'Firmas. Ya eres el entrenador del {club}.', shot: 'medio', title: 'Contrato firmado', sound: 'aplauso', pose: { presi: 'aplaude', director: 'aplaude' } },
];
export const PRESS_DAY: Script = [
  { at: 'prensa', with: ['yo', 'presi'], shot: 'general', title: 'Presentación oficial', say: 'La sala está llena. Hay cámaras hasta en el pasillo.', sound: 'flash' },
  { by: 'presi', say: 'Señoras y señores: el nuevo entrenador del {club}, {me}.', sound: 'aplauso' },
  { by: 'prensa1', shot: 'medio', say: '{doubt}' },
  { by: 'prensa2', shot: 'medio', say: '¿Qué le dices a la afición del {club} el primer día?', ask: HELLO_ASK },
];
export const SQUAD_DAY: Script = [
  { at: 'pasillo', with: ['yo', 'capi'], by: 'capi', say: 'Soy {capi}, el capitán. Están todos dentro. Algunos, nerviosos.', sound: 'puerta' },
  { at: 'vestuario', with: ['yo', 'capi', 'joven'], shot: 'general', title: 'El vestuario', say: 'Se hace el silencio cuando entras. Veinte pares de ojos.' },
  { by: 'capi', say: 'Míster, cuando quiera.', ask: TALK_ASK },
];
export const FIRST_NIGHT: Script = [
  { at: 'campo', with: ['yo', 'ayudante'], by: 'ayudante', shot: 'general', say: 'Primer entrenamiento hecho. Lo siguiente es {rival}.' },
  { by: 'yo', say: 'Pues a trabajar.', title: 'Empieza tu etapa' },
];
/** Tu fama, contada por el presidente. */
export const FAME_SAY = {
  novato: 'Te voy a ser sincero: la mitad del consejo no sabía quién eras. Yo sí. Vi a tu equipo de juveniles y no dormí esa noche.',
  exjugador: 'Todavía me acuerdo de verte jugar. Ahora quiero ver si sabes explicarlo.',
  reconocido: 'Tu trabajo habla por ti. Por eso no llamamos a nadie más.',
  elite: 'Hay presidentes que me han llamado para preguntarme cómo te he convencido. No se lo he dicho.',
} as const;
export const FAME_DOUBT = {
  novato: 'Nadie te conoce y llegas a un banquillo así. ¿No te viene grande?', exjugador: 'De jugador se te daba bien. ¿Qué te hace pensar que sabes entrenar?',
  reconocido: 'Vienes con buen cartel. ¿Este proyecto está a tu altura?', elite: 'Podías elegir cualquier club del mundo. ¿Por qué el {club}?',
} as const;
/** Cómo está el club de verdad: por encima, donde toca, o por debajo. */
export const STATE_SAY = {
  bien: 'La gente está contenta: {place}. Lo difícil ahora es no estropearlo.', normal: 'Vamos donde nos toca: {place}. Pero aquí nadie se conforma con eso.', mal: 'No te voy a engañar, estamos mal: {place}. Por eso estás aquí.',
  nada: 'Esta casa ha visto días mejores. Queremos volver a tenerlos.',
} as const;

export const JOBLESS: Script = [
  { at: 'casa', with: ['yo'], night: true, shot: 'general', title: 'Sin equipo', say: 'El salón de casa. El móvil encima de la mesa, boca arriba, por si suena.' },
  { by: 'yo', say: 'Tengo una libreta llena de jugadas y nadie a quien explicárselas.' },
  { by: 'agente', with: ['yo', 'agente'], enter: ['agente'], sound: 'puerta', say: 'Tranquilo, {me}. En este oficio siempre hay alguien a punto de perder el trabajo.' },
  { by: 'agente', say: '{calls}' },
  { by: 'yo', say: 'Cuando llegue la mía, no la voy a soltar.', title: 'Empieza tu carrera' },
];

const farewell = (a: string): Cue[] => [{ at: 'calle', night: true, rain: true, with: ['yo'], shot: 'general', holds: { yo: 'caja' }, say: a }];
export const FIRED: Script = [
  { at: 'despacho', with: ['presi', 'yo', 'director'], by: 'presi', night: true, shot: 'cerca', sound: 'puerta', say: 'Siéntate, {me}. O mejor no. Esto va a ser corto.' },
  { by: 'presi', say: 'El consejo ha votado. No seguimos contigo.', pose: { yo: 'cabizbajo' } },
  { by: 'yo', say: 'Necesitaba más tiempo.', pose: { yo: 'lamenta' } },
  { by: 'presi', say: 'Todos lo necesitan. El {club} te desea suerte.' },
  { at: 'vestuario', with: ['yo', 'capi'], by: 'capi', say: 'Míster… Lo siento. Parte de esto es culpa nuestra.', pose: { capi: 'cabizbajo' } },
  ...farewell('Una caja de cartón, la pizarra pequeña y lluvia. El estadio, apagado, se queda detrás.'),
];
export const RESIGNED: Script = [
  { at: 'despacho', with: ['presi', 'yo'], by: 'yo', night: true, sound: 'puerta', say: 'Presidente, vengo a presentar mi dimisión.' },
  { by: 'presi', say: '¿Estás seguro? Por esa puerta no se vuelve a entrar.' },
  { by: 'yo', say: 'Lo estoy. Gracias por la oportunidad.', pose: { yo: 'saludo' } },
  ...farewell('Sales por la puerta de atrás, sin cámaras. Mañana lo contarán todos.'),
];
export const MOVED: Script = [
  { at: 'vestuario', with: ['yo', 'capi', 'joven'], by: 'yo', say: 'Quería decíroslo yo antes que la radio: me voy al {club}.' },
  { by: 'capi', say: 'Suerte, míster. Menos cuando juegue contra nosotros.', pose: { capi: 'saludo' } },
];
export const ULTIMATUM: Script = [
  { at: 'despacho', with: ['presi', 'yo', 'director'], by: 'presi', night: true, sound: 'puerta', say: 'Cierra la puerta. {me}, esto no puede seguir así.' },
  { by: 'presi', say: '{need} puntos en los próximos {left} partidos. Si no, buscamos a otro.', title: 'Ultimátum' },
  { by: 'director', say: 'Lo siento. He intentado que fueran más partidos.' },
  { by: 'yo', say: 'No hace falta. Con esos me basta.', pose: { yo: 'encara' } },
];
export const TITLE_WON: readonly Script[] = [[
  { at: 'estadio', with: ['yo', 'capi', 'joven', 'j1', 'j2'], shot: 'general', confetti: true, sound: 'ovacion', title: '¡Campeones!', say: '¡El {club} gana el título: {competition}! ¡Invasión de papelitos en el césped!', holds: { capi: 'trofeo' }, pose: { joven: 'saltos', j1: 'saltos', j2: 'aplaude' } },
  { by: 'capi', say: 'Míster, esto pesa menos entre dos. Venga aquí y levántela conmigo.', holds: { capi: 'trofeo' } },
  { by: 'yo', say: '¡Esto es vuestro!', holds: { yo: 'trofeo' }, sound: 'ovacion', pose: { capi: 'aplaude', joven: 'saltos' } },
  { at: 'vestuario', confetti: true, with: ['yo', 'capi', 'presi'], by: 'presi', say: 'Me han duchado con el traje puesto. ¡Es el mejor día de mi vida! Di algo, {me}.',
    ask: [{ id: 'calma', label: 'Gracias a todos', hint: 'Une al club' }, { id: 'ambicion', label: 'El año que viene, otra', hint: 'La grada se enciende' }, { id: 'pulla', label: 'Va por los que dudaron', hint: 'Da que hablar' }] },
]];
export const TITLE_SAY: Record<Tone, string> = {
  calma: 'Gracias a quien corta el césped, a quien lava la ropa y a quien corre. Esto lo gana una casa entera.', ambicion: 'Disfrutad esta noche. El lunes empezamos a preparar la siguiente.', pulla: 'Guardo todos los recortes de prensa de este año. Esta noche los leemos en voz alta.',
};
export const CALLED: readonly Script[] = [[
  { at: 'casa', night: true, with: ['yo'], sound: 'telefono', shot: 'general', say: 'Suena el teléfono. No reconoces el número.' },
  { by: 'llamada', shot: 'cerca', say: 'Buenas noches, {me}. Le llamo del {club}. Queremos que sea nuestro entrenador.', title: 'Te quieren' },
  { by: 'yo', say: 'Mándeme los papeles. Lo pensaré.' },
], [
  { at: 'calle', night: true, with: ['yo', 'agente'], sound: 'telefono', by: 'agente', say: 'No te lo vas a creer. Acaba de llamarme el director deportivo del {club}.' },
  { by: 'agente', say: 'Van en serio. Tienes la oferta en tu despacho, pero no esperarán siempre.', title: 'Te quieren' },
]];

/** Alguien llega. Dos maneras de contarlo, para que no se repita. */
export const SIGNED: readonly Script[] = [[
  { at: 'aeropuerto', with: ['él', 'director'], shot: 'general', holds: { él: 'maleta' }, sound: 'flash', say: 'Vuelo aterrizado. Hay bufandas del {club} esperando en llegadas.' },
  { by: 'él', say: 'No esperaba tanta gente. Ahora tengo todavía más ganas.', holds: { él: 'bufanda' } },
  { at: 'estadio', night: false, with: ['él', 'yo', 'presi'], shot: 'general', holds: { él: 'camiseta' }, title: '{who}', sound: 'ovacion', say: 'Unos toques, un saludo a la grada y la foto con la camiseta.' },
  { by: 'yo', say: 'Bienvenido. Mañana a las nueve, y trae las botas atadas.' },
], [
  { at: 'despacho', with: ['presi', 'él', 'yo'], shot: 'general', sound: 'flash', say: '{who} firma la última hoja. {from}' },
  { by: 'él', say: 'Míster, he visto cómo juega su equipo. Por eso he venido.' },
  { by: 'yo', say: 'Entonces ya sabes lo que hay que correr.' },
  { at: 'prensa', with: ['él', 'yo'], by: 'él', holds: { él: 'camiseta' }, title: '{who}', sound: 'flash', say: 'Vengo a ayudar. Lo demás, que lo diga el balón.' },
], [
  { at: 'pasillo', with: ['yo', 'él'], by: 'yo', say: 'Este túnel te lo vas a aprender de memoria.' },
  { at: 'vestuario', with: ['yo', 'él', 'capi'], by: 'capi', shot: 'medio', title: '{who}', say: 'Esa taquilla es la tuya. Y hoy invita a desayunar el nuevo: es la norma.' },
  { by: 'él', say: 'Me lo habían avisado. He traído la cartera.' },
]];
/** Firma hoy y llega con el próximo mercado. */
export const SIGNED_AHEAD: Script = [
  { at: 'despacho', with: ['director', 'él', 'yo'], shot: 'general', sound: 'flash', title: 'Firmado: {who}', say: 'Foto, firma y apretón de manos. Pero hasta entonces sigue en el {from}.' },
  { by: 'él', say: 'Guárdeme una taquilla, míster. Llego {when}.' },
];
export const SOLD: readonly Script[] = [[
  { at: 'vestuario', with: ['él', 'yo', 'capi'], by: 'él', holds: { él: 'caja' }, say: 'Bueno… Creo que ya está todo. Mi taquilla se queda limpia.' },
  { by: 'yo', say: 'Gracias por todo, {who}. En el {to} tienen suerte.' },
  { by: 'él', say: 'Le mandaré una camiseta, míster.', title: 'Se va {who}', pose: { él: 'saludo' } },
], [
  { at: 'campo', with: ['él', 'yo'], by: 'él', say: 'Me lo ha dicho mi agente. ¿Entonces es verdad? ¿Me voy al {to}?' },
  { by: 'yo', say: 'Es verdad. Es bueno para ti y es bueno para el club.' },
  { say: 'Se queda un rato más tirando a puerta. Luego apaga él mismo las luces.', shot: 'general', title: 'Se va {who}' },
]];
export const RENEWED: readonly Script[] = [[
  { at: 'despacho', with: ['director', 'él', 'yo'], by: 'él', sound: 'flash', say: '¿Hasta {until}? Con los ojos cerrados. Esta es mi casa.', title: 'Renovado' },
  { by: 'yo', say: 'Con los ojos abiertos, mejor. Y firma aquí.' },
], [
  { at: 'campo', with: ['yo', 'él'], by: 'yo', say: 'Tengo un papel en el despacho con tu nombre y una fecha: {until}.' },
  { by: 'él', say: '¿Y qué hacemos aquí parados, míster?', title: 'Renovado', pose: { él: 'saltos' } },
]];
export const RELEASED: Script = [
  { at: 'despacho', with: ['director', 'él', 'yo'], by: 'yo', night: true, say: '{who}, no voy a contar contigo. Prefiero decírtelo a la cara.' },
  { by: 'él', say: 'Al menos usted me lo dice. Suerte, míster.', pose: { él: 'cabizbajo' }, title: 'Contrato rescindido' },
];
export const HIRED: readonly Script[] = [[
  { at: 'campo', with: ['yo', 'ayudante'], by: 'ayudante', enter: ['ayudante'], say: 'Soy {who}. He estado viendo vídeos vuestros toda la noche. Tengo catorce ideas.' },
  { by: 'yo', say: 'Empieza por la mejor. Las otras trece, después de comer.', title: '{role}' },
], [
  { at: 'pasillo', with: ['yo', 'ayudante'], by: 'yo', say: 'Aquí nadie manda gritando. Si ves algo, me lo dices.' },
  { by: 'ayudante', say: 'Entonces nos vamos a llevar bien.', title: '{role}' },
]];
export const RAISED: readonly Script[] = [[
  { at: 'campo', with: ['yo', 'él'], by: 'yo', say: '{who}, deja los conos. Desde mañana te cambias en el otro vestuario.' },
  { by: 'él', say: '¿En el… en el de los mayores?', pose: { él: 'firme' } },
  { by: 'él', shot: 'cerca', say: '¿Puedo llamar a mi madre?', title: 'Sube al primer equipo', sound: 'aplauso' },
], [
  { at: 'vestuario', with: ['capi', 'él', 'yo'], by: 'capi', say: 'Así que tú eres {who}. Siéntate a mi lado, que aquí se aprende mirando.' },
  { by: 'él', say: 'Tenía un póster suyo en la habitación.', title: 'Sube al primer equipo' },
  { by: 'capi', say: 'No me hagas sentir tan mayor.' },
]];
export const WORKS: Script = [
  { at: 'campo', with: ['presi', 'yo'], by: 'presi', night: false, sound: 'aplauso', say: 'Queda inaugurada la nueva zona de la cantera. ¡Tijeras!', title: 'Instalaciones nuevas' },
  { by: 'yo', say: 'De aquí saldrá alguien que hoy tiene diez años y no lo sabe.' },
];
/** Una charla a solas: lo que dices, y cómo le sienta. */
export const CHAT: Record<'animar' | 'exigir' | 'prometer', { say: readonly string[]; good: readonly string[]; bad: readonly string[] }> = {
  animar: { say: ['Te he visto entrenar solo esta mañana. No creas que no lo noto.', 'Un mal mes lo tiene cualquiera. Tú sabes jugar a esto.'], good: ['Gracias, míster. Lo necesitaba más de lo que parece.', 'Hacía semanas que nadie me decía algo así.'], bad: ['Estoy bien, míster. De verdad. No hace falta.', 'Ya. Lo que yo quiero es otra cosa.'] },
  exigir: { say: ['Estás bien, pero puedes estar mucho mejor. Quiero más.', 'No me vale con cumplir. Tú puedes ganar partidos.'], good: ['Tiene razón. El domingo lo va a ver.', 'Eso es lo que quería oír. Deme más carga.'], bad: ['¿Más? Míster, no puedo ni con lo que tengo.', 'Con todo respeto: no es el momento.'] },
  prometer: { say: ['Vas a tener minutos. Tienes mi palabra.', 'Prepárate. En los próximos partidos cuento contigo.'], good: ['No se va a arrepentir. Pero me acordaré de esto, ¿eh?', 'Su palabra me vale. Voy a estar listo.'], bad: ['Eso ya me lo han dicho antes.', 'Lo creeré cuando vea la alineación.'] },
};
export const CHAT_PLACE: readonly SetId[] = ['campo', 'vestuario', 'pasillo'];

/** Camino de la sala de prensa. */
export const TO_PRESS: readonly Cue[] = [
  { at: 'prensa', with: ['yo'], shot: 'general', sound: 'flash', say: 'Te sientas. Alguien prueba un micrófono. Empiezan los flashes.' },
  { at: 'prensa', with: ['yo'], shot: 'general', sound: 'flash', say: 'Agua, micrófonos y muchas ganas de titular. Se levanta una mano.' },
];
export const REPORTERS = ['Radio Grada', 'El Descuento', 'Deporte al Día', 'Canal Área'] as const;

/** Dónde pasa cada imprevisto y quién te lo cuenta. */
export const EVENT_STAGE: Record<EventId, { at: SetId; by: string; with: readonly string[]; night?: true }> = {
  fiesta: { at: 'despacho', by: 'director', with: ['yo', 'director'] }, pelea: { at: 'campo', by: 'capi', with: ['yo', 'capi', 'él', 'otro'] }, patrocinio: { at: 'despacho', by: 'director', with: ['director', 'yo'] }, aumento: { at: 'despacho', by: 'agente', with: ['yo', 'agente', 'él'] },
  nostalgia: { at: 'bus', by: 'capi', with: ['yo', 'capi'] }, puertas: { at: 'campo', by: 'director', with: ['yo', 'director'] }, virus: { at: 'clinica', by: 'médico', with: ['yo', 'médico'] }, filtracion: { at: 'vestuario', by: 'ayudante', with: ['yo', 'ayudante'] },
  familia: { at: 'pasillo', by: 'él', with: ['yo', 'él'] }, enchufe: { at: 'casa', by: 'director', with: ['yo'], night: true }, cesped: { at: 'campo', by: 'ayudante', with: ['yo', 'ayudante'] }, hospital: { at: 'clinica', by: 'médico', with: ['yo', 'médico'] },
  redes: { at: 'despacho', by: 'director', with: ['yo', 'director', 'él'] }, leyenda: { at: 'fuera', by: 'leyenda', with: ['yo', 'leyenda'] }, concentracion: { at: 'bus', by: 'capi', with: ['yo', 'capi'] }, cena: { at: 'cena', by: 'capi', with: ['yo', 'capi', 'joven'] },
  ultras: { at: 'fuera', by: 'hincha', with: ['yo', 'hincha'], night: true }, pique: { at: 'prensa', by: 'prensa1', with: ['yo'] }, arbitro: { at: 'prensa', by: 'prensa2', with: ['yo'] }, abonos: { at: 'fuera', by: 'director', with: ['yo', 'director'] },
  riesgo: { at: 'clinica', by: 'médico', with: ['él', 'médico', 'yo'] }, estadio: { at: 'despacho', by: 'presi', with: ['presi', 'yo'] }, veterano: { at: 'vestuario', by: 'él', with: ['yo', 'él'] }, agente: { at: 'calle', by: 'agente', with: ['yo', 'agente'], night: true },
  documental: { at: 'vestuario', by: 'director', with: ['yo', 'director', 'capi'] }, capitan: { at: 'vestuario', by: 'capi', with: ['yo', 'capi', 'joven'], night: true },
};
/** Después de decidir, según salga. */
export const EVENT_END = { bien: ['Ha salido bien. Se nota en las caras.', 'Era lo que hacía falta.'], mal: ['No ha salido como esperabas.', 'Mal asunto. Tocará arreglarlo.'], sin: ['Decidido. A otra cosa.', 'Hecho. Mañana hay entrenamiento.'] } as const;

/** Fin de curso y curso nuevo. */
export const YEAR_END = {
  bien: [{ at: 'cena', with: ['presi', 'yo', 'director'], by: 'presi', shot: 'general', sound: 'aplauso', title: 'Fin de temporada', say: 'Brindo por {me}. {place}.º en {league}, y todavía me pellizco.' }, { by: 'yo', say: 'El mérito es de los que corren. Pero acepto el postre.' }],
  normal: [{ at: 'despacho', with: ['presi', 'yo'], by: 'presi', title: 'Fin de temporada', say: '{place}.º en {league}. Ni para tirar cohetes ni para llorar.' }, { by: 'yo', say: 'El año que viene, cohetes.' }],
  mal: [{ at: 'despacho', night: true, with: ['presi', 'yo'], by: 'presi', title: 'Fin de temporada', say: '{place}.º en {league}. Tenemos que hablar de muchas cosas, {me}.' }, { by: 'yo', say: 'Lo sé. No he dormido pensando en ellas.', pose: { yo: 'cabizbajo' } }],
} as const satisfies Record<string, Script>;
export const NEW_YEAR: Script = [
  { at: 'campo', with: ['yo', 'ayudante', 'capi'], night: false, shot: 'general', sound: 'silbato', title: 'Pretemporada {year}', say: 'Césped recién cortado, piernas pesadas y todo por hacer.' },
  { by: 'capi', say: 'Míster, ¿otra vez la cuesta?', pose: { capi: 'estira' } },
  { by: 'yo', say: 'Otra vez la cuesta. Y este año nos piden: {goal}.' },
];
/** Tras un partido simulado. */
export const AFTER_SIM = {
  gana: ['Así, sí. Mañana descanso.', 'Buen trabajo. Que nadie se lo crea demasiado.', 'Tres puntos y a la ducha.'], golea: ['Hoy os habéis divertido. Yo también.', 'Guardad algo para la semana que viene.'],
  empata: ['Un punto. Hay que matar esos partidos.', 'Sabe a poco. A mí también.'], pierde: ['Cabeza arriba. El lunes lo vemos en vídeo.', 'Perder es esto. Que os moleste, pero que no os hunda.'], cae: ['No hay nada que explicar. A casa, y mañana a las ocho.', 'Hoy no hablo. Mañana, sí.'],
} as const;
