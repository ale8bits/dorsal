import type { DramaEvent } from '../types/index.ts';

/** Lo que vive tu juvenil mientras está en la cantera. {who}: su nombre; {age}: su edad; {pos}: su puesto. */
export const PROTEGE_EVENTS: DramaEvent[] = [
  { id: 'juvenil-conoce', title: 'Un chaval te espera', text: '{who}, {age} años, {pos} de la cantera del {club}. Te espera a la salida con la mochila puesta: «Me han dicho que usted también empezó así. ¿Me puede enseñar?».', options: [
    { label: 'Mañana a las ocho, aquí', effects: { mentor: { grow: 1, bond: 14 }, coach: 2 }, result: 'Llegó a las siete y media. Ya tienes a alguien a tu cargo.' },
    { label: 'Primero disfruta, luego ya veremos', effects: { mentor: { grow: 0, bond: 20 }, morale: 2 }, result: 'Se rio por primera vez. Ya tienes a alguien a tu cargo.' },
    { label: 'Demuéstrame que lo quieres', effects: { mentor: { grow: 2, bond: 4 } }, result: 'Tragó saliva y asintió. Ya tienes a alguien a tu cargo.' }] },
  { id: 'juvenil-creido', title: 'Se lo está creyendo', text: '{who} marcó tres el sábado y hoy llegó tarde, con gafas de sol. Su entrenador te mira a ti.', options: [
    { label: 'Contarle tu peor partido', effects: { mentor: { grow: 1, bond: 10 } }, result: 'Se quitó las gafas a mitad de la historia.' },
    { label: 'Que cargue los balones un mes', effects: { mentor: { grow: 2, bond: -9 }, coach: 2 }, result: 'Los cargó. Sin mirarte.' },
    { label: 'Dejar que lo disfrute', effects: { mentor: { grow: -1, bond: 9 }, morale: 2 }, result: 'El sábado siguiente no tocó una.' }] },
  { id: 'juvenil-casa', title: 'Echa de menos su casa', text: '{who} vive en la residencia y lleva tres noches sin dormir. Quiere dejarlo.', options: [
    { label: 'Invitarlo a cenar en familia', effects: { mentor: { grow: 0, bond: 18 }, innerCircle: 3 }, result: 'Repitió dos veces y se quedó dormido en el sofá.' },
    { label: 'Pagar el viaje a sus padres', effects: { mentor: { grow: 1, bond: 14 }, money: -0.5 }, result: 'Jugó con ellos en la grada. Otro chaval.' },
    { label: 'Esto es así: aguanta', effects: { mentor: { grow: 1, bond: -12 } }, result: 'Aguantó. Pero ya no te lo cuenta.' }] },
  { id: 'juvenil-banquillo', title: 'No juega', text: 'Van cuatro partidos en el banquillo. {who} te pide que hables con su entrenador.', options: [
    { label: 'Quedarte con él a entrenar', effects: { mentor: { grow: 2, bond: 8 }, energy: -8 }, result: 'Dos semanas después era titular. Se lo ganó solo.' },
    { label: 'Hacer esa llamada', effects: { mentor: { grow: -1, bond: 10 }, coach: -2 }, result: 'Jugó. En el vestuario ya le llaman «el enchufado».' },
    { label: 'Que hable él', effects: { mentor: { grow: 1, bond: -2 } }, result: 'Habló. Le temblaba la voz, pero habló.' }] },
  { id: 'juvenil-regate', title: 'Un vídeo suyo se hace viral', text: '{who} tiró un caño de espaldas y lo han visto medio millón de personas. Quiere repetirlo en cada partido.', options: [
    { label: 'Enseñarle cuándo y dónde', effects: { mentor: { grow: 2, bond: 6 } }, result: 'El siguiente caño acabó en gol.' },
    { label: 'Que lo haga siempre', effects: { mentor: { grow: 0, bond: 11 }, fans: 2 }, result: 'Más vídeos. Menos puntos.' },
    { label: 'Prohibírselo', effects: { mentor: { grow: 1, bond: -11 } }, result: 'Juega más simple. Y más triste.' }] },
  { id: 'juvenil-oferta', title: 'Un agente ronda al chaval', text: 'Alguien con traje le promete a {who} un coche y un club grande. Te enseña el contrato.', options: [
    { label: 'Leerlo juntos, línea a línea', effects: { mentor: { grow: 1, bond: 15 } }, result: 'En la página once estaba la trampa.' },
    { label: 'Echar al agente', effects: { mentor: { grow: 0, bond: 3 }, press: -2 }, result: 'Se fue. {who} no sabe si darte las gracias.' },
    { label: 'Es tu vida, tú decides', effects: { mentor: { grow: 0, bond: -10 } }, result: 'No firmó, por poco. Esperaba otra respuesta.' }] },
  { id: 'juvenil-lesion', title: 'Su primera lesión', text: '{who} se ha roto el menisco. En la camilla solo pregunta si volverá a correr igual.', options: [
    { label: 'Ir con él a cada sesión', effects: { mentor: { grow: 1, bond: 16 }, energy: -6 }, result: 'Volvió antes de lo previsto, y más fuerte.' },
    { label: 'Mandarle a tu fisio', effects: { mentor: { grow: 1, bond: 8 }, money: -0.3 }, result: 'Las mejores manos de la ciudad.' },
    { label: 'Mandarle ánimos', effects: { mentor: { grow: -1, bond: -4 } }, result: 'Leyó el mensaje. No contestó.' }] },
  { id: 'juvenil-penalti', title: 'Falló el penalti de la final', text: 'Final juvenil. {who} lo tiró a las nubes y no ha salido del vestuario.', options: [
    { label: 'Sentarte a su lado sin decir nada', effects: { mentor: { grow: 1, bond: 15 } }, result: 'A la media hora dijo: «El próximo también lo tiro yo».' },
    { label: 'Cien penaltis mañana', effects: { mentor: { grow: 2, bond: 1 } }, result: 'Marcó noventa y uno.' },
    { label: 'Hay que tener más carácter', effects: { mentor: { grow: 0, bond: -14 } }, result: 'Lo dijiste delante de todos.' }] },
  { id: 'juvenil-debut', title: 'Debuta {who}', text: '{who} cumple 18 y sube al primer equipo del {club}. Le dan la taquilla de al lado de la tuya. «Todo esto es por usted.»', options: [
    { label: 'Darle tus espinilleras de siempre', effects: { dressingRoom: 6, morale: 8, fans: 2 }, result: 'Las lleva puestas. Le quedan grandes.' },
    { label: '«Ahora me llamas de tú»', effects: { dressingRoom: 8, morale: 6, charisma: 2 }, result: 'Le cuesta dos semanas.' }] },
  { id: 'juvenil-rival', title: '{who} ficha por el {other}', text: 'Lo dice la radio antes de que te llame: {who} se va con tu rival de siempre. «Allí creen en mí», declara.', options: [
    { label: 'Desearle suerte', effects: { reputation: 3, morale: -3 }, result: 'Ves la foto con la otra camiseta más tiempo del necesario.' },
    { label: 'Nos veremos en el campo', effects: { form: 0.15, fans: 4, press: 2 }, result: 'Ya hay fecha. Y titular.' }] },
  { id: 'juvenil-lejos', title: 'El camino de {who}', text: '{who} debuta con el {other}. Ya no compartís club, pero te manda una foto de la taquilla: ha pegado una estampa tuya.', options: [
    { label: 'Llamarlo', effects: { morale: 7, innerCircle: 3 }, result: 'Una hora de teléfono. Sigue hablando de usted.' }] },
  { id: 'juvenil-enfrente', title: '{who} está enfrente', text: 'Próximo partido: el {other}. El chaval al que enseñaste a proteger el balón lo va a proteger de ti.', options: [
    { label: 'Conoces todos sus trucos', effects: { form: 0.12, coach: 3 }, result: 'Se los enseñaste tú.' },
    { label: 'Esperarlo en el túnel con un abrazo', effects: { morale: 7, press: 3 }, result: 'La foto del partido se hizo antes de empezar.' }] },
  { id: 'juvenil-figura', title: 'El alumno', text: '{who} recoge el premio a la revelación del curso. Sube, busca tu cara entre el público y dice tu nombre antes que el de nadie.', options: [
    { label: 'Aplaudir de pie', effects: { reputation: 5, morale: 10, fans: 4 }, result: 'Hay goles que se marcan así.' }] },
];
