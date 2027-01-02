import type { Effect } from '../config/press.ts';
import type { Tale } from '../types/index.ts';

/** Historias de quien entrena. Voces: yo, capi, joven, él, otro, presi, director, ayudante, médico, hincha, leyenda. */
export const TALES_DT: readonly Tale<Effect>[] = [
  { id: 'dt-once', when: 'inicio', cues: [
    { at: 'despacho', night: true, with: ['yo', 'ayudante'], shot: 'general', title: 'Once chapas', say: 'Una pizarra, once chapas y la cafetera vacía. Son las tres de la mañana.' },
    { by: 'ayudante', say: 'Llevamos cuatro horas. Falta una sola chapa. ¿La pongo con la cabeza o con el corazón?' }],
  turns: [
    { label: 'Con la cabeza', cues: [{ by: 'ayudante', say: 'Entonces hay que repetirlo hasta que salga dormidos.' }, { at: 'campo', with: ['yo', 'él', 'otro'], shot: 'general', say: 'Por la mañana, conos por todas partes.' }], picks: [
      { label: 'Salir jugando desde atrás', end: 'Diez desastres. El once sale como un reloj.', fx: { known: 9, legs: -3 } },
      { label: 'Trabajar a {who} aparte', end: '{who} se queda una hora más contigo. Se le nota en los pies.', fx: { grow: 1, who: 5, rest: -4 } }] },
    { label: 'Con el corazón', cues: [{ at: 'vestuario', with: ['yo', 'él', 'otro'], shot: 'general', say: 'Colocas la chapa de {who}. Cuando lo lee, mira dos veces.' }, { by: 'otro', say: '¿Y yo, míster?' }], picks: [
      { label: 'Tú eres mi plan para ganar', end: 'No sabe si creerte. Entrena por si acaso.', fx: { who: 8, other: 3 } },
      { label: 'Gánatelo el jueves', end: 'El jueves vuelan hasta las espinilleras.', fx: { who: 6, other: -2, team: 3, legs: -3 } }] }] },
  { id: 'dt-tormenta', when: 'mal', cues: [
    { at: 'fuera', night: true, rain: true, with: ['yo', 'hincha'], shot: 'general', title: 'Cien personas bajo la lluvia', say: 'Esperan en la puerta desde que acabó el partido. Nadie grita. Es peor.' },
    { by: 'hincha', say: 'No venimos a echarle. Venimos a que nos lo explique.' }],
  turns: [
    { label: 'Salir y explicarlo', cues: [{ shot: 'medio', by: 'yo', say: '¿Qué queréis saber?' }, { by: 'hincha', say: '¿Tiene arreglo? Diga la verdad.' }], picks: [
      { label: 'Sí, y será jugando mejor', end: 'Alguien te tapa con su paraguas. Ahora te miran.', fx: { fans: 8, board: -1 } },
      { label: 'Sí, pero va a doler', end: 'Asienten. De sufrir saben mucho.', fx: { fans: 5, board: 3 } }] },
    { label: 'Que entren todos', cues: [{ at: 'estadio', night: true, with: ['yo', 'hincha', 'capi'], shot: 'general', say: 'Cien personas empapadas en la grada. Los jugadores salen al césped sin entender nada.' }, { by: 'capi', say: '¿Y ahora, míster?' }], picks: [
      { label: 'Entrenar delante de ellos', end: 'Nadie ha corrido así en todo el año.', fx: { fans: 5, known: 5, legs: -5 } },
      { label: 'Que suban a saludar', end: 'Hay abrazos, y una señora riñe a {who}. Con razón.', fx: { fans: 4, team: 6, who: -2 } }] }] },
  { id: 'dt-promesa', cues: [
    { at: 'pasillo', with: ['yo', 'él'], shot: 'general', title: 'La maleta', holds: { él: 'maleta' }, say: '{who} está en el pasillo con una maleta. No hay viaje hasta el sábado.' },
    { by: 'él', say: 'Creo que aquí ya no aprendo, míster. Dígame que me equivoco.' }],
  turns: [
    { label: 'Te equivocas', cues: [{ at: 'campo', with: ['yo', 'él'], shot: 'general', say: 'Le quitas la maleta y le das un balón.' }, { by: 'él', say: '¿Ahora? ¿Con zapatos?' }], picks: [
      { label: 'Enseñarle tu mejor truco', end: 'Te rompes el pantalón. Él se lleva el truco para siempre.', fx: { grow: 1, who: 7, fame: 0.5 } },
      { label: 'Ponerle un reto al mes', end: 'Lo escribe en la maleta. La maleta se queda en su taquilla.', fx: { who: 10, promise: true } }] },
    { label: 'Puede que tengas razón', cues: [{ by: 'él', say: 'Esperaba que mintiera.' }, { by: 'yo', shot: 'cerca', say: 'Yo no miento a mi gente. ¿Qué necesitas?' }], picks: [
      { label: 'Más responsabilidad', end: 'Le das la charla del próximo partido. Habla mejor que tú.', fx: { who: 8, team: 3, board: -1 } },
      { label: 'Unos días en casa', end: 'Vuelve el jueves, sin maleta y con empanadas para todos.', fx: { who: 9, rest: 15, team: 2 } }] }] },
  { id: 'dt-apuesta', when: 'bien', cues: [
    { at: 'vestuario', with: ['yo', 'capi', 'él', 'otro'], shot: 'general', title: 'La apuesta', say: 'Ganan, se ríen y empiezan a llegar justos. {capi} te pone una maquinilla en la mano.' },
    { by: 'capi', say: 'Si ganamos tres más, el míster se rapa. Lo hemos votado.' }],
  turns: [
    { label: 'Aceptar', cues: [{ by: 'yo', shot: 'cerca', say: 'Hecho. Pero si no, os rapáis vosotros.' }, { shot: 'general', say: 'Se hace un silencio. {other} se toca el flequillo.' }], picks: [
      { label: 'Firmarlo en la pizarra', end: 'Nadie borra esa esquina. Nadie llega tarde.', fx: { team: 7, board: -1 } },
      { label: 'Contarlo en la prensa', end: 'La ciudad entera cuenta partidos. Y peluqueros.', fx: { fans: 6, team: 4, post: 'gesto' } }] },
    { label: 'Aquí no se apuesta', cues: [{ by: 'yo', shot: 'cerca', say: 'Cuando todo va bien es cuando se pierde una liga.' }, { by: 'capi', say: 'Entendido. ¿Entonces qué?' }], picks: [
      { label: 'Sesión doble', end: 'Protestan. El domingo corren más que nadie.', fx: { known: 7, team: -3, board: 3, legs: -4 } },
      { label: 'Cada uno entrena su defecto', end: '{who} se lo toma en serio. Muy en serio.', fx: { grow: 1, known: 3, team: -1 } }] }] },
  { id: 'dt-archivo', when: 'invierno', cues: [
    { at: 'despacho', with: ['yo', 'leyenda'], shot: 'general', title: 'La cinta del 74', sound: 'puerta', say: 'Una leyenda del club entra con una cinta de vídeo y un aparato para verla.' },
    { by: 'leyenda', say: 'Invierno, el equipo cansado y medio lleno de dudas. Lo mismo que usted tiene ahora. ¿Quiere ver qué hicimos?' }],
  turns: [
    { label: 'Ponerla para todos', cues: [{ at: 'vestuario', with: ['yo', 'leyenda', 'joven'], shot: 'general', say: 'Blanco y negro, barro hasta las rodillas. Nadie mira el móvil.' }, { by: 'joven', say: '¿Y cómo aguantaban?' }], picks: [
      { label: 'Que lo cuente quien estuvo', end: 'Habla veinte minutos. Alguien se seca los ojos con una media.', fx: { team: 8 } },
      { label: 'Copiar esa jugada', end: 'Cincuenta años después, el saque de banda sigue funcionando.', fx: { known: 8, team: 2 } }] },
    { label: 'Verla a solas', cues: [{ by: 'leyenda', say: 'Ahí. ¿Lo ve? Paramos dos días. Nos llamaron locos.' }, { by: 'yo', shot: 'cerca', say: '(Dos días. En pleno invierno.)' }], picks: [
      { label: 'Parar dos días', end: 'Vuelven corriendo por el pasillo. Como niños.', fx: { legs: 13, team: 3, board: -3 } },
      { label: 'Parar solo a los cansados', end: 'Nadie se queja. Casi nadie.', fx: { legs: 7, team: -1 } }] }] },
  { id: 'dt-final', when: 'final', cues: [
    { at: 'campo', night: true, with: ['yo', 'presi'], shot: 'general', title: 'El centro del campo', say: 'Quien preside el club te ha citado en el punto central. Solo hay una luz encendida.' },
    { by: 'presi', say: 'Mi familia lleva tres generaciones aquí. Dígame qué va a quedar de usted cuando se vaya.' }],
  turns: [
    { label: 'Una forma de jugar', cues: [{ by: 'presi', say: 'Eso no cabe en una vitrina.' }, { by: 'yo', shot: 'cerca', say: 'No. Pero se ve desde la última fila.' }], picks: [
      { label: 'Enseñarle la pizarra', end: 'Acaba moviendo chapas en el césped, con el traje manchado.', fx: { board: 7, known: 3 } },
      { label: 'Invitarle a un entrenamiento', end: 'Viene. Le hacen un caño. Repite cada martes.', fx: { board: 5, team: 4 } }] },
    { label: 'Un jugador de la casa', cues: [{ by: 'presi', say: '¿Ya sabe quién?' }, { with: ['yo', 'presi', 'él'], shot: 'general', say: 'Al fondo, a oscuras, {who} sigue tirando a puerta.' }], picks: [
      { label: 'Ir a ayudarle', end: 'Le corriges el pie de apoyo. Solo eso. Era eso.', fx: { grow: 1, who: 6, board: 3 } },
      { label: 'Dejarle y mirar', end: 'Ninguno habla. Entra la última. «Ese», dices.', fx: { board: 6, who: 3 } }] }] },
];
