import type { TitleId } from '../types/index.ts';
import type { Reply } from './gala.ts';

export type Place = 'cesped' | 'campo' | 'barrio' | 'vestuario' | 'autobus' | 'avion';
export interface TitleScene {
  /** Lo que canta el locutor al alzarla. */
  shout: string;
  /** Antes de alzarla: quién habla y qué dice. */
  before: readonly [who: string, text: string];
  /** Dónde sigue la fiesta. */
  after: readonly { place: Place; who: string; text: string }[];
}
/** Huecos: {me} {club} {competition} {year} {rival} {score} {captain} {coach} {boss} {parent} {n}. */
export const TITLES: Record<TitleId, TitleScene> = {
  juvenil: { shout: '¡Campeones! {competition}: ¡{club}, campeón!', before: ['Presidente del barrio', 'La copa es de lata y el podio, un banco del parque. Da igual: es vuestra.'], after: [{ place: 'barrio', who: 'Tu madre', text: '¡Ese es el mío! Bajad de la valla, que hay tortilla para todos.' }] },
  'copa-juvenil': { shout: '¡Campeones! {competition}: ¡se queda en el barrio!', before: ['Presidente del barrio', 'Vinieron a mirar tres ojeadores y medio barrio. Sube a por la copa, {me}.'], after: [{ place: 'barrio', who: 'Tu abuelo', text: 'Yo jugué una final aquí. La perdimos. Así que gracias, chaval.' }] },
  filial: { shout: '¡{club}, campeón de {competition}!', before: ['El delegado', 'Sin megafonía ni alfombra. Pero la copa es de verdad, y es vuestra.'], after: [{ place: 'campo', who: '{boss}, DT del {parent}', text: 'He venido a verte a ti. Sigue así y nos vemos arriba.' }, { place: 'campo', who: 'Tu madre', text: '¡Ese es el nuestro! Una foto con la copa, que esta va al salón.' }] },
  liga: { shout: '¡{club}, campeón de {competition}!', before: ['Megafonía', 'Una temporada entera, jornada a jornada. Señoras y señores: los campeones.'], after: [{ place: 'vestuario', who: '{coach}', text: 'Las ligas no se ganan en un día. Se ganan los martes que llovía y vinisteis igual.' }, { place: 'autobus', who: 'La afición', text: '¡Campeones, campeones! No cabe nadie más en la calle.' }] },
  segunda: { shout: '¡Campeones de Segunda y a Primera! ¡{club} sube!', before: ['Megafonía', 'Lo han conseguido. El año que viene, esta ciudad juega en Primera.'], after: [{ place: 'autobus', who: 'La afición', text: '¡Somos de Primera! Hay gente llorando que no ha visto un partido en su vida.' }] },
  copa: { shout: '¡{club} gana la final y se lleva la copa!', before: ['Megafonía', '{competition}, final: {score} ante {rival}. Suben los campeones.'], after: [{ place: 'vestuario', who: '{captain}', text: '¿Quién ha metido la copa en la ducha? Da igual. ¡Dejadla ahí!' }] },
  europa: { shout: '¡{club} es campeón de Europa!', before: ['Himno de la Champions', '{score} ante {rival}. Pasas al lado de la copa y esta vez no hay que mirarla de reojo.'], after: [{ place: 'vestuario', who: '{coach}', text: 'Miraos. Dentro de treinta años alguien os parará por la calle por esta noche.' }, { place: 'autobus', who: 'La afición', text: 'Son las cinco de la mañana y la ciudad sigue despierta. ¡Campeones de Europa!' }] },
  libertadores: { shout: '¡{club} es campeón de América!', before: ['El estadio', '{score} ante {rival}. Papelitos, bombos y una copa con cien placas. Falta la vuestra.'], after: [{ place: 'vestuario', who: '{captain}', text: '¡Los que dicen que esto se juega y ya está no han viajado en ese avión! ¡Dale, campeón!' }, { place: 'autobus', who: 'La hinchada', text: 'Cuatro horas para cruzar la ciudad. Nadie tiene prisa: hoy no trabaja nadie.' }] },
  uel: { shout: '¡La Europa League es de {club}!', before: ['Megafonía', '{score} ante {rival}. Quince kilos de plata y ni un asa: hay que abrazarla.'], after: [{ place: 'vestuario', who: '{captain}', text: 'Pesa como un muerto. ¡Que alguien me releve, que quiero bailar!' }] },
  uecl: { shout: '¡{club}, campeón de la Conference League!', before: ['Megafonía', '{score} ante {rival}. Viajes largos, campos helados y, al final, un trofeo europeo.'], after: [{ place: 'vestuario', who: '{coach}', text: 'Se reían de esta copa en septiembre. Preguntadles ahora.' }] },
  clubes: { shout: '¡{club} es el mejor club del mundo!', before: ['Megafonía', '{score} ante {rival}. No queda nadie a quien ganar en todo el planeta.'], after: [{ place: 'vestuario', who: '{captain}', text: 'Campeones del mundo. Decidlo despacio, que suena mejor.' }, { place: 'avion', who: 'El piloto', text: 'Aterrizamos en casa con un pasajero de más. Va en primera, y es de oro.' }] },
  mundial: { shout: '¡{club}, campeona del mundo!', before: ['El estadio', '{score} ante {rival}. De pequeño dibujabas esta copa en los cuadernos.'], after: [{ place: 'avion', who: 'Tu madre', text: 'Te he visto en la tele con la copa. ¿Has comido algo?' }, { place: 'autobus', who: 'Un país entero', text: '¡Campeones del mundo! Hoy no hay equipos: hay una camiseta.' }] },
  continental: { shout: '¡{club} gana la {competition}!', before: ['El estadio', '{score} ante {rival}. Suena el himno y esta vez lo canta hasta el utillero.'], after: [{ place: 'avion', who: '{captain}', text: 'La copa baja la primera. Luego nosotros, por orden de voz.' }, { place: 'autobus', who: 'Un país entero', text: '¡Campeones! Han pintado de tus colores hasta las fuentes.' }] },
};
/** Quién te cede el trofeo. */
export const LIFT = {
  captain: 'Eres el capitán. Todos se agachan, cuentan hasta tres y te miran.',
  pass: ['Ven aquí, {me}. Esta también la levantas tú.', 'Agárrala fuerte, {me}. Que te vean desde casa.'],
  hurt: 'El que está lesionado también es campeón. Ven, {me}, apóyate en mí y levántala.',
  double: '¡Doblete! Dos títulos en una temporada. La vitrina se queda pequeña.',
  many: '¡Y van {n} títulos esta temporada! Esto no lo ha visto nadie por aquí.',
};
export const PARTY: Reply[] = [
  { label: 'Para la afición', line: '¡Esta copa es de los que vinieron cuando perdíamos!', effects: { fans: 5, morale: 2 } },
  { label: 'Abrazar al equipo', line: 'Juntas a todos en un corro. Hoy no hay suplentes.', effects: { dressingRoom: 5, morale: 2 } },
  { label: 'Quiero otra', line: 'Muy bonita. ¿Cuándo empieza la siguiente?', effects: { coach: 3, press: 2, charisma: 1 } },
];
