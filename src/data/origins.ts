import type { Look, OriginId, Position, StartWhen } from '../types/index.ts';

export const ORIGIN_TEXT: Record<OriginId, { name: string; text: string; /** Bienvenida. */ kicker: string; title: string; welcome: string }> = {
  barrio: { name: 'El barrio', text: 'Quince años y una cancha de cemento. Todo por hacer.', kicker: '', title: '', welcome: '' },
  familia: { name: 'Grandes expectativas', text: 'Familia de leyendas: fama y dinero, pero el vestuario te mira raro.', kicker: 'El apellido pesa', title: 'Grandes expectativas', welcome: 'En tu casa hay más copas que platos. {club} te presenta con más cámaras que minutos jugados, y en el vestuario alguien murmura «el hijo de». Toca demostrar que el sitio es tuyo.' },
  humilde: { name: 'Subir a la cima', text: 'Sin dinero ni contactos. Los tuyos, a muerte contigo.', kicker: 'Nadie te regaló nada', title: 'Subir a la cima', welcome: 'Dos autobuses para ir a entrenar y las botas heredadas de tu primo. {club} te da una oportunidad. En casa han puesto la camiseta en la pared.' },
  regreso: { name: 'Volver a la gloria', text: 'Ibas para estrella y te rompiste. Buen nivel, cuerpo delicado.', kicker: 'Catorce meses después', title: 'Volver a la gloria', welcome: 'Dijeron que no volverías a correr igual. {club} se atrevió a llamarte cuando nadie lo hacía. La rodilla aguanta; falta saber si tú también.' },
  cero: { name: 'Desde cero', text: 'Dieciocho años y sin pasado: nadie sabe hasta dónde llegas.', kicker: 'Página en blanco', title: 'Desde cero', welcome: 'Dieciocho años, primer contrato y ni una línea en los periódicos. En {club} preguntan quién eres. Contéstales en el campo.' },
  propia: { name: 'A tu manera', text: 'Tú pones la edad, el nivel y el club.', kicker: 'Tu historia', title: 'A tu manera', welcome: 'Nadie más ha empezado así. {club} te da la camiseta; lo que venga después lo escribes tú.' },
  real: { name: 'Futbolista real', text: 'Ponte en las botas de un jugador de verdad, en su club.', kicker: '{club}', title: '{name}', welcome: 'Todos conocen tu cara y todos esperan algo de ti. Desde hoy, lo que haga {name} lo decides tú.' },
  leyenda: { name: 'Leyenda', text: 'Una figura de siempre, joven otra vez y en el club que quieras.', kicker: 'De vuelta', title: '{name}', welcome: 'Las fotos en blanco y negro se quedan cortas. {name} vuelve a tener toda la carrera por delante, y {club} es quien se frota los ojos.' },
};
export const WHEN_TEXT: Record<StartWhen, { name: string; text: string }> = {
  agosto: { name: 'Agosto', text: 'El curso entero por delante.' },
  enero: { name: 'Enero', text: 'Media liga jugada: la tabla ya aprieta.' },
  marzo: { name: 'Marzo', text: 'Recta final: cada punto vale un título o un descenso.' },
};

export interface Legend { id: string; name: string; nationId: string; position: Position; jersey: number; ovr: number; look: Look }
/** "nombre|país|puesto|dorsal|nivel|piel pelo color". Llegan jóvenes: aún les queda por crecer. */
const LIST = `
Pelé|br|DC|10|89|4 1 0
Diego Maradona|ar|MCO|10|89|2 4 0
Johan Cruyff|nl|DC|14|88|0 5 2
Zinedine Zidane|fr|MCO|10|87|1 0 1
Ronaldo Nazário|br|DC|9|89|3 0 0
Ronaldinho|br|EI|10|88|3 6 0
Alfredo Di Stéfano|ar|DC|9|87|1 1 3
Ferenc Puskás|hu|DC|10|87|1 1 0
Franz Beckenbauer|de|DFC|5|87|0 1 1
Paolo Maldini|it|LI|3|87|1 5 1
Franco Baresi|it|DFC|6|86|1 1 2
Roberto Carlos|br|LI|3|85|3 0 0
Cafú|br|LD|2|85|3 1 0
Carles Puyol|es|DFC|5|85|1 5 1
Xavi Hernández|es|MC|6|86|1 1 0
Andrés Iniesta|es|MC|8|86|0 1 1
Andrea Pirlo|it|MCD|21|85|1 5 1
Lothar Matthäus|de|MC|10|86|0 1 2
Thierry Henry|fr|DC|14|87|4 0 0
Marco van Basten|nl|DC|9|87|0 1 2
Luís Figo|pt|ED|7|86|1 1 0
Eusébio|pt|DC|10|87|4 1 0
George Best|en|ED|7|86|0 5 0
Raúl González|es|DC|7|85|1 1 0
Samuel Eto'o|cm|DC|9|86|5 1 0
Didier Drogba|ci|DC|11|85|5 5 0
Carlos Valderrama|co|MCO|10|84|2 4 4
René Higuita|co|POR|1|82|2 4 0
Hugo Sánchez|mx|DC|9|85|2 4 0
Iker Casillas|es|POR|1|86|1 1 0
Gianluigi Buffon|it|POR|1|87|1 5 0`;
export const LEGENDS: Legend[] = LIST.trim().split('\n').map((row) => {
  const [name, nationId, position, jersey, ovr, look] = row.split('|') as [string, string, Position, string, string, string];
  const [skin, hair, hairColor] = look.split(' ').map(Number) as [number, number, number];
  return { id: name, name, nationId, position, jersey: Number(jersey), ovr: Number(ovr), look: { skin, hair, hairColor } };
});
export const LEGEND_START = { age: 20, under: 4, potential: 98 } as const;
