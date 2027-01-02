import type { Script } from '../types/index.ts';
import { COACH } from './episodes-dt.ts';
import { LIFE } from './episodes-life.ts';
import { PITCH } from './episodes-pitch.ts';
import * as ME from './scenes.ts';
import * as DT from './scenes-dt.ts';

/** La misma escena, con otras palabras: línea a línea. Un texto vacío deja la de siempre. */
const list: [string, readonly (readonly string[])[]][] = [];
const also = (script: Script, ...others: (readonly string[])[]): void => { list.push([script[0]!.say, others]); };
const ALL = [...LIFE, ...PITCH, ...COACH];
const tale = (id: string, ...others: (readonly string[])[]): void => { also(ALL.find((x) => x.id === id)!.cues, ...others); };

// ——— Jugador: lo que vuelve cada curso ———
also(ME.NEW_YEAR,
  ['Vuelta al trabajo. Hay tres caras nuevas y las mismas porterías.', '¿Cuánto has engordado?', 'Dos kilos. De músculo. Creo.', '¡La báscula está ahí dentro y no cree nada! ¡Diez vueltas!'],
  ['Siete de la mañana y treinta grados. Alguien ya ha vomitado detrás de la caseta.', 'Este año no corro. Me lo ha prohibido el médico.', '¿Qué médico?', '¡El médico dice que no te conoce! ¡Diez vueltas!'],
  ['Las botas aprietan, el balón pesa y el sol no ayuda. Ha empezado otro curso.', 'Lo peor no es hoy. Lo peor es mañana al bajar las escaleras.', 'El año pasado las bajé sentado.', '¡Hoy las vais a bajar los dos sentados! ¡Diez vueltas!']);
also(ME.YEAR_END.bien,
  ['Apunta esta temporada. La próxima te van a pedir lo mismo, y un poco más.', 'La vecina te ha pedido una foto. Le he dicho que haga cola.'],
  ['No suelo decir esto, así que escucha: no cambiaría nada de tu año. Casi nada.', 'He puesto tu foto en la nevera. Ahora nadie encuentra la lista de la compra.'],
  ['Cuando llegué aquí me preguntaron por ti. Hoy preguntan cuánto cuestas.', 'Te he hecho tu plato. Y no me digas que estás a dieta, que hoy no cuela.']);
also(ME.YEAR_END.normal,
  ['Ni frío ni calor. Y tú no naciste para ser templado.'], ['Un curso correcto. Los correctos no salen en los carteles.'], ['He repasado tus partidos. En la mitad eras tú. En la otra mitad, tu primo.']);
also(ME.YEAR_END.mal,
  ['Apagan las luces por sectores. La tuya es la última.', 'Hay años que solo sirven para contarlos después. Este va a dar mucho que contar.'],
  ['Vacías la taquilla despacio. En el fondo sigue la lista de objetivos de agosto.', 'Dame eso. Yo te la guardo. En agosto te la devuelvo y la tachamos.'],
  ['El último pitido del año ha sonado a alivio. No debería sonar así.', 'No te pregunto cómo estás. Te pregunto a qué hora entrenas mañana.']);
also(ME.HURT[0]!,
  ['El médico mira la pantalla y se quita las gafas. Mala señal.', 'Aquí está: {what_low}. {n} sin jugar. Y sin discutir.', 'No he dicho nada.'],
  ['Te han traído entre dos. El techo de la clínica tiene cuarenta y dos placas. Las has contado.', 'Confirmado: {what_low}. {n}. Podía ser peor.', 'Siempre puede ser peor. Nunca ayuda.']);
also(ME.HURT[1]!,
  ['Respira. Es {what_low}. {n}, y vuelves. Repítelo conmigo.', 'Te quiero en el banquillo aunque sea con muletas. Alguien tiene que gritarles.'],
  ['He visto esto cien veces: {what_low}. {n}. Los que obedecen vuelven mejor.', 'Nadie va a tocar tu taquilla. He puesto un cartel.']);
also(ME.HEALED, ['Salta. Otra vez. Con la otra. Perfecto: no quiero volver a verte en un año.', 'Ha vuelto el que pide todas. Se acabó la paz.'], ['Firma aquí. Ya eres un futbolista entero otra vez.', 'Te hemos guardado el sitio en el rondo. El del medio.']);
also(ME.PHYSIO, ['Trabajo con bailarines y con burros de carga. Tú vas a estar en medio.', '¿Cuánto tardaremos?', 'Menos si dejas de preguntar.']);
also(ME.FORCED, ['Te juegas una recaída. Lo digo una vez y lo dejo escrito.', 'Escrito queda. Dame las botas.']);
also(ME.AGENT_CALL, ['Tú me dijiste que te avisara cuando quisiera irme. Te aviso.', 'Ya tengo la agenda abierta. Por la letra «c», de «cambio».'], ['Quiero saber qué hay ahí fuera.', 'Hay de todo. Déjame dos días y una comida larga.']);
also(ME.MOMENT_SCRIPT.presentacion!,
  ['Alguien grita tu nombre antes de que salga la maleta.', 'Tienes tres minutos de fotos y una semana para acordarte de los nombres.', '', 'Mira bien este césped. El {n} se ha ganado muchas cosas ahí. Ahora te toca.', '¿Qué puede esperar de ti la gente de {club}?'],
  ['Una niña te ha hecho un cartel. Se ha comido una letra de tu apellido.', 'Coge el cartel. Sonríe. Ese cartel vale más que tu contrato.', '', 'Aquí hay gente que lleva tres horas al sol por el {n}. No les hagas correr en vano.', 'Unas palabras para tu nueva afición, la de {club}.']);
also(ME.MOMENT_SCRIPT.convocatoria!,
  ['Número desconocido. Casi no lo coges.', '{me}, soy el seleccionador. No te sientes: haz la maleta. Te espera {club}.', 'Repite. Repite lo que ha dicho. ¡Más alto, que lo oiga tu padre!', 'El frutero ha puesto tu cara en los melones. En todos.'],
  ['La lista sale a las doce. A las once y media ya suena el teléfono.', 'Vienes con {club}, {me}. Y no me des las gracias: corre.', '¡Plancho! ¡Voy a planchar! ¡No sé qué, pero voy a planchar algo!', 'Han parado las clases. La directora ha dicho que era educación física.']);
also(ME.MOMENT_SCRIPT.final!,
  ['{competition}. Las calles están llenas de gente con vuestra camiseta. El autobús va al paso.', '¿Has comido?', 'Medio plátano.', 'Yo, el otro medio. Estamos igual.', 'Lo que había que entrenar ya está entrenado. Ahora se juega. Contra {rival}. Como en el patio.', 'En el túnel huele a hierba mojada. La copa brilla al fondo, quieta, esperando a alguien.'],
  ['{competition}. Alguien ha puesto música y alguien la ha quitado.', '¿En qué piensas?', 'En nada.', 'Mentira. Yo también.', 'He escrito un discurso. No lo voy a leer. Salid y haced que no haga falta. {rival} también tiene miedo.', 'Dos filas, una copa en medio. Nadie la mira. Todos la ven.']);
also(ME.MOMENT_SCRIPT.record!, ['', 'Había un nombre en esa pared desde antes de que yo naciera. Mañana viene el pintor.'], ['', 'Me he equivocado dos veces contando. Con usted hacen falta más dedos.']);
also(ME.SIGN.traspaso,
  ['Ya está. {club}. Los dos clubes se han dado la mano. Falta la tuya.', '¿Y es lo que quiero? Sí. Sí que lo es.', 'Te vamos a insultar cuando vuelvas. Con cariño. El primer minuto.', 'Te prestan un bolígrafo. No lo devuelves. Ya eres de {club}.'],
  ['{club}. Han dicho que sí a todo, hasta a lo que pedí de broma.', 'Entonces no hay nada que pensar.', 'Firma aquí, en la pared de las duchas. Firman todos los que se van bien.', 'El escudo nuevo pica un poco en el pecho. Ya eres de {club}.']);
also(ME.SIGN.cesion, ['Un año fuera. Vas a jugar más en un mes que aquí en todo el curso.', 'Que preparen la taquilla en {club}. Voy a dejarla usada.'], ['No te están echando. Te están afilando.', 'Pues que {club} ponga la piedra.']);
also(ME.SIGN.libre, ['Nadie ha pagado por ti. Eso no quiere decir que no valgas: quiere decir que elegiste tú. Bienvenido a {club}.', 'Elegí esto. Se lo voy a recordar cada domingo.']);
also(ME.SIGN.renovacion,
  ['He perdido una apuesta. Aposté a que te ibas.', 'Le debo una cena a quien la ganó.', 'Firmas en la última página. Fuera suena un claxon. Luego, veinte.'],
  ['Había dos contratos: uno con tu nombre y uno en blanco. El blanco lo he tirado.', 'Me gusta cómo suena mi nombre aquí.', 'Una firma más y todo sigue igual. Que era justo lo que querías.']);

// ——— Entrenador ———
also(DT.NEW_YEAR,
  ['Primer día. Alguien ha traído un balón en las vacaciones y se le nota.', 'Míster, ¿hoy es de mirar o de correr?', 'De las dos. Este año nos piden: {goal}.'],
  ['Cuento caras. Faltan dos, sobran tres y uno se ha dejado bigote.', 'Hemos votado, míster. No queremos cuesta.', 'Aquí no se vota la cuesta. Y este año nos piden: {goal}.'],
  ['Huele a crema solar y a linimento. Tienes un silbato nuevo.', 'El silbato de antes sonaba menos.', 'Por eso lo he cambiado. Este año nos piden: {goal}.']);
also(DT.YEAR_END.bien, ['{place}.º en {league}. He pedido la botella que guardaba para mi jubilación.'], ['He enmarcado la clasificación. {place}.º en {league}. Mi mujer dice que en el salón, no.'], ['{place}.º en {league}. Esta mañana me han saludado hasta los que no me saludan.']);
also(DT.YEAR_END.normal, ['{place}.º en {league}. Nadie me ha parado por la calle. Ni para bien ni para mal.'], ['{place}.º en {league}. He mirado la tabla del derecho y del revés: dice lo mismo.'], ['{place}.º en {league}. Podemos brindar, pero con agua.']);
also(DT.YEAR_END.mal, ['{place}.º en {league}. He dejado de leer los periódicos. Ahora me los leen.'], ['Cierra la puerta. {place}.º en {league}. Dime algo que yo no sepa.'], ['{place}.º en {league}. Mi nieto me ha preguntado qué ha pasado. ¿Qué le digo?']);
also(DT.ARRIVE,
  ['Te reconoce el guardia, el jardinero y un perro. Buen principio en el estadio.', '¡{me}! ¡Mi abuela dice que con usted subimos la moral!', 'Adelante, {me}. La máquina del café no funciona. Lo demás, casi todo.'],
  ['Llueve. Aun así hay cincuenta personas en la puerta y un tambor.', '¡Eh, {me}! ¡Prométanos algo! ¡Lo que sea!', 'Entre, entre. El del tambor viene siempre, aunque no haya motivo.']);
also(DT.PRESS_DAY, ['No cabe nadie más. Un micrófono se cae y todos lo tomáis como una señal.', 'Seré breve: aquí tienen al entrenador del {club}, {me}.'], ['Huele a café y a pregunta con trampa.', 'Con ustedes, {me}. El {club} empieza hoy otra vez.']);
also(DT.SQUAD_DAY, ['Míster, soy {capi}. Le aviso: hacen apuestas sobre su primera frase.', 'Abres la puerta y la música se corta a mitad de canción.', 'Son suyos, míster.'], ['{capi}, capitán. Dentro hay de todo: buenos, muy buenos y uno que canta.', 'Nadie está sentado en su sitio. Te están probando.', 'Cuando diga, empezamos.']);
also(DT.FIRST_NIGHT, ['Ya se saben su nombre, míster. Algunos hasta lo pronuncian. Viene {rival}.', 'Que se lo aprenda también el rival.'], ['Han corrido más que en todo el mes pasado. Ahora toca {rival}.', 'Mañana, un poco más.']);
also(DT.FIRED,
  ['{me}, pasa. He mandado a casa a la secretaria. No quería que lo oyera nadie.', 'Hasta aquí hemos llegado.', 'Creía que teníamos un trato.', 'El trato eran los puntos. El {club} no te olvidará.', 'No sabemos qué decirle, míster. Alguno ha llorado. No diga que se lo he dicho.', 'La lluvia moja la pizarra pequeña. Las flechas se borran solas.'],
  ['Dos vasos en la mesa. Ninguno es para brindar.', 'Lo hemos decidido esta tarde. Te vas.', '¿Ni un partido más?', 'Ni uno. Suerte, {me}. De parte del {club}.', 'Le hemos firmado una camiseta. Pone cosas que no debería leer su madre.', 'Las farolas del aparcamiento se apagan de una en una detrás de ti.']);
also(DT.RESIGNED, ['Le traigo una carta. Es corta: me voy.', 'Puedo romperla y no ha pasado nada.', 'No la rompa. Me ha costado escribirla.', 'Dejas las llaves en la mesa del guardia. Te da la mano con las dos.']);
also(DT.MOVED, ['Os quedáis en buenas manos, que son las vuestras. Yo me voy al {club}.', 'Le deseamos lo mejor, míster. Y, cuando nos crucemos, lo peor.'], ['Una noticia y ningún rodeo: desde mañana entreno al {club}.', 'Nos ha enseñado a ganarle a cualquiera, míster. Piénselo.']);
also(DT.ULTIMATUM, ['No te sientes, que es corto. {me}, se acaba el tiempo.', '{left} partidos. {need} puntos. Lo he escrito para que nadie se equivoque.', 'Yo pedí que fuera otra cifra. No me hicieron caso.'], ['He defendido tu nombre tres reuniones seguidas, {me}. Hoy no he podido.', 'Necesitas {need} puntos en {left} partidos. O uno de los dos se va, y yo soy el presidente.', 'Cuente conmigo para lo que haga falta. Menos para jugar.']);
also(DT.TITLE_WON[0]!,
  ['¡{competition}! ¡Es del {club}! ¡Hasta los recogepelotas están llorando!', 'Míster, llevamos un rato buscándole. Falta usted en la foto.', '¡Súbanla bien alta!', 'He abrazado a un árbitro. ¡A un árbitro! Di algo, {me}, que yo no puedo.'],
  ['¡Pita el final! ¡{competition} para el {club}! ¡El banquillo entero en el césped!', 'Cójala por el asa, míster, que ya se nos ha caído una vez.', '¡Esta la habéis corrido vosotros!', 'El trofeo no cabe en la vitrina. ¡Compraremos otra vitrina! ¡Habla, {me}!']);
also(DT.CALLED[0]!, ['Dejas que suene tres veces. No hay que parecer desesperado.', '¿{me}? Del {club}. Llevamos meses viendo sus partidos. Hablemos.', 'Hablemos. Pero hoy escucho yo.']);
also(DT.CALLED[1]!, ['¿Estás sentado? Siéntate. Es del {club}.', 'Querían respuesta ayer. Les he dicho que usted se piensa las cosas. Está en tu mesa.']);
also(DT.SIGNED_AHEAD, ['{who} ya es nuestro, pero de momento lo disfrutan en {from}. Paciencia.', 'Le mandaré vídeos, míster. Con los goles. Los otros los borro.']);
also(DT.RELEASED, ['{who}, siéntate. Esto se dice una vez y mirándote.', 'Me imaginaba algo. Ayer nadie me gritó en todo el entrenamiento.']);
also(DT.WORKS, ['¡Inaugurado! Huele a pintura, así que no se apoyen en nada.', 'Aquí dentro de diez años alguien dirá que empezó en este rincón.'], ['Nos ha costado un verano y dos presupuestos. ¡Adelante!', 'Lo mejor es la pared del fondo: para darle al balón hasta que se haga de noche.']);
also(DT.RENEWED[0]!, ['Me llamaron de dos sitios. Les dije que comunicaba. ¿Hasta {until}? Hasta {until}.', 'Pues cuelga y firma.']);
also(DT.RENEWED[1]!, ['He mirado el calendario. Te necesito hasta {until}. Sin prisa: tienes un minuto.', 'Me sobran cincuenta segundos, míster.']);
also(DT.SOLD[0]!, ['He dejado las espinilleras para el que venga. Tienen suerte dentro.', 'Diez cosas buenas te podría decir, {who}. En el {to} las van a ver todas.', 'Dígamelas por carta, míster. Si no, lloro.']);
also(DT.SOLD[1]!, ['Me voy al {to}. Lo digo en voz alta a ver si me lo creo.', 'Créetelo. Y no mires atrás hasta que juegues contra nosotros.', 'Da una vuelta entera al campo, andando. Nadie le mete prisa.']);
also(DT.SIGNED[0]!, ['Sale con una maleta y una guitarra. Alguien grita que toque algo.', 'Me habían dicho que aquí se vive el fútbol. No me habían dicho que a las seis de la mañana.', 'El balón sube, baja y no toca el suelo. La grada empieza a contar.', 'Mañana a las nueve. La guitarra, los viernes.']);
also(DT.SIGNED[1]!, ['Una firma larga, con un garabato al final. {who} ya es vuestro. {from}', 'Pregunté a tres que habían jugado para usted. Los tres me dijeron lo mismo.', 'No me digas qué. Ya me lo enseñas corriendo.', 'No he venido a hablar. Bueno, hoy sí. Pero solo hoy.']);
also(DT.SIGNED[2]!, ['Cuidado con la cabeza: el techo es bajo y el rival, no siempre.', 'Aquí canta el nuevo. De pie, en una silla y una entera.', 'Solo me sé una. Es de cuna.']);
also(DT.HIRED[0]!, ['{who}. Traigo un portátil, dos libretas y cero vida social.', 'Encajas aquí perfectamente.']);
also(DT.HIRED[1]!, ['Una norma: el primero que llegue hace el café.', 'He llegado hace una hora. Está hecho.']);
also(DT.RAISED[0]!, ['Ven, {who}. No, el balón déjalo. Bueno, tráelo. Desde mañana, arriba.', '¿Arriba de dónde?', '¿Puedo decírselo al de la portería? Siempre me guarda la cena.']);
also(DT.RAISED[1]!, ['{who}, ¿no? Aquí el último en llegar trae los cruasanes. Hoy eres tú.', 'De pequeño le pedí un autógrafo. Me dijo que estudiara.', '¿Y estudiaste? Pues corre, que ya has aprendido algo.']);

// ——— Estampas que pueden volver otro curso ———
tale('e-sitio', ['Vestuario nuevo. Las taquillas no tienen nombre y nadie te avisa.', 'Esa gotea. Esa huele. La tercera es de uno que muerde.'], ['Entras con la mochila al hombro. Se para la conversación.', '¿Diestro o zurdo? Da igual, el sitio libre es el malo.']);
tale('e-puesto', ['Has visto a {puesto} en la pizarra, escrito justo debajo de ti. Con lápiz.', 'Solo hay un sitio. Yo llego a las siete. ¿Y tú?'], ['{puesto} ha preguntado a qué hora sales tú, para salir después.', 'Me fijo en lo que haces. No te lo tomes a mal. O sí.']);
tale('e-lista', ['Dicen la lista por orden alfabético. Ya han pasado tu letra.', 'Igual te han puesto por el segundo apellido.'], ['Actualizas la página. Otra vez. Los nombres no cambian.', 'Ese seleccionador no ve la tele. Te lo digo yo.']);
tale('e-regreso', ['El avión de vuelta hace el mismo ruido que el de ida. Parece otro.', '¿Qué les decimos cuando lleguemos?'], ['Alguien había guardado confeti en la maleta. Lo has visto asomar.', '¿Y si no salimos hasta mañana?']);
tale('m-sube', ['¡Arriba! Hay un señor de setenta años en calzoncillos abrazando al portero. Nadie lo conoce.', 'Mañana hay que comprar camisetas de manga larga: allí arriba hace frío.']);
tale('m-baja', ['Se acabó. El estadio se vacía muy despacio. Casi nadie grita.', 'Un año. Dadme un año y nos vamos de aquí para arriba.']);
tale('m-titular', ['Alguien ha subrayado tu nombre en la hoja del once. Dos veces.', 'He discutido contigo mismo toda la noche. Has ganado tú. Sal.'], ['Te enteras por el utillero: tu camiseta está planchada.', 'Once sitios. Uno es tuyo. Hasta que yo diga.']);
tale('m-suplente', ['La camiseta está en la silla, pero doblada del otro lado: la del banquillo.', 'No es un castigo. Es una pregunta. A ver qué me contestas.'], ['El once se lee rápido cuando no sales.', 'Otro está mejor hoy. He dicho hoy.']);
tale('m-dorsal', ['Cola en la tienda. Se han acabado los {n} y han empezado a hacerlos a mano.', 'Yo vi al anterior {n} llorar en esa puerta. Cuídelo.']);
tale('m-final', ['Papelitos de colores. Ninguno es de los vuestros.', '¿Cuánto hay que esperar para poder irse?'], ['Os dan la mano uno a uno. Sonríen con pena. Es lo peor.', 'Yo ya había elegido foto.']);
tale('m-tres', ['Te llevas el balón bajo la camiseta. Pareces otra cosa. Hay fotos.', 'Te lo cambio por el mío. El mío también es redondo.'], ['Tres. El árbitro te ha dado el balón sin que lo pidieras.', 'He contado los pases: tres goles y ni un «gracias».']);
tale('m-roja', ['Gafas de sol y capucha. El de las pipas te ha llamado por tu nombre.', 'Mi madre me castiga sin postre. ¿A ti?'], ['Desde arriba el campo parece más pequeño y los errores, más grandes.', '¿Desde aquí también protestas?']);
tale('m-rival', ['En todas las pantallas de la calle sale la misma foto: {nemesis} con la camiseta de {rivalclub}.', '¿Ya lo has visto? Bien. Quería oír tu cara.']);
tale('m-fama', ['', '¿Ha quedado bien? Discutimos tres noches por el color.']);
tale('m-cesion', ['La tarjeta del aparcamiento aún funciona. Te has emocionado con una barrera.', 'Míralo. Se fue un niño y nos devuelven un armario. ¿Qué tal por allí?']);
tale('m-perfecto-por', ['Los del otro equipo te han pedido los guantes. Para comprobar que no llevan nada.', 'He preguntado si te podemos clonar. Dicen que es caro.']);
tale('m-perfecto-def', ['Su delantero ha tocado nueve balones. Siete eran saques de centro.', 'He puesto tu partido en la pantalla del gimnasio. En bucle.']);
tale('d-nadie', ['Entras, saludas y te contesta el eco. Hay uno dormido. O finge muy bien.', 'Es que el anterior hablaba mucho, míster.']);
tale('d-estrella', ['Nombras a once. {estrella} espera su nombre. Sigue esperando.', 'Repítalo. Creo que se ha saltado uno.'], ['{estrella} ha visto su peto de suplente colgado en la percha.', 'Dígame que es el peto de otro.']);
tale('d-sofa', ['Amanece en la ventana del despacho. La pizarra sigue igual de mal que anoche.', 'Le he traído un café. El de la máquina se lo doy a las plantas.']);
tale('d-pancarta', ['La han colgado en el puente, para que la veas de camino. Han puesto luces.', '¡A ver si así la lee!'], ['Tu cara, en una pancarta, tachada. El dibujo está muy bien hecho.', '¡La he dibujado yo! ¡Vete!']);
tale('d-capitan', ['{capi} ha pedido cita. Nunca pide cita.', 'Los chicos no se quejan. Por eso vengo yo: ya no les quedan ni ganas de quejarse.']);
tale('d-vuelta', ['El autobús gira en una calle que te sabes de memoria. Tus manos también la conocen.', '¡Míster! ¡Su plaza de aparcamiento sigue vacía!']);
tale('dm-salvado', ['Te ofrece un café. Hace un mes que no te ofrecía ni la hora.', 'Me habían hecho una lista de entrenadores. La he usado para encender la chimenea.']);
tale('dm-promesa', ['{prometido} no ha dicho nada en toda la semana. Hoy tampoco, hasta ahora.', 'Le creí. Eso es lo que más me molesta.'], ['{prometido} llega el último y se sienta lejos de ti.', 'Ayer vino mi familia a verme. Se lo había prometido yo. Porque usted me lo había prometido.']);
tale('dm-robado', ['El teléfono suena una vez. Es un mensaje. Son cuatro palabras. {fichaje} ya no viene.', 'Tenía hasta la taquilla limpia.'], ['{fichaje} estaba a una firma. La firma está en otro sitio.', '¿Anulo la tarta?']);
tale('dm-hornada', ['{n} chicos y {n} madres detrás de la valla. Hacen más ruido las madres.', '¿Cuándo jugamos con los mayores? ¿Hoy?'], ['{n} nuevos. Uno se ha perdido y ha entrenado media hora con los jardineros.', 'Yo soy delantero. Y portero. Y capitán.']);
tale('dm-sube', ['¡Estamos arriba! El himno suena por tercera vez y nadie quiere que acabe.', '¡Mañana le subo el sueldo! ¡Mañana! ¡Que hoy no sé ni escribir!']);
tale('dm-baja', ['Descenso. Alguien ha dejado la radio encendida y hablan de vosotros.', '¿La apago, míster?']);
tale('dm-queda', ['El último minuto ha durado una semana. Seguís en la categoría.', '¡He envejecido diez años! ¡Gracias!']);
tale('dm-estrella', ['{lesionado} lleva el hielo atado y una sonrisa que no engaña a nadie.', 'Dígame que llego. Aunque sea al calentamiento.'], ['La radiografía está al trasluz. {lesionado} no la mira. Te mira a ti.', 'Justo ahora. Tenía que ser justo ahora.']);
tale('dm-pasa', ['El autobús toca el claxon en cada pueblo. En todos hay alguien despierto.', '¿Cuántas rondas quedan? Es para avisar en casa.'], ['Dentro. El conductor pide una foto. Con todos. Conduciendo no.', '¿Esto se puede celebrar ya o todavía no?']);
tale('dm-final', ['La copa pasa por delante. Alguien la ha rozado sin querer.', 'No quiero ver la repetición nunca.'], ['Suena su himno. Dura una eternidad.', '¿Por qué no me sacó, míster? No, perdone. No he dicho nada.']);

export const RETOLD: ReadonlyMap<string, readonly (readonly string[])[]> = new Map(list.filter(([, o]) => o.some((x) => x.some(Boolean))));
