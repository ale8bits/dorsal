import type { DramaEffects, Tale } from '../types/index.ts';

/** Historias de jugador: dos decisiones seguidas, y lo que eliges se queda en tus piernas.
 *  Voces: yo, mate, capi, joven, entre, madre, padre, dani, peque, hincha, médico, agente, presi, rival. */
export const TALES: readonly Tale<DramaEffects>[] = [
  { id: 'llave', when: 'inicio', cues: [
    { at: 'campo', night: true, with: ['yo', 'hincha'], shot: 'general', title: 'La llave del campo', sound: 'puerta', say: 'Todos se han ido. Quien cuida el césped apaga las luces y se queda mirándote.' },
    { by: 'hincha', say: 'Treinta años aquí. ¿Sabes quiénes me pedían la llave? Los que luego salían en los cromos. Toma. ¿Qué harás con ella?' }],
  turns: [
    { label: 'Entrenar antes que nadie', cues: [{ at: 'campo', with: ['yo'], shot: 'general', say: 'Seis de la mañana. El rocío, una bolsa de balones y nadie que te vea fallar.' }, { by: 'yo', say: '(Una hora. Solo una cosa. ¿Cuál?)' }], picks: [
      { label: 'Carreras hasta la valla', end: 'Al mes, la valla está más cerca.', fx: { learn: { pace: 0.8 }, energy: -6 } },
      { label: 'Pases contra el muro', end: 'El muro siempre la devuelve. Ya no miras el balón: miras el ladrillo.', fx: { learn: { passing: 0.9 }, energy: -4 } },
      { label: 'Tiros, hasta vaciar la bolsa', end: 'La bolsa se vacía dos veces. El último entra por donde querías.', fx: { learn: { finishing: 0.8 }, energy: -5 } }] },
    { label: 'Traer al más joven', cues: [{ at: 'campo', with: ['yo', 'joven'], shot: 'general', say: '{joven} llega con legañas y una bota sin atar.' }, { by: 'joven', say: '¿Por qué yo? Si casi no me hablas.' }], picks: [
      { label: 'Porque me recuerdas a mí', end: 'No contesta. Al día siguiente llega antes que tú.', fx: { dressingRoom: 7, learn: { vision: 0.5 } } },
      { label: 'Porque alguien tiene que pasármela', end: 'Se ríe. Cien centros después ya no se ríe nadie.', fx: { dressingRoom: 3, learn: { positioning: 0.7 }, energy: -4 } }] }] },
  { id: 'banquillo', when: 'banca', cues: [
    { at: 'estadio', with: ['entre', 'yo', 'capi'], shot: 'general', title: 'Desde el banquillo', say: 'Minuto ochenta. Llevas una hora calentando y nadie dice tu nombre.' },
    { by: 'capi', say: 'Yo pasé un año entero ahí. Hay dos formas de mirar un partido desde esa silla.' }],
  turns: [
    { label: 'Estudiar el partido', cues: [{ shot: 'general', with: ['yo', 'entre'], say: 'Te sientas junto a la pizarra. El entrenador lo nota.' }, { by: 'entre', say: 'A ver. ¿Qué ves?' }], picks: [
      { label: 'Hay un hueco a su espalda', end: 'Asiente despacio. «Apúntalo. El próximo día lo buscas tú».', fx: { coach: 7, learn: { vision: 0.9 } } },
      { label: 'Llegamos tarde a todo', end: '«Por fin alguien lo dice». Te mueve una ficha: la tuya.', fx: { coach: 5, learn: { positioning: 0.9 } } }] },
    { label: 'Calentar con rabia', cues: [{ shot: 'medio', with: ['yo', 'hincha'], say: 'Corres por la banda como si ya jugaras. La grada se gira.' }, { by: 'hincha', say: '¡Que salga! ¡Que salga!' }], picks: [
      { label: 'Otra carrera, más fuerte', end: 'No sales. Pero mañana las piernas lo recuerdan.', fx: { fans: 4, learn: { stamina: 0.9 }, energy: -6 } },
      { label: 'Pedirle que te saque', end: 'Te mira un segundo largo. «El domingo». Y el domingo llega.', fx: { coach: -2, morale: 7, form: 0.08 } }] }] },
  { id: 'sequia', when: 'seco', role: 'ATA', cues: [
    { at: 'barrio', night: true, with: ['yo', 'dani'], shot: 'general', title: 'La portería de garaje', say: 'No entra. Ni de cerca. Dani te ha traído donde empezó todo: una puerta de garaje con dos palos pintados.' },
    { by: 'dani', say: 'Aquí metías trescientos al día. ¿Qué ha cambiado? La puerta es la misma.' }],
  turns: [
    { label: 'Tirar sin pensar', cues: [{ with: ['yo', 'dani', 'peque'], shot: 'general', say: 'El ruido despierta al barrio. Una niña se pone de portera sin preguntar.' }, { by: 'peque', say: 'Siempre tiras al mismo lado. Ya me lo sé.' }], picks: [
      { label: 'Cambiar de lado', end: 'Te para seis. Luego ninguno. «Ahora sí», dice, y se va a cenar.', fx: { learn: { finishing: 1 }, fans: 2 } },
      { label: 'Amagar y esperar', end: 'Cae al suelo riéndose. Tú también. Hacía semanas.', fx: { learn: { dribbling: 0.9 }, morale: 5 } }] },
    { label: 'Contarle qué te pasa', cues: [{ by: 'yo', shot: 'cerca', say: 'Cuando me llega, oigo a toda la grada.' }, { by: 'dani', say: 'Pues oye solo una cosa. ¿Cuál?' }], picks: [
      { label: 'El bote del balón', end: 'Cierras los ojos. Bota, bota, bota. Gol en el garaje.', fx: { morale: 9, form: 0.12 } },
      { label: 'Al que viene libre', end: '«Entonces pásala», dice. No es mala idea.', fx: { learn: { passing: 0.7 }, dressingRoom: 4 } }] }] },
  { id: 'pozo', when: 'mal', cues: [
    { at: 'vestuario', with: ['capi', 'yo', 'joven'], shot: 'general', title: 'Nadie se ducha', say: 'Otra derrota. Diez minutos después siguen todos sentados, con las botas puestas.', pose: { capi: 'sentado', joven: 'hundido' } },
    { by: 'capi', say: 'Yo ya he gastado todos mis discursos. ¿Alguien?' }],
  turns: [
    { label: 'Levantarte y hablar', cues: [{ by: 'yo', shot: 'cerca', say: 'Yo no quiero un discurso. Quiero que…' }, { shot: 'general', say: 'Te miran todos. Ahora hay que acabar la frase.' }], picks: [
      { label: '«…nos gritemos en el campo»', end: 'Desde ese día se os oye desde la calle. Y se defiende mejor.', fx: { dressingRoom: 6, learn: { positioning: 0.6 }, charisma: 2 } },
      { label: '«…alguien me diga qué hago mal»', end: 'Silencio. Luego hablan cinco a la vez. Duele. Sirve.', fx: { morale: -3, dressingRoom: 5, learn: { vision: 1 } } }] },
    { label: 'Volver al campo sin decir nada', cues: [{ at: 'campo', night: true, with: ['yo'], shot: 'general', say: 'Sales solo. Al rato se oyen más tacos por el túnel.' }, { with: ['yo', 'capi', 'joven'], by: 'capi', say: '¿Qué hacemos?' }], picks: [
      { label: 'Correr hasta que se pase', end: 'No se pasa. Pero nadie se para primero.', fx: { learn: { stamina: 0.9 }, dressingRoom: 4, energy: -9 } },
      { label: 'Un rondo, como de niños', end: 'A los diez minutos alguien se ríe. Era eso lo que faltaba.', fx: { morale: 7, learn: { passing: 0.6 } } }] }] },
  { id: 'nube', when: 'bien', cues: [
    { at: 'cena', night: true, with: ['yo', 'agente', 'mate'], shot: 'general', title: 'La mejor mesa', say: 'Todo sale bien. Os han dado la mejor mesa sin pedirla y nadie os trae la cuenta.' },
    { by: 'agente', say: 'Mañana hay una fiesta. Va todo el mundo. Y tú ahora eres todo el mundo.' }],
  turns: [
    { label: 'Ir, pero un rato', cues: [{ at: 'calle', night: true, with: ['yo', 'mate'], shot: 'general', say: 'Un rato son las dos. En la puerta hay cuatro cámaras.', sound: 'flash' }, { by: 'mate', say: 'Hay salida por la cocina. Tú decides.' }], picks: [
      { label: 'Por delante, sonriendo', end: 'Portada. Media ciudad te adora y tu entrenador compra el periódico.', fx: { charisma: 5, fans: 5, coach: -5, energy: -6 } },
      { label: 'Por la cocina', end: 'Salís con un táper de croquetas. La mejor parte de la noche.', fx: { dressingRoom: 6, energy: -4, morale: 3 } }] },
    { label: 'Mañana entreno', cues: [{ at: 'campo', with: ['yo', 'entre'], shot: 'general', say: 'A la mañana siguiente sois dos. El otro es tu entrenador, con dos cafés.' }, { by: 'entre', say: 'Cuando todo sale es cuando se aprende. ¿Qué te falta?' }], picks: [
      { label: 'La pierna mala', end: 'Una hora de pierna mala. Al final ya es solo la otra pierna.', fx: { coach: 5, learn: { finishing: 0.5, passing: 0.5 } } },
      { label: 'Aguantar los choques', end: 'Te empuja él mismo. A la décima ya no te mueve.', fx: { coach: 5, learn: { strength: 0.9 }, energy: -4 } }] }] },
  { id: 'nieve', when: 'invierno', cues: [
    { at: 'fuera', rain: true, with: ['yo', 'padre', 'madre'], shot: 'general', title: 'Invierno', say: 'El partido más frío del año. Tu familia ha venido sin avisar: seis horas de carretera.' },
    { by: 'madre', say: 'No veníamos a verte jugar. Veníamos a verte a ti. ¿Comes bien?' }],
  turns: [
    { label: 'Decir la verdad', cues: [{ at: 'casa', night: true, with: ['yo', 'madre', 'padre'], by: 'yo', shot: 'medio', say: 'Como cualquier cosa. Y duermo mal.' }, { by: 'madre', say: 'Abre esa maleta.' }], picks: [
      { label: 'Aprender a cocinar con ella', end: 'Cuatro platos. Los mismos cuatro todo el invierno. Las piernas lo agradecen.', fx: { learn: { stamina: 0.8 }, innerCircle: 6 } },
      { label: 'Dormir, que cocine ella', end: 'Once horas. Cuando despiertas hay comida para un mes, con etiquetas.', fx: { energy: 14, innerCircle: 5, morale: 4 } }] },
    { label: 'Todo bien, mamá', cues: [{ with: ['yo', 'padre'], by: 'padre', shot: 'medio', say: 'Tu madre no se lo cree. Yo tampoco. Ven, que te enseño una cosa que no te enseñé.' }, { shot: 'general', say: 'Saca un balón viejo del maletero.' }], picks: [
      { label: 'Jugar uno contra uno', end: 'Hace trampas. Siempre ha hecho trampas. Aprendes dos.', fx: { learn: { dribbling: 0.9 }, innerCircle: 5 } },
      { label: 'Practicar su falta famosa', end: 'Dos pasos, el pie de lado. No era mentira: entraba.', fx: { learn: { setPieces: 1.2 }, innerCircle: 5 } }] }] },
  { id: 'vacio', when: 'cansado', cues: [
    { at: 'clinica', with: ['yo', 'médico'], shot: 'general', title: 'Los números no mienten', say: 'Una pantalla llena de líneas rojas. Son tus piernas.' },
    { by: 'médico', say: 'Con esto, la mayoría pide descanso. Tú no has dicho nada. ¿Por qué?' }],
  turns: [
    { label: 'Porque me quitan el sitio', cues: [{ by: 'médico', say: 'Te lo quitará una lesión. Te ofrezco un trato.' }, { shot: 'general', say: 'Abre un cajón. Dentro hay una libreta y un gorro de baño.' }], picks: [
      { label: 'La piscina, a las siete', end: 'Nadas fatal. Sales nuevo.', fx: { energy: 12, learn: { stamina: 0.5 } } },
      { label: 'La libreta: aprender a correr menos', end: 'Apuntas cada carrera inútil. Eran muchas.', fx: { energy: 6, learn: { positioning: 0.9 } } }] },
    { label: 'Porque no me he dado cuenta', cues: [{ by: 'médico', say: 'Eso me preocupa más. ¿Cuánto hace que no apagas el teléfono?' }, { by: 'yo', shot: 'cerca', say: '(No te acuerdas.)' }], picks: [
      { label: 'Dárselo dos días', end: 'Dos días. El mundo sigue igual. Tú no.', fx: { energy: 16, press: -3, morale: 5 } },
      { label: 'Apagarlo solo de noche', end: 'La primera noche cuesta. La quinta ni te acuerdas.', fx: { energy: 9, morale: 3 } }] }] },
  { id: 'pulso', when: 'derbi', cues: [
    { at: 'calle', night: true, with: ['yo', 'rival'], shot: 'general', title: 'La víspera', say: 'Mañana, el partido que para la ciudad. En el semáforo, al otro lado, está {nemesis}.' },
    { by: 'rival', say: 'Vaya. ¿Tampoco puedes dormir?' }],
  turns: [
    { label: 'Invitarle a un helado', cues: [{ shot: 'medio', say: 'Un banco, dos helados y ningún fotógrafo. Nadie lo creería.' }, { by: 'rival', say: 'Te voy a decir una cosa tuya que odio. Luego tú una mía.' }], picks: [
      { label: 'Escucharle bien', end: '«Nunca miras antes de recibir». Tiene razón. Qué rabia.', fx: { learn: { vision: 1 }, morale: 2 } },
      { label: 'Decirle que mañana lo verá', end: 'Se ríe con la boca llena. «Eso espero».', fx: { form: 0.1, charisma: 2 } }] },
    { label: 'Mirarle y seguir andando', cues: [{ with: ['yo', 'hincha'], shot: 'general', say: 'Dos calles más allá, cuarenta personas cantan tu nombre en una plaza.' }, { by: 'hincha', say: '¡Dinos algo para mañana!' }], picks: [
      { label: 'Cantar con ellos', end: 'Te quedas sin voz. Mañana la ponen ellos.', fx: { fans: 9, energy: -4 } },
      { label: '«Mañana corro por todos»', end: 'Ahora hay que cumplirlo. Y las piernas lo saben.', fx: { fans: 5, learn: { stamina: 0.6 }, form: 0.05 } }] }] },
  { id: 'pared-portero', role: 'POR', cues: [
    { at: 'campo', with: ['yo', 'entre'], shot: 'general', title: 'Con los ojos tapados', say: 'El entrenador trae una venda y un saco de balones.' },
    { by: 'entre', say: 'Los buenos porteros la ven. Los muy buenos la oyen. ¿Te fías de mí?' }],
  turns: [
    { label: 'Ponerte la venda', cues: [{ shot: 'cerca', by: 'yo', say: '(Un paso. Otro. El golpe seco de la bota.)' }, { by: 'entre', shot: 'medio', say: '¿Izquierda o derecha? ¡Ya!' }], picks: [
      { label: 'Fiarte del oído', end: 'La tocas. Sin verla. Hay un silencio precioso.', fx: { learn: { goalkeeping: 1 }, coach: 4 } },
      { label: 'Salir a por él', end: 'Le tiras al suelo. «Eso también vale», dice desde abajo.', fx: { learn: { positioning: 1 }, coach: 3 } }] },
    { label: 'Mejor con los ojos abiertos', cues: [{ by: 'entre', say: 'Pues entonces, con los pies. Hoy el portero es uno más.' }, { shot: 'general', with: ['yo', 'mate', 'entre'], say: 'Un rondo. Tú en medio. Nadie tiene piedad.' }], picks: [
      { label: 'Jugarla siempre en corto', end: 'Fallas las diez primeras. Las cien siguientes, no.', fx: { learn: { passing: 1.1 }, dressingRoom: 3 } },
      { label: 'Buscar al de lejos', end: 'Setenta metros, al pecho. Alguien aplaude en la lavandería.', fx: { learn: { vision: 1 }, fans: 2 } }] }] },
  { id: 'barrera', role: 'POR', when: 'mal', cues: [
    { at: 'estadio', night: true, with: ['yo'], shot: 'general', title: 'El gol de ayer', say: 'El estadio vacío. Te pones donde estabas ayer, cuando entró.' },
    { with: ['yo', 'capi'], by: 'capi', enter: ['capi'], say: 'Sabía que estarías aquí. Yo lo vi desde atrás. ¿Lo repetimos o lo enterramos?' }],
  turns: [
    { label: 'Repetirlo cien veces', cues: [{ shot: 'general', say: 'Mismo sitio, mismo balón, mismo golpeo.' }, { by: 'capi', say: 'Otra vez entra. ¿Qué cambias?' }], picks: [
      { label: 'Un paso adelante', end: 'El paso era la respuesta. Un solo paso.', fx: { learn: { positioning: 1 }, energy: -5 } },
      { label: 'Saltar antes', end: 'A la noventa la sacas con las uñas.', fx: { learn: { goalkeeping: 0.9 }, energy: -6 } }] },
    { label: 'Enterrarlo', cues: [{ by: 'capi', say: 'Mi padre enterraba los goles de verdad. Con pala.' }, { shot: 'general', say: 'Detrás de la portería hay un trozo de tierra blanda.' }], picks: [
      { label: 'Cavar un agujero', end: 'Entierras una entrada rota. Nadie lo sabrá nunca. Duermes del tirón.', fx: { morale: 11, dressingRoom: 4 } },
      { label: 'Reírte e ir a cenar', end: 'Pagas tú. Ya no duele tanto.', fx: { morale: 7, dressingRoom: 6 } }] }] },
  { id: 'cerrojo', role: 'DEF', cues: [
    { at: 'campo', with: ['yo', 'mate', 'joven'], shot: 'general', title: 'El juego del cerrojo', say: 'Hay una regla nueva: quien defiende no sale hasta robar tres seguidas. Te ha tocado.' },
    { by: 'mate', say: 'El récord son cuarenta minutos. De sufrir, digo.' }],
  turns: [
    { label: 'Ir fuerte desde el principio', cues: [{ shot: 'general', say: 'Dos robos en un minuto. Falta uno y ya saben cómo entras.' }, { by: 'joven', say: 'Ven. Ven, que te la enseño.' }], picks: [
      { label: 'Entrar con todo', end: 'Balón limpio. Se oye el golpe hasta en las oficinas.', fx: { learn: { tackling: 1 }, energy: -4 } },
      { label: 'Meter el cuerpo', end: 'No le quitas el balón: le quitas el sitio.', fx: { learn: { strength: 1 }, energy: -4 } }] },
    { label: 'Esperar el error', cues: [{ shot: 'general', say: 'Diez minutos sin moverte casi. Empiezan a ponerse nerviosos.' }, { by: 'yo', shot: 'cerca', say: '(Ese siempre mira antes de pasar.)' }], picks: [
      { label: 'Cortar el pase', end: 'Tres seguidas sin mancharte. «Eso no vale», protestan. Vale.', fx: { learn: { positioning: 1 } } },
      { label: 'Robar y salir jugando', end: 'Cruzas el campo entero. Ahora eres tú quien enseña.', fx: { learn: { dribbling: 0.5, passing: 0.6 }, morale: 3 } }] }] },
  { id: 'ultima', when: 'final', cues: [
    { at: 'bus', night: true, with: ['yo', 'capi'], shot: 'general', title: 'Lo que queda', say: 'Quedan pocas fechas. {capi} va contando farolas, como cada año.' },
    { by: 'capi', say: 'Cuando acabe esto, todos recordarán una sola cosa de ti este curso. ¿Cuál quieres que sea?' }],
  turns: [
    { label: 'Que nunca me escondí', cues: [{ by: 'capi', say: 'Entonces pide el balón cuando queme. Ahí casi todos miran al suelo.' }, { at: 'campo', with: ['yo', 'capi'], shot: 'general', say: 'Al día siguiente, los balones que queman son para ti.' }], picks: [
      { label: 'Ensayar la jugada a balón parado', end: 'Cien faltas. Las últimas diez ni las miras: suenan bien.', fx: { learn: { setPieces: 1.1 }, charisma: 2 } },
      { label: 'Pedirla entre tres rivales', end: 'Te la quitan mucho. Cada día un poco menos.', fx: { learn: { dribbling: 0.8 }, energy: -4 } }] },
    { label: 'Que hice mejores a los demás', cues: [{ by: 'capi', say: 'Eso no sale en los periódicos. Pero lo saben todos los de este autobús.' }, { with: ['yo', 'capi', 'joven'], shot: 'general', say: '{joven} finge dormir dos filas más atrás.' }], picks: [
      { label: 'Sentarte a su lado', end: 'Habláis hasta el último peaje. Mañana jugará sin miedo.', fx: { dressingRoom: 8, charisma: 2 } },
      { label: 'Repasar juntos las jugadas', end: 'Con tapones de botella, sobre la bandeja. Encajan todas.', fx: { dressingRoom: 4, learn: { vision: 0.8 } } }] }] },
];
