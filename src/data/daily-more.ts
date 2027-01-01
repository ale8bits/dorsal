import type { Effect } from '../config/press.ts';
import type { Daily, DramaEffects } from '../types/index.ts';

const ask = (...labels: string[]) => labels.map((label, i) => ({ id: String(i), label }));

/** Más día a día del jugador. */
export const DAILY_MORE: readonly Daily<DramaEffects>[] = [
  { id: 'ascensor', cues: [
    { at: 'pasillo', with: ['yo', 'presi'], shot: 'general', title: 'Atrapados', sound: 'puerta', say: 'El ascensor se para entre dos pisos. Dentro estáis tú y quien preside el club. Nadie más.' },
    { by: 'presi', say: 'Bueno… Pues ya que estamos. ¿Cómo lo ves todo?', ask: ask('Decirle la verdad', 'Hablar del tiempo', 'Pedirle un campo nuevo') }],
    ends: ['Veinte minutos. Sale sabiendo cosas que nadie le contaba.', 'Hace sol. Ha hecho sol toda la semana. Qué minutos tan largos.', 'Se ríe. Al mes siguiente llegan unas excavadoras.'], fx: [{ board: 6, coach: -1 }, { board: 1 }, { board: 3, charisma: 2 }] },
  { id: 'camisetas-mal', cues: [
    { at: 'vestuario', with: ['yo', 'mate', 'capi'], shot: 'general', title: 'Mal escrito', say: 'Ha llegado la ropa nueva. En tu espalda falta una letra. En la de {mate} sobran dos.' },
    { by: 'mate', say: 'Yo la llevo así. Es una señal.', ask: ask('Llevarla así también', 'Pedir que la cambien', 'Cambiárosla entre los dos') }],
    ends: ['Ese día sale todo bien. Ahora nadie deja que la arreglen.', 'La cambian en una hora. Queda perfecta y un poco aburrida.', 'En la foto oficial hay dos personas que no existen.'], fx: [{ fans: 4, morale: 3 }, { coach: 1 }, { dressingRoom: 5, press: -1 }] },
  { id: 'lluvia', cues: [
    { at: 'campo', with: ['yo', 'entre', 'joven'], shot: 'general', title: 'Cae de todo', say: 'Llueve tanto que no se ve la otra portería. El entrenador mira al cielo, y luego a vosotros.' },
    { by: 'entre', say: 'El que quiera, adentro. No pasa nada.', ask: ask('Quedarte entrenando', 'Adentro, a la pizarra', 'Tirarte al barro de cabeza') }],
    ends: ['Se quedan todos. Nadie quería ser el primero en irse.', 'Chocolate caliente y vídeo. También se aprende seco.', 'Ocho metros de plancha. El utillero no te habla en una semana.'], fx: [{ coach: 5, energy: -6, form: 0.06 }, { energy: 4, coach: 1 }, { dressingRoom: 6, energy: -3 }] },
  { id: 'taxi', cues: [
    { at: 'calle', night: true, with: ['yo', 'hincha'], shot: 'general', title: 'Carrera larga', say: 'Quien conduce el taxi te ha reconocido hace tres calles. Lleva tres calles pensando cómo decírtelo.' },
    { by: 'hincha', say: 'Yo a usted le quiero mucho, pero el domingo… ¿qué hizo el domingo?', ask: ask('Explicárselo bien', 'Darle la razón', 'Preguntarle qué haría') }],
    ends: ['Aparca y usáis el salpicadero de pizarra.', '«¡Lo sabía!» No te cobra.', 'Tiene un plan. Tiene un plan muy largo.'], fx: [{ fans: 4, form: 0.04 }, { fans: 5, morale: -1 }, { fans: 3, charisma: 2 }] },
  { id: 'siesta', cues: [
    { at: 'casa', with: ['yo', 'dani'], shot: 'general', title: 'La siesta', sound: 'puerta', say: 'Por fin, dos horas libres. Y entonces llama Dani a la puerta con una pelota.' },
    { by: 'dani', say: 'Diez minutos. Te lo juro. Diez.', ask: ask('Diez minutos', 'Siesta. Y punto', 'Que se eche siesta también') }],
    ends: ['Tres horas. Volvéis con las rodillas verdes.', 'Duermes como una piedra. Dani juega solo contra la pared.', 'Cuando despertáis es de noche y hay pizza.'], fx: [{ morale: 7, energy: -6 }, { energy: 8, innerCircle: -2 }, { energy: 5, innerCircle: 5 }] },
  { id: 'entrevista-cole', cues: [
    { at: 'prensa', with: ['yo', 'peque'], shot: 'general', title: 'Prensa muy joven', say: 'Hoy pregunta el periódico de un colegio. La periodista tiene nueve años y una libreta de unicornios.' },
    { by: 'peque', say: '¿Tú lloras cuando pierdes?', ask: ask('A veces, sí', 'Nunca delante de nadie', '¿Y tú cuando suspendes?') }],
    ends: ['Lo apunta despacio. «Mi hermano también. Se lo voy a decir».', 'Te mira muy seria. «Eso es que sí».', '«Yo no suspendo». Silencio. Te ha ganado.'], fx: [{ fans: 6, morale: 3 }, { press: 1 }, { charisma: 3, fans: 3 }] },
  { id: 'racha-amuleto', when: 'bien', cues: [
    { at: 'vestuario', with: ['yo', 'capi', 'mate'], shot: 'general', title: 'No lo laves', say: 'Lleváis semanas ganando y nadie ha lavado el brazalete. Huele. Huele mucho.' },
    { by: 'capi', say: 'Si lo lavamos y perdemos, será culpa tuya.', ask: ask('No se toca', 'A la lavadora', 'Comprar otro y callarse') }],
    ends: ['Lo guardan en una caja con agujeros.', 'Ganáis igual. Nadie lo reconoce.', 'Solo lo sabéis tú y el utillero. Morirá con vosotros.'], fx: [{ dressingRoom: 5 }, { dressingRoom: -1, coach: 3 }, { charisma: 3, morale: 2 }] },
  { id: 'autobus-mudo', when: 'mal', cues: [
    { at: 'bus', night: true, with: ['yo', 'capi', 'joven'], shot: 'general', title: 'Cuatro horas de vuelta', say: 'Nadie habla. Alguien llora bajito tres filas más atrás y todos fingís que no lo oís.' },
    { by: 'yo', say: '(Podrías hacer algo.)', ask: ask('Sentarte a su lado', 'Poner música', 'Mirar por la ventana') }],
    ends: ['No dices nada. Le das la mitad de tu bocadillo. Funciona.', 'Empieza uno a tararear. En la frontera cantáis todos.', 'Las luces pasan. Mañana será otro día.'], fx: [{ dressingRoom: 7, morale: 2 }, { dressingRoom: 4, morale: 4 }, { energy: 3 }] },
  { id: 'guante-nino', role: 'POR', cues: [
    { at: 'estadio', with: ['yo', 'peque'], shot: 'general', title: 'Detrás de la portería', say: 'Un niño ha visto el calentamiento entero pegado a tu red. Lleva guantes de lana.' },
    { by: 'peque', say: '¿Cómo sabes para dónde te vas a tirar?', ask: ask('Te enseño un truco', 'No lo sé nunca', 'Regalarle los guantes') }],
    ends: ['«Mírale la rodilla, no los ojos». Lo repite toda la tarde.', 'Abre mucho los ojos. «¿Entonces eres adivino?»', 'Le llegan hasta los codos. Duerme con ellos puestos.'], fx: [{ fans: 4, form: 0.04 }, { charisma: 3 }, { fans: 7, morale: 2 }] },
  { id: 'charla-porteros', role: 'POR', cues: [
    { at: 'campo', with: ['yo', 'mate', 'entre'], shot: 'general', title: 'Los del fondo', say: 'Los porteros siempre entrenan aparte. Hoy el suplente ha parado todo lo que le han tirado.' },
    { by: 'mate', say: 'No vengo a quitarte el sitio. Bueno, un poco sí.', ask: ask('Entrenar juntos el doble', 'Felicitarle', 'Retarle a penaltis') }],
    ends: ['Os hacéis mejores. Los delanteros os odian.', 'Se pone rojo. No se lo había dicho nadie.', 'Gana quien pierde menos. Nadie pierde.'], fx: [{ form: 0.12, energy: -6 }, { dressingRoom: 5 }, { morale: 4, coach: 2, energy: -3 }] },
  { id: 'nariz', role: 'DEF', cues: [
    { at: 'clinica', with: ['yo', 'médico'], shot: 'general', title: 'Un codazo', say: 'Un córner, un codo y tu nariz mirando hacia otro lado. Hay que ponerla en su sitio.' },
    { by: 'médico', say: 'A la de tres. ¿Prefieres contar tú?', ask: ask('Cuente usted', 'Jugar con máscara', '¡Espere, espere!') }],
    ends: ['Lo hace en el dos. Siempre lo hacen en el dos.', 'En la grada ya venden tu máscara.', 'Mientras dices «espere», ya está hecho.'], fx: [{ morale: 2, coach: 2 }, { fans: 7, reputation: 1 }, { charisma: 2 }] },
  { id: 'gol-de-central', role: 'DEF', cues: [
    { at: 'campo', with: ['yo', 'entre', 'mate'], shot: 'general', title: '¿Y si subes?', say: 'Último minuto del partidillo. Hay córner y el entrenador te hace un gesto con la cabeza.' },
    { by: 'entre', say: 'Sube. A ver qué pasa.', ask: ask('Al primer palo', 'Arrastrar a dos marcas', 'Quedarte guardando') }],
    ends: ['Cabezazo, larguero y ovación de tus compañeros. Casi.', 'Marca otro, solo. Te señala a ti.', 'Roban y salen tres contra ti. Los paras. El DT aplaude más que con un gol.'], fx: [{ morale: 5, form: 0.05 }, { dressingRoom: 6 }, { coach: 6 }] },
  { id: 'cien-tiros', role: 'ATA', cues: [
    { at: 'campo', night: true, with: ['yo', 'mate'], shot: 'general', title: 'Cien tiros', say: 'Te has propuesto marcar cien antes de irte. Vas por noventa y seis. Se hace de noche.' },
    { by: 'mate', say: 'Yo me pongo de portero si así nos vamos a cenar.', ask: ask('Acabarlos como sea', 'Los cuatro, con la mala', 'Irse a cenar') }],
    ends: ['Ciento tres, por si alguno no valía.', 'Tardas media hora más. La zurda ya no tiembla.', 'Los cuatro que faltan los marcas el domingo. O eso dices.'], fx: [{ form: 0.14, energy: -8 }, { form: 0.1, energy: -6, morale: 2 }, { dressingRoom: 4, energy: 3 }] },
  { id: 'robo-gol', role: 'ATA', cues: [
    { at: 'vestuario', with: ['yo', 'mate'], shot: 'general', title: '¿De quién es?', say: 'El acta dice que el gol es tuyo. {mate} jura que la tocó con el flequillo.' },
    { by: 'mate', say: 'La rocé. Mira el vídeo. ¡Mira cómo se mueve el pelo!', ask: ask('Regalárselo', 'El acta es sagrada', 'Medio para cada uno') }],
    ends: ['Lo enmarca. Con el pelo señalado con una flecha.', 'Se lo recuerda a todo el mundo durante tres años.', 'En casa de los dos hay medio balón.'], fx: [{ dressingRoom: 7, morale: -1 }, { morale: 3, dressingRoom: -2 }, { dressingRoom: 4, charisma: 2 }] },
];

/** Más día a día de quien entrena. */
export const DAILY_DT_MORE: readonly Daily<Effect>[] = [
  { id: 'dt-perro', cues: [
    { at: 'campo', with: ['yo', 'ayudante', 'capi'], shot: 'general', title: 'Un fichaje inesperado', say: 'Un perro ha entrado en el campo y no suelta el balón. Protege mejor que media plantilla.' },
    { by: 'ayudante', say: 'Llevo diez minutos detrás de él. Tiene regate.', ask: ask('Que entrene con nosotros', 'Buscar a su dueño', 'Usarlo de ejemplo') }],
    ends: ['Duerme en el cuarto de los balones. Ya tiene camiseta.', 'Vive a dos calles. Su dueña os trae rosquillas.', '«¿Veis? No la pierde de vista». Nadie vuelve a perder una marca ese día.'], fx: [{ team: 5 }, { fans: 3, team: 1 }, { known: 5 }] },
  { id: 'dt-pizarra', cues: [
    { at: 'despacho', night: true, with: ['yo', 'ayudante'], shot: 'general', title: 'Las dos de la mañana', say: 'La pizarra está llena de flechas. Ya no recuerdas de qué equipo es cada una.' },
    { by: 'ayudante', say: 'Tengo una idea. Es mala o es muy buena.', ask: ask('Probarla mañana', 'Guardarla para un grande', 'Irse a dormir') }],
    ends: ['La mitad no la entiende. La otra mitad marca cuatro goles.', 'La dobla en cuatro y la mete en la cartera.', 'Por la mañana la idea era, sobre todo, mala.'], fx: [{ known: 8, legs: -2 }, { known: 4 }, { legs: 2, team: 1 }] },
  { id: 'dt-padre', cues: [
    { at: 'fuera', with: ['yo', 'hincha', 'joven'], shot: 'general', title: 'El padre de la criatura', say: 'El padre de {joven} te espera junto al coche. Trae un cuaderno con estadísticas.' },
    { by: 'hincha', say: 'Mi hijo tendría que jugar siempre. Lo dicen los números. Mis números.', ask: ask('Escucharle entero', 'Aquí decido yo', 'Invitarle a un entrenamiento') }],
    ends: ['Son cuarenta páginas. En la treinta y dos hay algo interesante.', 'Cierra el cuaderno. No ha terminado contigo.', 'Aguanta veinte minutos corriendo. No vuelve a traer el cuaderno.'], fx: [{ known: 3, fans: 2 }, { team: 2, fans: -2 }, { team: 4 }] },
  { id: 'dt-cumple', cues: [
    { at: 'vestuario', with: ['él', 'yo', 'capi'], shot: 'general', title: 'Hoy cumple años', sound: 'aplauso', say: 'Es el cumpleaños de {who}. No lo ha dicho, pero lleva toda la mañana mirando la puerta.' },
    { by: 'capi', say: 'Míster, ¿lo sabía o se lo digo yo?', ask: ask('Una tarta para todos', 'Dejarle salir antes', 'Veinte flexiones, como manda la ley') }],
    ends: ['El nutricionista sale de la sala para no verlo.', 'Se va corriendo. Su hija también cumple hoy.', 'Las hace con el capitán sentado encima.'], fx: [{ team: 5, legs: -1 }, { who: 9 }, { who: 4, team: 3 }] },
  { id: 'dt-espia', cues: [
    { at: 'campo', with: ['yo', 'ayudante'], shot: 'general', title: 'Algo se mueve en el árbol', say: 'Entre las hojas brilla una cámara. Alguien está grabando el entrenamiento.' },
    { by: 'ayudante', say: '¿Le echamos o le damos espectáculo?', ask: ask('Ensayar una jugada falsa', 'Invitarle a bajar', 'Seguir como si nada') }],
    ends: ['El domingo el rival defiende una jugada que no existe.', 'Baja colorado. Es becario. Le dais un bocadillo.', 'Que miren. Lo difícil no es verlo, es pararlo.'], fx: [{ known: 6, team: 2 }, { fans: 4 }, { team: 3, known: -1 }] },
  { id: 'dt-botella', when: 'mal', cues: [
    { at: 'vestuario', with: ['yo', 'él', 'capi'], shot: 'general', title: 'Una botella contra la pared', sound: 'puerta', say: '{who} la ha tirado. El agua resbala despacio. Todos esperan tu reacción.' },
    { by: 'él', say: 'Perdón. Es que no puedo más con esto.', ask: ask('Recogerla tú', 'Que la recoja y hable', 'Mandar a todos a casa') }],
    ends: ['Te agachas. Se agacha él también. Luego, todos.', 'Habla cinco minutos. Hacía meses que hacía falta.', 'Un día libre. Vuelven con otra cara.'], fx: [{ team: 5, board: -1 }, { who: 6, team: 3 }, { legs: 4, board: -2 }] },
  { id: 'dt-regalo', when: 'bien', cues: [
    { at: 'despacho', with: ['yo', 'capi', 'joven'], shot: 'general', title: 'Una caja en tu mesa', say: 'Los jugadores te han dejado un paquete. Nadie quiere decir qué es. Alguien se ríe en el pasillo.' },
    { by: 'joven', say: 'Ábralo, míster. Pero con cuidado.', ask: ask('Abrirlo delante de todos', 'Abrirlo a solas', 'Que lo abra el capitán') }],
    ends: ['Un silbato de oro falso. Lo usas ese mismo día. Se arrepienten.', 'Una foto del equipo firmada por detrás. Menos mal que no había nadie.', 'Confeti. Muchísimo confeti. Era una trampa.'], fx: [{ team: 5 }, { team: 3, fame: 1 }, { team: 6, legs: -1 }] },
  { id: 'dt-utillero', cues: [
    { at: 'pasillo', with: ['yo', 'leyenda'], by: 'leyenda', shot: 'general', title: 'Cuarenta años aquí', say: 'He visto pasar a diecinueve como usted. ¿Quiere saber qué tenían los buenos?', ask: ask('Cuéntemelo todo', '¿Y los malos?', 'Prefiero descubrirlo') }],
    ends: ['«Saludaban». Solo eso. Se va con su carro de balones.', '«Nunca preguntaban eso». Te guiña un ojo.', '«Esa es una buena respuesta. El sexto dijo lo mismo».'], fx: [{ team: 4 }, { team: 3, fans: 1 }, { fame: 1, team: 2 }] },
];
