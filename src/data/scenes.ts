import { MORE_SETS } from './events-more.ts';
import type { MomentType, OriginId, SceneReply, Script, SetId, TalkKind, Tone } from '../types/index.ts';

/** Guiones de la carrera de jugador. Voces: yo, madre, dani, entre (tu entrenador), capi, agente, presi, director, prensa1, prensa2, médico, rival (el de tu quinta), hincha. */
const START_ASK: readonly SceneReply[] = [{ id: 'empezar', label: 'Ya sé jugar', hint: 'A tu primera semana' }, { id: 'tutorial', label: 'Enséñame', hint: 'Lo básico, en un minuto' }];
type RoleKey = 'portero' | 'defensa' | 'resto';
/** Lo que cambia según dónde juegues. */
export const ROLE_LINE: Record<RoleKey, { need: string; mum: string; coach: string; kid: string; first: string }> = {
  portero: { need: 'Nos falta portero. ¿Tú no eres el que se tira al cemento sin rodilleras?', mum: 'Los guantes están detrás de la puerta. Y como vuelvas otra vez con las rodillas así, te las curas tú.', coach: 'Los porteros están un poco locos. A ti se te nota en la cara, y eso es bueno.', kid: '¿No te da miedo que te tiren tan fuerte?', first: 'Un portero se gana el sitio con una parada. La primera de hoy, que se oiga.' },
  defensa: { need: 'Nos falta uno atrás. ¿Tú no eres el que no deja pasar ni a su hermano?', mum: 'Te he cosido el pantalón otra vez. ¿Tú juegas al fútbol o te tiras por el suelo?', coach: 'Todos quieren marcar goles. A mí me gustan los que los evitan.', kid: '¿Y tú por qué no subes a rematar?', first: 'A un defensa se le conoce por el primer cruce. Llega antes y no hará falta más.' },
  resto: { need: 'Falta uno. ¿Tú no eres el que se pasa el día dándole a la pared?', mum: 'Los vecinos se han quejado otra vez del balón. Les he dicho que se vayan acostumbrando.', coach: 'He visto a muchos con buenos pies. A ti te miro la cara cuando pierdes.', kid: '¿Es verdad que vas a ser futbolista?', first: 'El primer balón que toques, tócalo fácil. El segundo ya es cosa tuya.' },
};
/** Aquí empieza todo: el barrio. */
export const STREET_START: Script = [
  { at: 'casa', night: false, with: ['madre', 'yo'], shot: 'general', title: 'Quince años', say: 'Un sábado cualquiera. Unas botas prestadas esperan en la puerta.' },
  { by: 'madre', say: '{mum}' },
  { by: 'yo', say: 'Hoy jugamos contra los del barrio de al lado, mamá. No puedo llegar tarde.' },
  { by: 'madre', say: 'Anda, corre. Y come algo cuando vuelvas.', sound: 'puerta' },
  { at: 'barrio', with: ['yo', 'dani', 'entre'], shot: 'general', enter: ['yo'], title: 'La cancha del barrio', say: 'Cemento, dos porterías torcidas y medio barrio subido a la valla.' },
  { by: 'dani', say: '¡Por fin! Creía que no venías. {need}' },
  { by: 'entre', say: '{coach}' },
  { by: 'dani', say: 'Dicen que hoy hay un ojeador. Es el de la gorra. No mires, no mires.', pose: { dani: 'palma' } },
  { by: 'entre', say: 'Escucha, {me}. {first} ¿Sabes jugar, o te lo explico?', ask: START_ASK },
];
/** Con apellido: tu padre mira desde la valla. */
export const HEIR_START: Script = [
  { at: 'casa', night: false, with: ['padre', 'yo'], shot: 'general', title: 'Quince años y un apellido', say: 'En el salón hay más trofeos que fotos. Ninguno es tuyo.' },
  { by: 'padre', say: 'Yo metí {goals} goles. ¿Sabes cuántos me importan hoy? Ninguno. Hoy juegas tú.' },
  { by: 'yo', say: 'Todos van a decir que estoy ahí por ti.' },
  { by: 'padre', say: 'El primer día, sí. El segundo depende de ti.', sound: 'puerta' },
  { at: 'barrio', with: ['yo', 'dani', 'padre'], by: 'dani', shot: 'medio', say: '¡Ha venido tu padre! Está toda la valla mirándole a él.' },
  { by: 'padre', say: 'Yo me quedo aquí, callado. ¿Sabes jugar, o quieres que te lo recuerde?', ask: START_ASK },
];
/** Ya eres de un club. La primera línea la pone cómo has llegado. */
export const CLUB_START: Script = [
  { at: 'fuera', with: ['yo', 'agente'], enter: ['yo'], shot: 'general', title: '{club}', sound: 'flash', say: '{welcome}' },
  { by: 'agente', say: '{word}' },
  { at: 'pasillo', with: ['entre', 'yo'], by: 'entre', sound: 'puerta', say: 'Soy {coach_name}. Aquí se entra por méritos y se sale por lo mismo. {coach}' },
  { at: 'vestuario', with: ['yo', 'capi', 'joven'], by: 'capi', shot: 'medio', say: 'Tu taquilla es esa, la del {n}. El que la tuvo antes la dejó bien alta.' },
  { by: 'yo', shot: 'cerca', holds: { yo: 'camiseta' }, say: 'Entonces habrá que llegar más arriba.' },
  { at: 'campo', with: ['yo', 'entre'], by: 'entre', say: '{first} ¿Te enseño cómo trabajamos aquí, o ya lo sabes?', ask: START_ASK },
];
export const ORIGIN_WORD: Record<OriginId, string> = {
  barrio: 'De la cancha de cemento a esto. Disfrútalo.', familia: 'Hay veinte cámaras. Diecinueve vienen por tu apellido. Que la otra venga por ti.', humilde: 'Tu madre me ha llamado cuatro veces. Dice que comas bien.', regreso: 'Catorce meses esperando este día. Ya nadie pregunta por la rodilla: que siga así.',
  cero: 'Nadie sabe quién eres. Es la mejor ventaja que vas a tener nunca.', propia: 'Tú lo has querido así. Ahora toca demostrarlo.', real: 'Todos te conocen. Lo que no saben es lo que viene ahora.', leyenda: 'Llevan toda la mañana frotándose los ojos. Y no es para menos.',
};

const HELLO: readonly SceneReply[] = [{ id: 'calma', label: 'Vengo a sumar', hint: 'Gusta en el vestuario' }, { id: 'ambicion', label: 'Vengo a ganarlo todo', hint: 'Gusta en la grada' }, { id: 'pulla', label: 'Vengo a ser el mejor', hint: 'Da titulares' }];
export const HELLO_SAY: Record<Tone, string> = { calma: 'Hay un gran vestuario aquí. Vengo a aprender y a ayudar en lo que me pidan.', ambicion: 'No he venido a pasear la camiseta. He venido a levantar copas con ella.', pulla: 'Sé lo que valgo. Dentro de un año me volvéis a preguntar y nos reímos.' };
export const HELLO_BACK: Record<Tone, string> = { calma: 'El entrenador, al fondo, sonríe.', ambicion: 'Aplausos en la grada. Ya tienen canción para ti.', pulla: 'Los móviles echan humo. En el vestuario, alguien levanta una ceja.' };

/** Los momentos que marcan una carrera. {text} es lo que ya contaba el juego. */
export const MOMENT_SCRIPT: Partial<Record<MomentType, Script>> = {
  nemesis: [
    { at: 'campo', with: ['rival', 'yo'], shot: 'general', title: '{nemesis}', say: '{text}' },
    { by: 'rival', say: 'Así que tú eres el otro nombre de la libreta. Te imaginaba más alto.', pose: { rival: 'encara' } },
    { by: 'yo', say: 'Y yo a ti más callado.', pose: { yo: 'encara' } },
    { by: 'rival', say: 'Nos vamos a ver muchas veces, {me}. Apréndete mi nombre.' },
  ],
  presentacion: [
    { at: 'aeropuerto', with: ['yo', 'agente'], shot: 'general', holds: { yo: 'maleta' }, sound: 'flash', say: 'Se abren las puertas de llegadas. No esperabas tanta gente.' },
    { by: 'agente', say: 'Sonríe y no te pares a firmar, que perdemos el coche. Bueno… firma una.' },
    { at: 'estadio', night: false, with: ['yo', 'presi', 'director'], shot: 'general', holds: { yo: 'camiseta' }, sound: 'ovacion', title: 'Bienvenido a {club}', say: '{text}' },
    { by: 'presi', say: 'El {n} es tuyo. Cuídalo, que aquí la gente tiene memoria.', holds: { yo: 'camiseta' } },
    { at: 'prensa', with: ['yo', 'presi'], by: 'prensa1', shot: 'medio', sound: 'flash', say: '¿Qué le dices a la afición de {club}?', ask: HELLO },
  ],
  debut: [
    { at: 'vestuario', with: ['entre', 'yo'], by: 'entre', title: 'Tu debut', say: '¿Has oído ese ruido? Era por ti. Ya eres profesional, {me}.' },
    { at: 'fuera', night: true, with: ['yo', 'madre'], by: 'madre', say: 'He guardado la entrada. {row}', pose: { madre: 'aplaude' } },
    { by: 'yo', say: 'Guárdala bien. Habrá más, pero primera solo hay una.' },
  ],
  'primer-gol': [
    { at: 'estadio', with: ['yo', 'capi', 'joven'], shot: 'general', sound: 'ovacion', title: 'Tu primer gol', say: 'Contra {rival}. El balón cruza la línea y todo lo demás desaparece.', pose: { yo: 'cielo', capi: 'saltos', joven: 'saltos' } },
    { by: 'capi', say: 'El balón es tuyo. Lo hemos firmado todos. Bueno, uno ha dibujado algo que mejor no mires.' },
    { at: 'casa', night: true, with: ['madre', 'yo'], by: 'madre', say: 'Ya le he hecho sitio en la estantería. He tenido que quitar a tu abuelo, pero lo entenderá.' },
  ],
  'primer-cero': [
    { at: 'estadio', with: ['yo', 'capi', 'joven'], shot: 'general', sound: 'ovacion', title: 'Nadie pudo contigo', say: 'Pita el final contra {rival} y el cero sigue ahí. Lo miras dos veces en el marcador.', pose: { yo: 'cielo', capi: 'aplaude', joven: 'saltos' } },
    { by: 'capi', say: '{zero}' },
    { at: 'casa', night: true, with: ['madre', 'yo'], by: 'madre', say: 'Esa camiseta no la lavo, que dicen que da suerte. Pero en el tendedero de fuera, ¿eh?' },
  ],
  convocatoria: [
    { at: 'casa', night: true, with: ['yo', 'madre'], shot: 'general', sound: 'telefono', say: 'Suena el teléfono. Al otro lado, el seleccionador.' },
    { by: 'llamada', shot: 'cerca', title: 'Convocado', say: '{me}, haz la maleta. Vienes con {club}.' },
    { by: 'madre', say: '¡Lo sabía! ¡Lo sabía! Voy a llamar a tu tía. Y a la vecina. Y al frutero.', pose: { madre: 'saltos' } },
    { at: 'barrio', with: ['yo', 'dani'], by: 'dani', say: 'Mira arriba. Hay una bandera en cada ventana. La de tu profe de mates también.' },
  ],
  final: [
    { at: 'bus', night: true, with: ['yo', 'capi'], shot: 'general', title: 'La final', say: '{competition}. Nadie habla en el autobús. Solo se oye el motor.' },
    { by: 'capi', say: '¿Duermes?' }, { by: 'yo', say: 'No.' },
    { by: 'capi', say: 'Yo tampoco dormí antes de la mía. Es buena señal: quiere decir que importa.' },
    { at: 'vestuario', with: ['entre', 'yo', 'capi'], by: 'entre', say: 'No voy a hablar de táctica. Mirad al de al lado. Por ese. Contra {rival} y por ese.' },
    { at: 'pasillo', with: ['yo', 'capi'], say: 'La copa está junto al túnel. Dicen que da mala suerte mirarla. La miras de reojo.' },
  ],
  capitulo: [
    { at: 'casa', night: true, with: ['yo'], shot: 'general', title: '{title}', say: '{kicker}. {text}' },
    { by: 'yo', say: 'Pues vamos a por el siguiente.' },
  ],
  record: [
    { at: 'estadio', with: ['yo', 'capi', 'presi'], shot: 'general', confetti: true, sound: 'ovacion', title: 'Récord histórico', say: '{text}', pose: { yo: 'agradece', capi: 'aplaude', presi: 'aplaude' } },
    { by: 'presi', say: 'He visto a todos los que marcaron aquí. Y ahora puedo decir que vi al que más.' },
  ],
  estatua: [
    { at: 'fuera', with: ['yo', 'presi', 'madre'], shot: 'general', sound: 'aplauso', title: 'De bronce', say: '{text}' },
    { by: 'madre', say: 'La nariz no es la tuya. Pero la cara de cabezota, sí.' },
    { by: 'yo', say: 'Una foto y a entrenar, que mañana hay partido.' },
  ],
};
export const MUM_ROW = ['Fila doce, asiento cuatro. Desde allí se te veía pequeñito.', 'Me tapaba un señor con bufanda. Le conté quién eras y me cambió el sitio.'] as const;
export const ZERO_SAY: Record<RoleKey, string> = { portero: 'Hoy te debemos los puntos. Mañana te los recordaremos cuando te cuelen una por el medio.', defensa: 'Por tu lado no ha pasado ni el aire. Así se gana uno el sitio.', resto: 'Hoy hemos defendido los once. Tú también, que te he visto.' };

/** Se firma algo: un club nuevo, una cesión o el mismo de siempre. */
export const SIGN: Record<'traspaso' | 'cesion' | 'libre' | 'renovacion' | 'ascenso' | 'cantera', Script> = {
  traspaso: [
    { at: 'casa', night: true, with: ['yo', 'agente'], by: 'agente', sound: 'telefono', say: '{club} acepta todo. Solo falta que tú digas que sí.' },
    { by: 'yo', shot: 'cerca', say: 'Diles que sí.' },
    { at: 'vestuario', before: true, with: ['yo', 'capi'], by: 'capi', holds: { yo: 'caja' }, say: 'Así que te vas. Deja la taquilla limpia y vuelve a saludar cuando ganes algo.' },
    { at: 'despacho', with: ['presi', 'yo', 'agente'], shot: 'medio', sound: 'flash', title: 'Firmado', say: 'Una firma, tres fotos y un escudo nuevo. Ya eres de {club}.', pose: { presi: 'aplaude' } },
  ],
  cesion: [
    { at: 'calle', night: true, with: ['yo', 'agente'], by: 'agente', say: 'Una cesión no es un castigo. Es jugar. Y tú necesitas jugar.' },
    { by: 'yo', say: 'Entonces me voy a hacer notar en {club}.', holds: { yo: 'maleta' }, title: 'Cedido' },
  ],
  libre: [
    { at: 'despacho', with: ['presi', 'yo', 'agente'], by: 'presi', sound: 'flash', title: 'Firmado', say: 'Sin traspaso y sin letra pequeña. Bienvenido a {club}.' },
    { by: 'yo', say: 'He esperado mucho para firmar esto. No se va a arrepentir.' },
  ],
  renovacion: [
    { at: 'despacho', with: ['presi', 'yo', 'agente'], by: 'presi', say: 'Me decían que te ibas. Me lo decían todos los días.' },
    { by: 'yo', say: 'Aquí tengo la taquilla justo como me gusta.' },
    { shot: 'medio', sound: 'aplauso', title: 'Renovado', say: 'Firmas. En la puerta ya hay gente cantando tu nombre.', pose: { presi: 'aplaude', agente: 'aplaude' } },
  ],
  ascenso: [
    { at: 'campo', with: ['entre', 'yo'], by: 'entre', sound: 'silbato', say: '¡{me}! Recoge tus cosas. Mañana entrenas con los mayores.' },
    { by: 'yo', say: '¿Mañana… mañana?', pose: { yo: 'firme' } },
    { at: 'casa', night: true, with: ['madre', 'yo'], by: 'madre', title: 'Al primer equipo', say: 'No llores. Bueno, llora un poco, que yo también.' },
  ],
  cantera: [
    { at: 'barrio', with: ['ojeador', 'yo', 'dani'], by: 'ojeador', say: 'Llevo tres sábados viéndote. En {club} hay una litera con tu nombre, si la quieres.' },
    { by: 'dani', say: '¿Litera? ¿Eso es que sí? ¡Es que sí! ¡Se va a {club}!', pose: { dani: 'saltos' } },
    { at: 'fuera', with: ['yo', 'madre'], by: 'madre', holds: { yo: 'maleta' }, title: 'A la cantera', say: 'Llama los domingos. Y si no ganas, llama igual.' },
  ],
};
/** Te rompes. {what} y {n}. */
export const HURT: readonly Script[] = [[
  { at: 'clinica', with: ['yo', 'médico'], shot: 'general', say: 'Una luz blanca, una pantalla y un silencio demasiado largo.', pose: { yo: 'cabizbajo' } },
  { by: 'médico', title: '{what}', say: 'Es lo que pensábamos: {what_low}. {n} fuera. Con paciencia, vuelves como nuevo.' },
  { by: 'yo', say: 'Paciencia. Justo lo que peor se me da.', pose: { yo: 'lamenta' } },
], [
  { at: 'clinica', with: ['yo', 'médico', 'entre'], by: 'médico', title: '{what}', say: 'No te voy a engañar: {what_low}. {n}, si haces todo lo que te diga.' },
  { by: 'entre', say: 'Tu sitio no se lo lleva nadie. Cúrate bien y luego hablamos.' },
]];
export const HEALED: Script = [
  { at: 'campo', with: ['yo', 'médico', 'capi'], by: 'médico', title: 'Alta médica', sound: 'silbato', say: 'Esprinta hasta allí y vuelve. Bien. Se acabó: estás de alta.' },
  { by: 'capi', say: 'Ya era hora. Sin ti los rondos eran aburridísimos.', pose: { capi: 'aplaude' } },
];
export const PHYSIO: Script = [
  { at: 'clinica', with: ['yo', 'médico'], by: 'médico', say: 'Hielo, camilla y nada de hacerse el valiente. Ganaremos unas fechas.', title: 'Fisio privado' },
  { by: 'yo', say: 'Si duele es que funciona, ¿no?' }, { by: 'médico', say: 'No. Si duele, gritas.' },
];
export const FORCED: Script = [
  { at: 'clinica', with: ['yo', 'médico'], by: 'médico', say: 'Esto lo firmas tú. Yo no te daría el alta.', title: 'Vuelves antes de tiempo' },
  { by: 'yo', say: 'Me necesitan ahora, no dentro de un mes.' },
];

/** Dónde pasa cada decisión. */
export const EVENT_SETS: Record<string, { at: SetId; with: readonly string[]; by?: string; night?: true }> = {
  ...MORE_SETS,
  'vestuario-dividido': { at: 'vestuario', with: ['yo', 'mate', 'joven'] }, filtracion: { at: 'pasillo', with: ['yo', 'mate'] }, ultimatum: { at: 'vestuario', with: ['entre', 'yo'] }, 'crisis-forma': { at: 'casa', with: ['yo'], night: true },
  racha: { at: 'fuera', with: ['yo', 'mate'] }, noche: { at: 'calle', with: ['yo', 'mate'], night: true }, patrocinador: { at: 'despacho', with: ['director', 'yo', 'agente'] }, familia: { at: 'casa', with: ['yo'], night: true }, pareja: { at: 'calle', with: ['yo', 'dani'], night: true },
  amigo: { at: 'barrio', with: ['yo', 'dani'] }, ultras: { at: 'campo', with: ['yo', 'hincha', 'entre'] }, veto: { at: 'despacho', with: ['presi', 'yo', 'agente'] }, mentor: { at: 'campo', with: ['yo', 'mate'] }, 'lesion-companero': { at: 'clinica', with: ['mate', 'médico', 'yo'] },
  arbitro: { at: 'prensa', with: ['yo'] }, redes: { at: 'casa', with: ['yo'], night: true }, apellido: { at: 'prensa', with: ['yo'] }, 'camiseta-familia': { at: 'casa', with: ['padre', 'yo'] }, 'consejo-familia': { at: 'casa', with: ['padre', 'yo'], night: true },
};
/** Lo que vuelve del pasado: el sitio sale de quién lo cuenta. */
export const ECHO_SETS: readonly (readonly [string, { at: SetId; with: readonly string[]; night?: true }])[] = [
  ['prensa', { at: 'prensa', with: ['yo'] }], ['marca', { at: 'despacho', with: ['director', 'yo'] }], ['dt', { at: 'despacho', with: ['entre', 'yo'] }], ['madre', { at: 'casa', with: ['madre', 'yo'], night: true }], ['amigo', { at: 'calle', with: ['yo', 'mate'], night: true }], ['regreso', { at: 'bus', with: ['yo', 'capi'], night: true }],
];
export const EVENT_OTHER: readonly { at: SetId; with: readonly string[]; night?: true }[] = [{ at: 'calle', with: ['yo', 'dani'], night: true }, { at: 'vestuario', with: ['yo', 'mate'] }, { at: 'barrio', with: ['yo', 'dani'] }];
/** Lo que haces entre semana, puesto en su sitio. */
export const TALK_STAGE: Record<TalkKind, { at: SetId; with: readonly string[] }> = {
  'hablar-dt': { at: 'despacho', with: ['voz', 'yo'] }, vestuario: { at: 'vestuario', with: ['yo', 'voz', 'joven'] }, prensa: { at: 'prensa', with: ['yo'] }, familia: { at: 'casa', with: ['yo', 'voz'] }, plaza: { at: 'barrio', with: ['yo', 'voz'] },
};
/** Una llamada a tu agente. */
export const AGENT_CALL: Script = [
  { at: 'calle', night: true, with: ['yo', 'agente'], by: 'yo', say: 'Quiero que lo muevas. Sin ruido.' },
  { by: 'agente', say: 'Sin ruido no sé hacerlo, pero lo intentaré. Mañana hago unas llamadas.' },
];
/** Fin de curso, según cómo haya ido. */
export const YEAR_END = {
  bien: [{ at: 'vestuario', with: ['entre', 'yo', 'capi'], by: 'entre', title: 'Fin de temporada', sound: 'aplauso', say: 'El año que viene vendrán a por ti. Todos. Has hecho un curso enorme.' }, { at: 'casa', night: true, with: ['madre', 'yo'], by: 'madre', say: 'He recortado todas las noticias. Ya no me cabe el álbum.' }],
  normal: [{ at: 'campo', night: false, with: ['entre', 'yo'], by: 'entre', title: 'Fin de temporada', say: 'Has cumplido. Pero tú y yo sabemos que hay más ahí dentro.' }, { by: 'yo', say: 'Lo sé. Vuelvo en julio a buscarlo.' }],
  mal: [{ at: 'vestuario', night: true, with: ['yo', 'capi'], title: 'Fin de temporada', shot: 'general', say: 'Se van todos y tú sigues sentado. No ha sido tu año.', pose: { yo: 'cabizbajo' } }, { by: 'capi', say: 'Yo tuve dos así. Al tercero levanté una copa. Vete a la playa.' }],
} as const satisfies Record<string, Script>;
export const NEW_YEAR: Script = [
  { at: 'campo', night: false, with: ['yo', 'entre', 'capi'], shot: 'general', sound: 'silbato', title: 'Pretemporada {year}', say: 'Primer día. Huele a césped mojado y todos juran que han corrido en vacaciones.' },
  { by: 'capi', say: '¿Tú has corrido?' }, { by: 'yo', say: 'Hasta la nevera y volver.' }, { by: 'entre', say: '¡Os oigo! ¡Diez vueltas!' },
];
/** El último día. */
export const LAST_DAY: Script = [
  { at: 'prensa', with: ['yo', 'presi'], shot: 'general', sound: 'flash', title: 'El adiós', say: 'Has escrito tres hojas. No vas a leer ninguna.' },
  { by: 'yo', say: 'Lo dejo. He sido muy feliz haciendo esto y quiero irme siéndolo.' },
  { by: 'prensa1', shot: 'medio', say: 'No hay más preguntas, {me}. Solo gracias.', sound: 'aplauso' },
];
export const RETIRED: Script = [
  { at: 'estadio', with: ['yo', 'madre', 'capi'], shot: 'general', sound: 'ovacion', title: 'Gracias, {me}', say: 'Das la última vuelta despacio. No quieres que se acabe el césped.', pose: { yo: 'agradece', capi: 'aplaude', madre: 'aplaude' } },
  { at: 'pasillo', with: ['yo'], say: 'El túnel, por última vez. Al fondo todavía se oye tu nombre.' },
  { at: 'barrio', with: ['yo', 'peque'], shot: 'general', say: 'Meses después, la cancha de siempre. Alguien te mira con la boca abierta.' },
  { by: 'peque', say: 'Mi abuelo dice que tú empezaste aquí. ¿Juegas? Nos falta uno.' },
  { by: 'yo', say: 'Claro que juego.' },
];
/** Tras un partido simulado. */
export const AFTER_SIM = {
  gana: ['Buen partido. Descansa, que el siguiente está cerca.', 'Así se gana: sin hacer ruido.', 'Hoy se duerme bien.'], golea: ['Esto es lo que entrenamos cada día.', 'Disfrutadlo. Pero mañana, a las nueve.'],
  empata: ['Nos falta un punto de maldad.', 'Un punto. No lo tiremos, pero tampoco lo celebremos.'], pierde: ['Cabeza alta. Lo vemos mañana en vídeo.', 'Duele. Que duela. Pero solo hoy.'], cae: ['Nadie se va sin darle la mano al de al lado.', 'No tengo palabras. Mañana las tendré.'],
} as const;
