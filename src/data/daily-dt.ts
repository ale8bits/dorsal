import { DAILY_DT_MORE } from './daily-more.ts';
import type { Effect } from '../config/press.ts';
import type { Daily, GroupPlanId, Script } from '../types/index.ts';

/** El día a día de quien entrena. Voces: yo, capi, joven, él, otro, presi, director, ayudante, médico, hincha, prensa1, leyenda. */
export const DAILY_DT: readonly Daily<Effect>[] = [
  ...DAILY_DT_MORE,
  { id: 'taquilla', cues: [
    { at: 'vestuario', with: ['él', 'otro', 'yo'], shot: 'general', title: 'La taquilla de la ventana', sound: 'puerta', say: '{who} ha dejado sus cosas en la taquilla de {other}. Es la que da a la ventana. Es la buena.' },
    { by: 'otro', say: 'Míster, dígale algo. Esa taquilla es mía desde hace años.', pose: { otro: 'cruzado', él: 'palma' }, ask: [{ id: '0', label: 'Quien llegó antes, elige' }, { id: '1', label: 'Se la juegan a penaltis' }, { id: '2', label: 'Sois adultos, arregladlo' }] }],
    ends: ['Un minuto de silencio, y la bolsa cambia de sitio.', 'Media plantilla sale a mirar. Gana quien gana y todos vuelven riéndose.', 'La arreglan a su manera: ahora hay dos taquillas en la ventana y ninguna puerta.'], fx: [{ other: 7, who: -4 }, { team: 3, legs: -1 }, { team: -1 }] },
  { id: 'tarde', cues: [
    { at: 'campo', with: ['yo', 'él', 'ayudante'], shot: 'general', title: 'Veinte minutos tarde', say: '{who} entra corriendo, con una bota en la mano. Todos han parado para mirar qué haces.', enter: ['él'] },
    { by: 'él', say: 'El despertador, míster. Le juro que ha sido el despertador.', ask: [{ id: '0', label: 'Vueltas al campo' }, { id: '1', label: 'Paga el desayuno de todos' }, { id: '2', label: '¿Va todo bien en casa?' }] }],
    ends: ['Doce vueltas. A la undécima alguien le aplaude.', 'Churros para treinta. Nadie quiere que vuelva a llegar pronto.', 'Tarda en contestar. No era el despertador. Habláis un buen rato.'], fx: [{ who: -4, team: 1, board: 1 }, { team: 3, who: 1 }, { who: 9 }] },
  { id: 'capitan-cafe', cues: [
    { at: 'pasillo', with: ['yo', 'capi'], shot: 'general', title: 'Dos cafés', say: '{capi} te espera con dos cafés de máquina. Mala señal: nunca invita.' },
    { by: 'capi', say: 'Hay gente que no entiende a qué jugamos. Yo se lo explico, pero prefiero que lo haga usted.', ask: [{ id: '0', label: 'Mañana, pizarra para todos' }, { id: '1', label: 'Uno por uno, en mi despacho' }, { id: '2', label: 'Explícaselo tú' }] }],
    ends: ['Dos horas de flechas y preguntas. Al final, hasta el utillero sabe cubrir un córner.', 'Diez conversaciones cortas. Alguna vale por todo el mes.', 'Se le hincha un poco el pecho. Para eso lleva el brazalete.'], fx: [{ known: 9, legs: 2, team: -1 }, { known: 4, team: 2 }, { team: 2, board: -1 }] },
  { id: 'suplente', cues: [
    { at: 'despacho', with: ['yo', 'él'], by: 'él', shot: 'general', title: 'Alguien llama a la puerta', sound: 'puerta', say: 'No vengo a protestar. Vengo a preguntar qué me falta para jugar más.', ask: [{ id: '0', label: 'Ser constante. Te lo enseño' }, { id: '1', label: 'Nada: tu turno llega' }, { id: '2', label: 'Ganarle el sitio a otro' }] }],
    ends: ['Ponéis un vídeo. Toma notas. Nadie toma notas.', 'Sale sonriendo. Ahora tienes que cumplirlo.', 'Al día siguiente entrena como si hubiera una final.'], fx: [{ who: 7, known: 2 }, { who: 9, promise: true }, { who: 3, team: 1 }] },
  { id: 'pintada', when: 'mal', cues: [
    { at: 'fuera', night: true, with: ['yo', 'director'], shot: 'general', title: 'Pintura fresca', say: 'En el muro del estadio alguien ha escrito tu nombre. No es un cumplido.' },
    { by: 'director', say: 'Mañana a primera hora estará limpio. ¿Quieres que llame a alguien?', ask: [{ id: '0', label: 'Dejadla: que la vean todos' }, { id: '1', label: 'La limpio yo' }, { id: '2', label: 'Que se limpie y ya' }] }],
    ends: ['El equipo pasa por delante cada mañana. Nadie dice nada. Corren más.', 'Alguien te hace una foto con el cubo. Vale más que diez ruedas de prensa.', 'Por la mañana el muro está blanco. Tú te acuerdas igual.'], fx: [{ team: 4, board: -1 }, { fans: 7, fame: 1 }, { board: 1 }] },
  { id: 'cancion', when: 'bien', cues: [
    { at: 'estadio', with: ['yo', 'ayudante', 'hincha'], shot: 'general', sound: 'ovacion', title: 'Una canción nueva', say: 'La grada ensaya algo. Tardas en entender la letra. Va sobre ti.', pose: { hincha: 'anima' } },
    { by: 'ayudante', say: 'Rima «{me}» con «corazón». No rima. Pero suena bien.', ask: [{ id: '0', label: 'Saludar a la grada' }, { id: '1', label: 'Señalar a los jugadores' }] }],
    ends: ['Levantas la mano un segundo. Suena el doble de fuerte.', 'Cambian la letra sobre la marcha. El vestuario lo oye.'], fx: [{ fans: 6 }, { team: 4, fans: 2 }] },
  { id: 'juvenil', cues: [
    { at: 'campo', with: ['yo', 'joven', 'capi'], shot: 'general', title: 'Un caño de más', say: '{joven} le ha tirado un caño al capitán. Y luego otro. El capitán ya no se ríe.', pose: { capi: 'encara' } },
    { by: 'joven', say: '¿Qué? Me dijo que jugara sin miedo.', ask: [{ id: '0', label: 'Inténtalo el domingo' }, { id: '1', label: 'Un poco de respeto' }, { id: '2', label: 'Capitán, quítesela' }] }],
    ends: ['Esa noche no duerme. De ilusión.', 'Baja la cabeza y pide perdón. Al capitán se le pasa enseguida.', 'Se la quita. Limpio. Todo el campo aplaude, el chaval también.'], fx: [{ team: 2, fans: 2 }, { team: 1, board: 1 }, { team: 3, legs: -1 }] },
  { id: 'cumple', cues: [
    { at: 'vestuario', with: ['capi', 'yo', 'joven'], shot: 'general', title: 'Se apaga la luz', confetti: true, say: 'Entras y está todo a oscuras. Piensas en una avería. Entonces empiezan a cantar.' },
    { by: 'capi', say: '¡Felicidades, míster! La tarta la ha hecho {joven}. Pruébela con cuidado.', holds: { joven: 'caja' }, ask: [{ id: '0', label: 'Dos trozos' }, { id: '1', label: 'Hoy no se entrena' }, { id: '2', label: 'Gracias. Y ahora, a correr' }] }],
    ends: ['Está salada. Te la comes entera.', 'Los gritos se oyen desde el aparcamiento.', 'Protestan con la boca llena. Corren con la boca llena.'], fx: [{ team: 3 }, { team: 6, legs: 6, known: -3, board: -1 }, { team: 1, legs: -2, known: 4 }] },
  { id: 'presi-once', cues: [
    { at: 'cena', night: true, with: ['presi', 'yo'], by: 'presi', shot: 'general', title: 'Cena con el presidente', say: 'No me meto en tu trabajo, ya lo sabes. Pero mi hijo dice que deberíamos jugar con tres atrás.' , ask: [{ id: '0', label: 'Que venga a verlo un día' }, { id: '1', label: 'Cambiar de tema' }, { id: '2', label: 'Explicarle por qué no' }] }],
    ends: ['Viene, se queda toda la sesión y sale convencido de lo contrario.', 'Habláis del vino. Mucho rato.', 'Usas el salero, dos copas y un trozo de pan. Lo entiende.'], fx: [{ board: 5, known: -1 }, { board: 1 }, { board: 3, fame: 1 }] },
  { id: 'vuelo', cues: [
    { at: 'aeropuerto', night: true, with: ['yo', 'capi', 'joven'], shot: 'general', title: 'Vuelo cancelado', holds: { yo: 'maleta', capi: 'maleta' }, say: 'Tormenta. No sale ningún avión hasta mañana. Veintitrés futbolistas miran un panel en rojo.' },
    { by: 'capi', say: '¿Y ahora qué, míster?', ask: [{ id: '0', label: 'Autobús toda la noche' }, { id: '1', label: 'Hotel y a dormir' }, { id: '2', label: 'Torneo de cartas aquí mismo' }] }],
    ends: ['Llegáis al amanecer, con el cuello torcido.', 'El director hace cuentas con cara de dolor. El equipo ronca.', 'A las cuatro de la mañana, el portero suplente es campeón del aeropuerto.'], fx: [{ legs: -5, board: 2 }, { legs: 4, pot: -0.15 }, { team: 6, legs: -4 }] },
  { id: 'rival-saludo', cues: [
    { at: 'prensa', with: ['yo', 'prensa1'], by: 'prensa1', shot: 'general', sound: 'flash', title: 'Una pregunta trampa', say: 'Dicen que {who} no te habla desde hace una semana. ¿Es verdad?', ask: [{ id: '0', label: 'Hablamos esta mañana' }, { id: '1', label: 'Lo del vestuario, en el vestuario' }, { id: '2', label: 'Pregúntale a él' }] }],
    ends: ['Es verdad. Hablasteis de pesca. Pero hablasteis.', 'Alguien cierra el cuaderno. En el vestuario lo agradecen.', 'Le preguntan. Contesta: «¿Que no le hablo? Si no se calla».'], fx: [{ who: 3, board: 1 }, { team: 4 }, { fans: 2, who: -2 }] },
  { id: 'examen', cues: [
    { at: 'bus', with: ['joven', 'yo'], shot: 'general', title: 'Un libro en el autobús', say: '{joven} intenta esconder un libro. Es de matemáticas.' },
    { by: 'joven', say: 'Tengo examen el lunes. Si suspendo, mi madre no me deja venir a jugar.', ask: [{ id: '0', label: 'Le ayudas tú' }, { id: '1', label: 'El fin de semana, a estudiar' }, { id: '2', label: 'Llamas a su madre' }] }],
    ends: ['Ninguno de los dos entiende el tercer ejercicio. Lo resuelve el portero.', 'Aprueba. Te manda una foto de la nota con siete exclamaciones.', 'Habla ella veinte minutos. Tú dices «sí, señora» nueve veces.'], fx: [{ team: 3 }, { team: 2, fans: 2, fame: 1 }, { team: 2, board: 1 }] },
  { id: 'pizarra-vacia', when: 'mal', cues: [
    { at: 'despacho', night: true, with: ['yo', 'ayudante'], shot: 'general', title: 'Las once de la noche', say: 'La pizarra está llena de flechas y ninguna te convence.' },
    { by: 'ayudante', say: '¿Y si el problema no está en la pizarra?', ask: [{ id: '0', label: 'Lo borras todo y a empezar' }, { id: '1', label: 'Repasar lo básico' }, { id: '2', label: 'Mañana, día libre' }] }],
    ends: ['Amanece. En la pizarra solo hay una flecha. Es la buena.', 'Pases cortos, distancias, ayudas. Aburrido. Funciona.', 'El teléfono no suena en todo el día. Vuelven con otra cara.'], fx: [{ known: -4, team: 5 }, { known: 9 }, { legs: 8, team: 3, board: -2 }] },
  { id: 'leyenda-visita', cues: [
    { at: 'vestuario', with: ['leyenda', 'yo', 'capi'], shot: 'general', title: 'La puerta se abre despacio', say: 'Entra alguien con setenta años y la misma mirada que en las fotos del pasillo.', sound: 'puerta' },
    { by: 'leyenda', say: 'Yo gané aquí con una pierna vendada. ¿Me dejas decirles una cosa?', ask: [{ id: '0', label: 'El vestuario es suyo' }, { id: '1', label: 'Mejor una foto' }] }],
    ends: ['Habla dos minutos. Cuando se va, nadie se atreve a sentarse en su sitio.', 'Se la hace con todos, uno por uno. Con el portero, dos.'], fx: [{ team: 6, fans: 2 }, { fans: 3, team: 2 }] },
];

/** Los planes con el grupo: cómo se ven. */
export const GROUP_PLANS: Record<GroupPlanId, { icon: string; name: string; text: string; cues: Script }> = {
  asado: { icon: '🔥', name: 'Asado en tu casa', text: 'Une al grupo. Al día siguiente pesan las piernas.', cues: [
    { at: 'casa', with: ['yo', 'capi', 'joven'], shot: 'general', title: 'Asado', say: 'Humo, niños corriendo y alguien que asegura que él sí sabe hacer brasas.' }, { by: 'capi', say: 'Míster, la carne muy bien. La música, para hablarlo.', pose: { joven: 'saltos' } }] },
  video: { icon: '📽️', name: 'Tarde de vídeo', text: 'Aprenden tu dibujo. Les aburre un poco.', cues: [
    { at: 'despacho', night: true, with: ['yo', 'ayudante', 'capi'], shot: 'general', title: 'Tarde de vídeo', say: 'Persianas bajadas. En la pantalla, los once vistos desde muy arriba.' }, { by: 'yo', say: 'Mirad el hueco. Otra vez. Ahí. ¿Quién tenía que estar ahí?', pose: { capi: 'cabizbajo' } }] },
  libre: { icon: '🏖️', name: 'Día libre', text: 'Recuperan energía. La directiva pone mala cara.', cues: [
    { at: 'fuera', with: ['capi', 'joven', 'yo'], shot: 'general', title: 'Día libre', say: 'Salen del aparcamiento en fila, tocando el claxon.' }, { by: 'joven', say: '¿Mañana también, míster?' }, { by: 'yo', say: 'Mañana, a las nueve.' }] },
  montana: { icon: '⛰️', name: 'Convivencia en la montaña', text: 'Lo que más une. Cuesta dinero para fichar.', cues: [
    { at: 'bus', with: ['yo', 'capi'], shot: 'general', title: 'Sin cobertura', say: 'Dos horas de curvas. Al llegar no hay cobertura. Al principio cunde el pánico.' }, { at: 'cena', night: true, with: ['capi', 'yo', 'joven'], by: 'capi', say: 'Hacía años que no hablábamos tanto. Será porque los móviles no van.' }] },
  reto: { icon: '🎯', name: 'Reto por equipos', text: 'Titulares contra suplentes. Suben el ánimo y el nivel de juego.', cues: [
    { at: 'campo', with: ['capi', 'joven', 'yo'], shot: 'general', sound: 'silbato', title: 'Titulares contra suplentes', say: 'Quien pierda recoge los balones un mes. De repente todos corren.' }, { by: 'joven', say: '¡Esa entró! ¡Míster, dígales que entró!', pose: { joven: 'saltos', capi: 'cruzado' } }] },
  hinchada: { icon: '🧣', name: 'Tarde con la afición', text: 'La grada lo agradece mucho. Firmar también cansa.', cues: [
    { at: 'fuera', with: ['capi', 'hincha', 'yo'], shot: 'general', sound: 'aplauso', title: 'Puertas abiertas', holds: { hincha: 'bufanda' }, say: 'La cola da la vuelta al estadio. Hay quien ha venido con tres generaciones.' }, { by: 'hincha', say: 'Mi abuela quiere una foto con usted. Dice que le recuerda a uno del sesenta y dos.' }] },
  verdades: { icon: '🗣️', name: 'Reunión sin filtros', text: 'Puede arreglar un mal momento o empeorarlo.', cues: [
    { at: 'vestuario', with: ['yo', 'capi', 'joven'], shot: 'general', sound: 'puerta', title: 'Sin filtros', say: 'Cierras la puerta. «Hoy no hablo yo. Hoy habláis vosotros».' }, { by: 'capi', say: 'Pues empiezo. Llevamos semanas sin mirarnos a la cara.', pose: { joven: 'cabizbajo' } }] },
  cantera: { icon: '🌱', name: 'Entrenar con la cantera', text: 'Gusta a la directiva y a la grada, y da frescura.', cues: [
    { at: 'campo', with: ['joven', 'yo', 'capi'], shot: 'general', title: 'Todos mezclados', say: 'Críos de quince años en cada equipo. Nadie quiere ser al que le hagan un caño.' }, { by: 'capi', say: 'El once ese… ¿cuántos años dice que tiene?' }] },
};
export const GROUP_END = { bien: 'Ha funcionado. Se nota en cómo se hablan.', mal: 'Se han dicho cosas que tardarán en olvidarse.', repe: 'Ya lo habían hecho hace poco: no hace el mismo efecto.' } as const;
