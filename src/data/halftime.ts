import type { HalftimeId } from '../types/index.ts';

type Lines = readonly string[];
export type HalftimeScore = 'gana' | 'golea' | 'empata' | 'empata0' | 'pierde' | 'hundido';
export type HalftimeForm = 'gol' | 'bien' | 'normal' | 'mal';
export interface HalftimeOption { id: HalftimeId; label: string; sub: string; say: string; back: string; mood: 'calma' | 'bien' | 'mal' }

/** Lo que dice el DT nada más entrar. Huecos: {score} {rival} {me} {mate}. */
export const HALFTIME_TEAM: Record<HalftimeScore, Lines> = {
  gana: ['{score}. Bien. Pero ahora mismo {rival} está en su vestuario jurándose que esto no queda así.', 'Vamos por delante y nos lo hemos ganado. Quedan cuarenta y cinco minutos: nadie se me relaja.', 'Agua, aire y a escuchar. {score} no es nada. Un despiste y volvemos a empezar.'],
  golea: ['{score}. Así se juega. Ahora respeto: a {rival} no se le perdona ni se le humilla.', 'No tengo mucho que decir y me encanta. Que corra el balón, y el que esté cansado que lo diga.'],
  empata: ['{score}. Están ahí, a tiro. Quien quiera más este partido se lo lleva.', 'Empatados. Hemos hecho lo difícil y fallado lo fácil. Eso tiene arreglo, y se arregla ahora.', 'Partido abierto. El siguiente gol lo cambia todo, así que vamos a ser nosotros.'],
  empata0: ['Cero a cero. He visto procesiones con más ritmo. ¿Alguien quiere tirar a puerta?', 'Bien atrás, tímidos arriba. {rival} tiene miedo y no lo estamos oliendo.'],
  pierde: ['{score}. ¿Os duele? Bien. Al que no le duela, que se vaya duchando.', 'Vamos perdiendo contra un {rival} que no nos ha ganado ni un balón: se los hemos regalado.', 'Un gol. Estamos a UN gol. Mirad la camiseta que lleváis puesta y decidme si no la vais a pelear.'],
  hundido: ['{score}. No voy a gritar. Solo quiero saber quién va a salir ahí a dar la cara.', 'Cabezas arriba. El marcador ya no lo cambio yo: el orgullo, sí lo podéis cambiar vosotros.'],
};
/** Y lo que te dice a ti. */
export const HALFTIME_YOU: Record<HalftimeForm, Lines> = {
  gol: ['Y tú, {me}: qué primera parte. Te van a poner a dos encima. ¿Cómo lo hacemos?', '{me}, les tienes miedo metido en el cuerpo. ¿Qué me das ahora?'],
  bien: ['{me}, me está gustando lo que haces. Dime qué ves ahí dentro.', '{me}, estás fino. Quiero oírte: ¿qué necesitas del equipo?'],
  normal: ['{me}, estás correcto. Correcto no gana partidos. ¿Qué vas a hacer tú?', '{me}, te veo a medias. ¿Dónde está el resto?'],
  mal: ['{me}, mírame. ¿Dónde has estado estos cuarenta y cinco minutos?', '{me}, el banquillo está lleno de gente que quiere tu sitio. Convénceme.'],
};
const o = (id: HalftimeId, label: string, sub: string, say: string, back: string, mood: HalftimeOption['mood'] = 'bien'): HalftimeOption => ({ id, label, sub, say, back, mood });
export const HALFTIME_OPTIONS: Record<HalftimeId, readonly HalftimeOption[]> = {
  animar: [o('animar', '«¡Vamos, equipo!»', 'Todos con más aire', '¡Arriba! ¡Nadie en este vestuario se rinde! ¡Uno por el de al lado, vamos!', '¡Eso es! ¡Así quiero oír a este vestuario!'), o('animar', '«Juntos, hasta el final»', 'Todos con más aire', 'Llevamos todo el año corriendo por esto. Cuarenta y cinco minutos más. Juntos.', 'Ya lo habéis oído. No tengo nada que añadir.')],
  balon: [o('balon', '«Dadme el balón»', 'Te buscan mucho más', 'Buscadme. Estoy encontrando el hueco siempre en el mismo sitio. Dádmela y la hago.', 'Ya oísteis. Balón a {me} cuando esté libre. Y tú, no me falles.')],
  calma: [o('calma', 'Beber y respirar', 'Recuperas energía', 'Tranquilo, míster. Guardo aire y salgo a tope.', 'Bien. Bebe, siéntate y sal con la cabeza fría.', 'calma')],
  atacar: [o('atacar', '«Vamos a por ellos»', 'El equipo ataca', 'Están muertos, míster. Si adelantamos líneas, los encerramos.', 'Me gusta. Adelantamos la línea y les ahogamos la salida. ¡Con dos narices!')],
  cerrar: [o('cerrar', '«Cerremos atrás»', 'El equipo defiende', 'Ahora toca sufrir juntos. Líneas pegadas y salimos a la contra.', 'De acuerdo. Todos detrás del balón y al primer robo, velocidad.', 'calma')],
  aceptar: [o('aceptar', '«Tiene razón»', 'El DT te da margen', 'Tiene razón, míster. No es excusa. Lo arreglo ahora.', 'Eso quería oír. Tienes quince minutos para demostrármelo.', 'calma')],
  contestar: [o('contestar', '«¿Y los demás qué?»', 'Rabia, pero el DT se enfada', '¿Solo yo? ¡Aquí no la ha tocado nadie! ¡Que me la den al pie y ya verá!', '¡A mí no me levantes la voz! Una más así y te sientas a mi lado.', 'mal')],
  promesa: [o('promesa', '«Ahora marco yo»', 'Si marcas o asistes, cumples', 'Míster, apúntelo: en esta parte aparezco yo.', 'Apuntado queda. Y lo ha oído todo el vestuario.', 'calma')],
};
/** El grito antes de volver al campo. */
export const HALFTIME_OUT: Lines = ['¡Una, dos y tres! ¡EQUIPO!', '¡Arriba todos! ¡A por el segundo tiempo!', '¡Manos al centro! ¡Vamos, vamos, vamos!'];
