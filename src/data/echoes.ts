import type { DramaEvent } from '../types/index.ts';

/** Qué vuelve según la opción elegida en cada evento (mismo orden que sus opciones). */
export const ECHO_OF: Record<string, (string | null)[]> = {
  'vestuario-dividido': ['grupo-unido', 'jovenes-recuerdan', null],
  filtracion: ['filtrador-gracias', 'filtrador-vuelve', null],
  ultimatum: ['dt-agradece', 'dt-recuerda'],
  noche: ['foto-fiesta', null, 'chivato'],
  patrocinador: [null, 'marca-insiste'],
  familia: ['madre-grada', 'madre-silencio'],
};

/** {who} quién; {club} tu club; {ago} cuánto hace; {other} el otro club; {deed} lo prometido. */
export const ECHO_EVENTS: DramaEvent[] = [
  { id: 'rina', title: 'La imagen de la jornada', text: 'Tu cara a un palmo de la de un rival está en todas partes. {who} te espera en la puerta: «¿Me lo explicas?».', options: [
    { label: 'Perdí la cabeza. No se repite', effects: { coach: 6, press: 3, fans: -2 }, result: 'Una multa simbólica para la cena del equipo, y a otra cosa.' },
    { label: 'Si tocan a uno, nos tocan a todos', effects: { dressingRoom: 8, fans: 4, coach: -3 }, result: 'Alguien cuelga la foto en el vestuario. {who} hace como que no la ve.' },
    { label: 'Llamar al rival y arreglarlo', effects: { reputation: 3, charisma: 3, morale: 2, fans: -2 }, result: 'Os cambiáis las camisetas. La foto nueva corre más que la vieja.' }] },
  { id: 'rina-expulsado', title: 'Tres partidos en la grada', text: 'Expulsión por la pelea y sanción completa. {who} no levanta la voz, y eso es peor: «Te necesitaba en el campo».', options: [
    { label: 'Pedir perdón al equipo', effects: { coach: 6, dressingRoom: 4, morale: -3 }, result: 'Hablas de pie, delante de todos. Cuesta, y se nota que cuesta.' },
    { label: 'Entrenar el doble estos días', effects: { coach: 5, energy: -12, morale: 3 }, result: 'Apagas las luces del campo tres tardes seguidas.' },
    { label: 'Me provocaron', effects: { fans: 4, coach: -7, press: -3 }, result: 'La grada te da la razón. El acta, no.' }] },
  { id: 'promesa-cumplida-prensa', title: 'Hemeroteca a favor', text: '{who} rescata tu frase: prometiste {deed}. Y ahí están. «¿Repite la promesa?»', options: [
    { label: 'Yo no hablo por hablar', effects: { press: 8, fans: 8, reputation: 3 }, result: 'Portada con tu frase en grande.' },
    { label: 'Fue cosa de todos', effects: { dressingRoom: 9, press: 5, coach: 3 }, result: 'El vestuario enmarca el recorte.' }] },
  { id: 'promesa-rota-prensa', title: 'Hemeroteca en contra', text: '{who} pone el audio en antena: prometiste {deed}. No llegó. Todos esperan tu respuesta.', options: [
    { label: 'Dar la cara', effects: { press: 4, fans: -3, coach: 4 }, result: '«Me equivoqué yo.» El tema dura un día.' },
    { label: 'Culpar a los minutos', effects: { coach: -9, press: -5, fans: -4 }, result: 'El DT lo escuchó en el coche.' },
    { label: 'Doblar la apuesta', effects: { fans: 3, press: -7, charisma: 4, morale: -4 }, result: 'La afición se divide. Los titulares, no.' }] },
  { id: 'promesa-lesion-prensa', title: 'La promesa puede esperar', text: '{who} abre el programa contigo: «Con una lesión nadie cumple promesas. Que se recupere, y cuando vuelva seguimos contando». ¿Qué le dices?', options: [
    { label: 'Volveré y cumpliré', effects: { fans: 4, press: 3, morale: 3 }, result: 'Los partidos que te pierdas no cuentan. Tu palabra sigue en pie.' },
    { label: 'Agradecer la paciencia', effects: { press: 6 }, result: '«Mejórate», cierra {who}. La promesa te espera.' }] },
  { id: 'promesa-lesion-dt', title: 'Primero, la pierna', text: 'El DT entra en la enfermería. «Lo que me prometiste sigue ahí cuando vuelvas. Hoy solo quiero que hagas caso al fisio.»', options: [
    { label: 'Prometer calma', effects: { coach: 4, morale: 2 }, result: 'Los partidos que te pierdas no cuentan.' },
    { label: 'Contar los días', effects: { morale: 4 }, result: 'Pones un calendario encima de la camilla.' }] },
  { id: 'promesa-cumplida-dt', title: 'El DT no olvida', text: '«Me dijiste que me darías {deed}. Pensé que era boca. Tenía que decírtelo.»', options: [
    { label: 'Pedirle más responsabilidad', effects: { coach: 11, morale: 5 }, result: 'Asiente. Tu nombre sube en la pizarra.' },
    { label: 'Darle las gracias', effects: { coach: 8, dressingRoom: 5 }, result: 'Te da una palmada delante de todos.' }] },
  { id: 'promesa-rota-dt', title: 'Cuentas pendientes', text: '«Me prometiste {deed}. Yo confié.» El DT cierra la libreta sin mirarte.', options: [
    { label: 'Pedir disculpas y trabajar', effects: { coach: -3, energy: -10, form: 0.1 }, result: 'Te quedas a tirar hasta que apagan la luz.' },
    { label: 'Decirle que no te llegan balones', effects: { coach: -8, dressingRoom: -6 }, result: 'Alguien del pasillo lo repitió en el vestuario.' }] },
  { id: 'grupo-unido', title: 'El vestuario responde', text: 'Aquella charla sin el DT, {ago}, cambió algo. {who} propone que hables tú antes de los partidos grandes.', options: [
    { label: 'Aceptar', effects: { dressingRoom: 9, charisma: 5 }, result: 'Hoy hablaste tú. Se oía el silencio.' },
    { label: 'Que hable cada uno un día', effects: { dressingRoom: 11, morale: 3 }, result: 'Empieza el utillero. Lloran tres.' }] },
  { id: 'jovenes-recuerdan', title: 'Los jóvenes no olvidaron', text: 'Hace {ago} te pusiste del lado de los veteranos. Hoy los chavales comen en otra mesa y {who} te lo suelta a la cara.', options: [
    { label: 'Sentarte con ellos', effects: { dressingRoom: 10, coach: 2, morale: -2 }, result: 'Primero, silencio. Después alguien pasó el pan.' },
    { label: 'Que maduren', effects: { dressingRoom: -9, charisma: 2 }, result: 'Ya no te buscan en los rondos.' }] },
  { id: 'filtrador-gracias', title: 'Una deuda de {ago}', text: '{who} te lleva aparte. Fue quien filtró aquella charla. Nunca le delataste y no lo ha olvidado.', options: [
    { label: 'Pasar página', effects: { dressingRoom: 9, press: 6 }, result: 'Ahora un periodista te debe un favor, y él también.' },
    { label: 'Pedirle que lo cuente', effects: { coach: 9, dressingRoom: -2 }, result: 'Lo contó. El DT os miró distinto a los dos.' }] },
  { id: 'filtrador-vuelve', title: 'La entrevista de {who}', text: 'Lo señalaste ante la prensa hace {ago}. Ahora publica su versión y sales fatal.', options: [
    { label: 'Llamarlo y hablar', effects: { dressingRoom: 8, press: -3, innerCircle: 2 }, result: 'Dos horas de café. Retira lo peor.' },
    { label: 'Responder en público', effects: { press: 6, fans: 2, dressingRoom: -9 }, result: 'Tercera semana del mismo tema.' }] },
  { id: 'dt-agradece', title: 'El DT te defiende', text: 'Un periodista te llama vago. El DT lo corta: «Hace {ago} se quedaba hasta el último. Pregúntenme por otro.»', options: [
    { label: 'Devolvérselo en el campo', effects: { coach: 7, morale: 9 }, result: 'Sales a entrenar el primero.' }] },
  { id: 'dt-recuerda', title: 'Aquella puerta abierta', text: 'Hace {ago} le plantaste cara al DT. Hoy pide voluntarios para jugar infiltrados y se queda mirándote.', options: [
    { label: 'Dar un paso al frente', effects: { coach: 13, energy: -18 }, result: '«Eso quería ver.»' },
    { label: 'Aguantar la mirada', effects: { coach: -7, energy: 5 }, result: 'Apunta algo. No sabes qué.' }] },
  { id: 'foto-fiesta', title: 'La foto de la fiesta', text: 'Aparece una foto de la noche de {who}, hace {ago}. Estás en el centro.', options: [
    { label: 'Reconocerlo', effects: { press: 3, coach: -3, charisma: 4 }, result: '«Tenía mi edad.» Colado.' },
    { label: 'Pagar para que no salga', effects: { money: -2, innerCircle: -3 }, result: 'No salió. Esta vez.' }] },
  { id: 'chivato', title: 'Se enteraron', text: 'Hace {ago} avisaste al DT de la fiesta de {who}. Hoy tu taquilla aparece llena de confeti y una nota: «Gracias, míster».', options: [
    { label: 'Pedir perdón al grupo', effects: { dressingRoom: 11, coach: -3 }, result: 'Pagas la cena. Se ríen, por fin.' },
    { label: 'Volvería a hacerlo', effects: { coach: 8, dressingRoom: -10 }, result: 'Respeto de unos, frío de otros.' }] },
  { id: 'marca-insiste', title: 'La marca vuelve', text: 'Dijiste que no hace {ago}. Ahora quieren grabar en vacaciones y a tu manera.', options: [
    { label: 'Ahora sí', effects: { sponsor: 1, charisma: 4 }, result: 'Esperar salió bien.' },
    { label: 'Que patrocinen la cancha del barrio', effects: { innerCircle: 9, fans: 6, reputation: 2 }, result: 'Porterías nuevas con tu nombre.' }] },
  { id: 'madre-grada', title: 'Alguien en la grada', text: 'Hace {ago} viajaste de noche para verla. Hoy tu madre está en la fila dos con una pancarta.', options: [
    { label: 'Saltar la valla y abrazarla', effects: { innerCircle: 12, morale: 14, fans: 5 }, result: 'La foto dio la vuelta al mundo.' }] },
  { id: 'madre-silencio', title: 'La llamada que faltaba', text: 'Hace {ago} dijiste que llamarías cada día. Lleva dos semanas sin sonar.', options: [
    { label: 'Ir ahora mismo', effects: { innerCircle: 14, energy: -12, morale: 5 }, result: '«Sabía que vendrías.»' },
    { label: 'Mandar un regalo', effects: { innerCircle: -5, money: -1 }, result: 'Lo puso en el salón, sin abrir.' }] },
  { id: 'amigo-enfrente', title: 'Hoy enfrente: {who}', text: 'Tu amigo juega en {other} y el próximo partido es contra él. «¿Cena para el que gane?»', options: [
    { label: 'Aceptar la apuesta', effects: { morale: 8, form: 0.1 }, result: 'Pides ya la mesa, por si acaso.' },
    { label: 'Noventa minutos sin amigos', effects: { coach: 5, energy: 4 }, result: '«Te conozco: vas a buscarme los tobillos.»' }] },
  { id: 'amigo-ficha', title: '{who} quiere venir', text: 'Desde que te fuiste no es lo mismo. En {other} lo dejarían salir. «Di una palabra buena por mí.»', options: [
    { label: 'Recomendarlo al club', effects: { board: -4, morale: 9, dressingRoom: 3, recruit: 1 }, result: 'Firma el viernes. Pide la taquilla de al lado.' },
    { label: 'Mejor cada uno su camino', effects: { board: 3, morale: -4 }, result: 'Entiende. Tarda en contestar.' }] },
  { id: 'amigo-retiro', title: '{who} cuelga las botas', text: 'Tu amigo de toda la vida lo deja. Quiere que le entregues tú la camiseta enmarcada.', options: [
    { label: 'Decir unas palabras', effects: { morale: 6, charisma: 5, fans: 4 }, result: 'Empezaste con un chiste. No llegaste al final.' },
    { label: 'Un abrazo y ya', effects: { morale: 8, innerCircle: 6 }, result: 'No hacía falta más.' }] },
  { id: 'regreso-querido', title: 'Vuelves a casa', text: 'Próximo partido: {other}. Allí todavía cantan tu nombre. Han preparado un mosaico.', options: [
    { label: 'Si marco, no lo celebro', effects: { reputation: 3, fans: -2, morale: 6 }, result: 'Lo dices y se aplaude en dos ciudades.' },
    { label: 'Mi camiseta es esta', effects: { fans: 8, morale: 2, press: 3 }, result: 'Tu grada de ahora lo celebra.' }] },
  { id: 'regreso-traidor', title: 'Vuelves a {other}', text: 'Te fuiste mal. Ya han impreso billetes con tu cara y el autobús necesitará escolta.', options: [
    { label: 'Pedir respeto', effects: { press: 5, morale: -3 }, result: 'Pitarán igual, pero lo has dicho.' },
    { label: 'Que piten: me crezco', effects: { fans: 7, charisma: 4, form: 0.15, press: -3 }, result: 'Has comprado tapones de recuerdo.' }] },
];
