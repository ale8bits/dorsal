import { DAILY_MORE } from './daily-more.ts';
import type { Daily, DramaEffects } from '../types/index.ts';

/** El día a día del jugador. Voces: yo, capi, joven, mate, entre, madre, padre, dani, agente, hincha, médico, peque, prensa1. */
export const DAILY: readonly Daily<DramaEffects>[] = [
  ...DAILY_MORE,
  { id: 'novatada', cues: [
    { at: 'vestuario', with: ['yo', 'capi', 'joven'], shot: 'general', title: 'La novatada', sound: 'puerta', say: 'Alguien ha llenado de harina las botas del más joven. Todos aguantan la risa. Él te mira a ti.' },
    { by: 'joven', shot: 'medio', say: 'Has sido tú, ¿verdad? Dime que has sido tú.', pose: { joven: 'cruzado' }, ask: [{ id: '0', label: 'Le dejas tus botas' }, { id: '1', label: 'Te ríes con todos' }, { id: '2', label: 'Señalas al capitán' }] }],
    ends: ['Se las pone, le quedan grandes y entrena con ellas. No se va a olvidar.', 'La carcajada se oye hasta en el despacho del entrenador.', 'El capitán levanta las manos. Mañana tus botas olerán a pescado.'],
    fx: [{ dressingRoom: 5, charisma: 1 }, { dressingRoom: 3, coach: -1 }, { charisma: 3, dressingRoom: -1 }] },
  { id: 'musica', cues: [
    { at: 'vestuario', with: ['yo', 'mate', 'capi'], shot: 'general', title: '¿Quién pone la música?', sound: 'aplauso', say: 'Hace dos semanas que suena la misma canción antes de salir. Hoy {mate} te pasa el altavoz.' },
    { by: 'mate', say: 'Todo tuyo. Pero si perdemos, la culpa es de tu lista.', ask: [{ id: '0', label: 'Algo para bailar' }, { id: '1', label: 'Algo tranquilo' }, { id: '2', label: 'La de siempre, que da suerte' }] }],
    ends: ['Hasta el utillero mueve los hombros.', 'Cada uno se ata las botas en silencio. Hacía falta.', 'Protestan todos. Y todos la cantan.'],
    fx: [{ dressingRoom: 5, energy: -2 }, { morale: 3, form: 0.05 }, { dressingRoom: 3, morale: 1 }] },
  { id: 'atasco', cues: [
    { at: 'calle', with: ['yo', 'hincha'], shot: 'general', title: 'Un semáforo en rojo', say: 'Vas justo de tiempo. En el coche de al lado, alguien con la bufanda de {club} baja la ventanilla.', holds: { hincha: 'bufanda' } },
    { by: 'hincha', say: '¡{me}! ¡Mi padre no se lo va a creer! ¿Le mandas un saludo?', pose: { hincha: 'anima' }, ask: [{ id: '0', label: 'Grabas el vídeo' }, { id: '1', label: 'Saludas y arrancas' }] }],
    ends: ['El semáforo se pone verde y pitan todos. Llegas tarde, pero ese vídeo lo ve media ciudad.', 'Llegas el primero al entrenamiento. El entrenador mira el reloj y asiente.'], fx: [{ fans: 6, coach: -2 }, { coach: 2, fans: 1 }] },
  { id: 'extra', cues: [
    { at: 'campo', night: true, with: ['yo', 'entre'], shot: 'general', title: 'Se apagan los focos', say: 'El entrenamiento acabó hace media hora. Tú sigues ahí, con una bolsa de balones.' },
    { by: 'entre', say: 'Mañana también hay césped, ¿sabes? Nadie lo va a robar.', ask: [{ id: '0', label: 'Diez minutos más' }, { id: '1', label: 'Me voy a dormir' }, { id: '2', label: '¿Se queda conmigo?' }] }],
    ends: ['Diez minutos que son cuarenta. Las piernas lo notan, y el pie también.', 'Duermes nueve horas. A veces entrenar es eso.', 'Se quita la chaqueta y te pone balones. Habláis más que en todo el año.'],
    fx: [{ form: 0.15, energy: -7 }, { energy: 7 }, { coach: 5, form: 0.08, energy: -4 }] },
  { id: 'profe', cues: [
    { at: 'barrio', with: ['yo', 'dani', 'peque'], shot: 'general', title: 'De vuelta al barrio', say: 'La pista de siempre. La red sigue rota por el mismo sitio.' },
    { by: 'peque', say: 'Dice Dani que tú jugabas aquí. No me lo creo. Demuéstralo.', pose: { peque: 'cruzado' }, ask: [{ id: '0', label: 'Un partidillo' }, { id: '1', label: 'Pagas una red nueva' }, { id: '2', label: 'Le firmas el balón' }] }],
    ends: ['Pierdes por dos. Dices que te has dejado ganar. Nadie te cree.', 'La colocan entre todos. Por primera vez se oye cómo suena un gol ahí.', 'Lo guarda debajo del brazo y no juega más con él. «Ahora vale dinero».'],
    fx: [{ morale: 6, energy: -4 }, { fans: 5, innerCircle: 4, money: -1 }, { fans: 3, charisma: 1 }] },
  { id: 'cena-madre', cues: [
    { at: 'casa', night: true, with: ['yo', 'madre'], shot: 'general', title: 'Mesa para dos', say: 'Hay comida para seis. Siempre hay comida para seis.' },
    { by: 'madre', say: 'Te noto distinto. ¿Estás comiendo? ¿Estás durmiendo? ¿Estás bien?', ask: [{ id: '0', label: 'Contarle la verdad' }, { id: '1', label: 'Todo bien, mamá' }, { id: '2', label: 'Repetir plato' }] }],
    ends: ['Hablas una hora. Ella no te da consejos. Te da un abrazo, que es mejor.', 'No se lo cree. Te mete tres táperes en la mochila.', 'El nutricionista del club no se enterará por ti.'],
    fx: [{ morale: 7, innerCircle: 5 }, { innerCircle: 1 }, { innerCircle: 4, energy: 3 }] },
  { id: 'anuncio', cues: [
    { at: 'despacho', with: ['agente', 'yo'], by: 'agente', shot: 'general', title: 'Un anuncio raro', say: 'Te quieren para un anuncio. Pagan bien. El problema: tienes que bailar vestido de yogur.' },
    { by: 'yo', say: '¿De yogur?', }, { by: 'agente', say: 'De fresa.', ask: [{ id: '0', label: 'Todo sea por la fama' }, { id: '1', label: 'Ni hablar' }] }],
    ends: ['En el vestuario hay yogures en tu taquilla durante un mes. La cuenta del banco también lo nota.', 'Tu agente suspira. «Se lo ofrecerán a otro. Y bailará peor».'], fx: [{ money: 3, fans: 4, dressingRoom: 2, coach: -2 }, { coach: 2, reputation: 1 }] },
  { id: 'lesionado', cues: [
    { at: 'clinica', with: ['mate', 'yo', 'médico'], shot: 'general', title: 'Visita', say: '{mate} lleva días en la camilla y casi nadie ha pasado por allí.' },
    { by: 'mate', say: 'Pensaba que os habíais olvidado de mí. ¿Quién va primero en la porra?', pose: { mate: 'sentado' }, ask: [{ id: '0', label: 'Quedarte toda la tarde' }, { id: '1', label: 'Llevar a media plantilla' }, { id: '2', label: 'Un abrazo rápido' }] }],
    ends: ['Os da tiempo a tres películas. Te debe una.', 'El médico os echa a gritos. {mate} se ríe tanto que le duelen los puntos.', '«Ve, ve, que tú puedes correr». Lo dice en broma. Casi.'],
    fx: [{ dressingRoom: 6, energy: -2 }, { dressingRoom: 7, charisma: 2, coach: -1 }, { dressingRoom: 2 }] },
  { id: 'capitan-duda', when: 'mal', cues: [
    { at: 'pasillo', with: ['capi', 'yo'], by: 'capi', shot: 'general', title: 'A solas', say: 'No estamos bien. Tú lo ves y yo también. ¿Qué cambiarías?' , ask: [{ id: '0', label: 'Empezar por mí' }, { id: '1', label: 'Correr más todos' }, { id: '2', label: 'Hablar con el entrenador' }] }],
    ends: ['Te da la mano. «Eso no me lo había dicho nadie este año».', 'Lo repite en la charla, palabra por palabra. Y dice de quién es.', 'Vais juntos. Sale una reunión larga y un plan corto.'], fx: [{ dressingRoom: 6, morale: 2 }, { dressingRoom: 3, coach: 3 }, { coach: 5, dressingRoom: -1 }] },
  { id: 'portada', when: 'bien', cues: [
    { at: 'calle', with: ['yo', 'dani'], shot: 'general', title: 'Tu cara en el quiosco', say: 'Portada. Media página de foto y un titular que da un poco de vergüenza.' },
    { by: 'dani', say: '«El futuro ya está aquí». Oye, futuro, me debes diez euros.', ask: [{ id: '0', label: 'Compras diez' }, { id: '1', label: 'Ni la miras' }, { id: '2', label: 'Se la mandas a tu madre' }] }],
    ends: ['El quiosquero te pide una firma en cada una.', 'Mañana será papel para envolver pescado. Mejor así.', 'Ya la tenía. Enmarcada.'], fx: [{ fans: 4, charisma: 2, coach: -2 }, { coach: 3, form: 0.05 }, { innerCircle: 5, morale: 2 }] },
  { id: 'insomnio', cues: [
    { at: 'bus', night: true, with: ['yo', 'mate'], shot: 'general', title: 'Vuelta a casa', say: 'Las dos de la mañana. Todos duermen menos vosotros dos.' },
    { by: 'mate', say: '¿Tú qué harías si no jugaras al fútbol?', ask: [{ id: '0', label: 'Ser profe de barrio' }, { id: '1', label: 'No lo sé, y me da miedo' }, { id: '2', label: 'Comentar tus fallos en la tele' }] }],
    ends: ['«Te harían caso», dice. Y se queda dormido a media frase.', 'Se calla un rato. «A mí también». Ninguno lo había dicho en voz alta.', 'La carcajada despierta a medio autobús. Os cae una botella vacía.'], fx: [{ morale: 3, dressingRoom: 2 }, { dressingRoom: 6 }, { charisma: 2, dressingRoom: 3 }] },
  { id: 'video', cues: [
    { at: 'despacho', with: ['entre', 'yo'], by: 'entre', shot: 'general', title: 'Sesión de vídeo', say: 'Siéntate. He juntado tus diez peores jugadas del mes. Dura menos de lo que temes.', ask: [{ id: '0', label: 'Pedirle que la repita' }, { id: '1', label: 'Discutir la tercera' }, { id: '2', label: '¿Y las diez mejores?' }] }],
    ends: ['A la tercera vez ves lo que él veía desde el principio.', 'Pausa, atrás, pausa. Al final tenéis razón los dos.', '«Esas las pone tu madre en el salón». Pero sonríe.'], fx: [{ coach: 5, form: 0.08 }, { coach: -1, charisma: 2, form: 0.08 }, { coach: 1, morale: 3 }] },
  // Portero
  { id: 'guantes', role: 'POR', cues: [
    { at: 'vestuario', with: ['yo', 'joven', 'capi'], shot: 'general', title: 'Los guantes viejos', say: 'Tienen un agujero en el pulgar y cinta por todas partes. Con ellos llevas semanas parándolo todo.' },
    { by: 'capi', say: 'Eso ya no son guantes, son un fósil. ¿No vas a estrenar los nuevos?', ask: [{ id: '0', label: 'Con estos hasta el final' }, { id: '1', label: 'Estreno los nuevos' }, { id: '2', label: 'Se los regalo al juvenil' }] }],
    ends: ['Otra vuelta de cinta. Las supersticiones no se discuten.', 'El primer balón se te queda pegado. No estaba tan mal la idea.', 'Los mira como si fueran de oro. Mañana llega el primero a entrenar.'], fx: [{ morale: 5 }, { form: 0.1 }, { dressingRoom: 5, charisma: 1 }] },
  { id: 'soledad', role: 'POR', cues: [
    { at: 'campo', with: ['yo', 'entre'], shot: 'general', title: 'Un sitio solitario', say: 'Al otro lado, diez compañeros juegan un rondo y se ríen. Tú paras un balón detrás de otro.' },
    { by: 'entre', say: 'Quien se pone ahí decide un partido y no lo celebra nadie. ¿Lo llevas bien?', ask: [{ id: '0', label: 'Es lo que elegí' }, { id: '1', label: '¿Puedo ir al rondo?' }, { id: '2', label: 'Que tiren más fuerte' }] }],
    ends: ['Asiente. Los buenos contestan eso.', 'Vas, y no pierdes ni un balón con el pie. Alguno se sorprende.', 'Tiran más fuerte. Te duelen las manos y te gusta.'], fx: [{ coach: 4, morale: 2 }, { dressingRoom: 5 }, { form: 0.13, energy: -5 }] },
  { id: 'penaltis-mano', role: 'POR', cues: [
    { at: 'campo', night: true, with: ['yo', 'mate', 'capi'], shot: 'general', title: 'Te apuesto la cena', say: '{mate} coloca el balón a once metros. Detrás se ha juntado todo el equipo.' },
    { by: 'mate', say: 'Cinco penaltis. Si paras dos, pago yo. ¿A dónde te vas a tirar?', ask: [{ id: '0', label: 'Esperar hasta el final' }, { id: '1', label: 'Hablarle antes de cada tiro' }] }],
    ends: ['Paras tres. Eliges el restaurante más caro que conoces.', 'Le cuentas lo de su última pena máxima. Tira dos fuera sin que la toques.'], fx: [{ form: 0.12, dressingRoom: 3, energy: -3 }, { charisma: 3, dressingRoom: 3, energy: -3 }] },
  // Defensa
  { id: 'marca', role: 'DEF', cues: [
    { at: 'despacho', with: ['entre', 'yo'], by: 'entre', shot: 'general', title: 'Un encargo', say: 'El delantero del próximo partido lleva semanas marcando siempre. Tú decides cómo lo hacemos.', ask: [{ id: '0', label: 'Es mío: uno contra uno' }, { id: '1', label: 'Lo cubrimos entre dos' }, { id: '2', label: 'Que no le llegue el balón' }] }],
    ends: ['Te da un USB con todos sus goles. Te lo sabes de memoria antes de cenar.', 'Ensayáis la ayuda hasta que sale sin hablar.', 'Dibuja tres flechas en la pizarra. Las tres salen de tu nombre.'], fx: [{ coach: 3, morale: 4 }, { dressingRoom: 4, coach: 2 }, { coach: 4, form: 0.06 }] },
  { id: 'nadie-ve', role: 'DEF', cues: [
    { at: 'fuera', with: ['yo', 'peque', 'hincha'], shot: 'general', title: 'Una camiseta con tu nombre', say: 'Casi todas llevan el nombre del delantero. Entre la gente, una lleva el tuyo.' },
    { by: 'peque', say: 'Yo también quito balones. Los goles los mete cualquiera.', ask: [{ id: '0', label: 'Le das la tuya' }, { id: '1', label: 'Le enseñas un truco' }] }],
    ends: ['Le llega hasta los tobillos. Sale en todos los periódicos.', '«Mira al balón, no a los pies». Lo repite en voz baja para no olvidarlo.'], fx: [{ fans: 7, morale: 2 }, { fans: 3, morale: 5 }] },
  { id: 'corte', role: 'DEF', cues: [
    { at: 'campo', with: ['yo', 'joven', 'entre'], shot: 'general', title: 'Demasiado fuerte', say: 'Una entrada limpia, pero dura. El juvenil se queda en el suelo un segundo más de la cuenta.', pose: { joven: 'cojea' } },
    { by: 'entre', say: 'Aquí se entrena como se juega. Pero sin romper a nadie.', ask: [{ id: '0', label: 'Le ayudas a levantarse' }, { id: '1', label: 'Que se acostumbre' }] }],
    ends: ['Al final del entrenamiento te pide que le enseñes a meter el cuerpo.', 'En la siguiente te busca él. Y te la quita. Bien hecho.'], fx: [{ dressingRoom: 5 }, { coach: 2, dressingRoom: -3, form: 0.06 }] },
  // Medio y ataque
  { id: 'botas-oro', role: 'ATA', cues: [
    { at: 'vestuario', with: ['yo', 'agente'], by: 'agente', shot: 'general', title: 'Botas doradas', holds: { agente: 'caja' }, say: 'Edición especial. Solo hay un par como este. Brillan tanto que se ven desde el satélite.', ask: [{ id: '0', label: 'Al partido con ellas' }, { id: '1', label: 'Las negras de siempre' }, { id: '2', label: 'Subastarlas para el barrio' }] }],
    ends: ['Todo el estadio te mira los pies. Más te vale meterla.', 'El capitán te guiña un ojo. En su época todas eran negras.', 'Pagan una barbaridad. El barrio estrena vestuarios.'], fx: [{ fans: 5, charisma: 2, dressingRoom: -2 }, { dressingRoom: 4, coach: 2 }, { fans: 5, innerCircle: 4 }] },
  { id: 'falta-quien', role: 'ATA', cues: [
    { at: 'campo', with: ['yo', 'capi', 'entre'], shot: 'general', title: '¿Quién la tira?', say: 'Falta en la frontal. En el entrenamiento, pero falta. El capitán ya tiene el balón en las manos.' },
    { by: 'capi', say: 'Llevo ocho años tirándolas. ¿Por qué iba a dártela?', pose: { capi: 'cruzado' }, ask: [{ id: '0', label: 'El que la meta, se la queda' }, { id: '1', label: 'Es suya: aprendo mirando' }, { id: '2', label: 'Porque la meto' }] }],
    ends: ['Uno cada uno. A la séptima ronda oscurece y sigue sin haber ganador.', 'Te enseña dónde apoya el pie. Son dos centímetros. Lo cambian todo.', 'La mete. Tú, no lo decimos.'], fx: [{ form: 0.12, energy: -4, dressingRoom: 2 }, { dressingRoom: 5, form: 0.06 }, { charisma: 3, dressingRoom: -3 }] },
  { id: 'sequia', role: 'ATA', when: 'mal', cues: [
    { at: 'campo', night: true, with: ['yo', 'entre'], shot: 'general', title: 'La portería se encoge', say: 'Poste, portero, fuera, poste. Tampoco hoy quiere entrar.' },
    { by: 'entre', say: 'Los goles son como el autobús. Tardan y luego vienen tres. ¿Qué necesitas?', ask: [{ id: '0', label: 'Tirar hasta que entre' }, { id: '1', label: 'Un día sin balón' }, { id: '2', label: 'Que confíe en mí' }] }],
    ends: ['Entra a la noventa y uno. La celebras como una final.', 'Mar, silencio y ni un balón cerca. Vuelves con ganas.', '«El sábado juegas. Y el otro también».'], fx: [{ form: 0.2, energy: -8 }, { morale: 7, energy: 5 }, { coach: 3, morale: 4 }] },
];
