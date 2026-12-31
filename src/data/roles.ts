import type { Focus, PlotId, RoleId } from '../types/index.ts';

export type FocusIcon = 'fisico' | 'tecnica' | 'tactica' | 'balon-parado' | 'guante' | 'salida' | 'aereo' | 'robo' | 'centro' | 'diana';
/** `gains`: lo que entrena. `gives`: lo que se nota el día del partido. */
export interface TrainText { name: string; gains: string; gives: string; icon: FocusIcon }
const run = (name: string, gains: string, gives: string): TrainText => ({ name, gains, gives, icon: 'fisico' });

export const TRAIN_TEXT: Record<RoleId, Record<Focus, TrainText>> = {
  POR: {
    fisico: { name: 'Bajo palos', gains: 'reflejos y penaltis', gives: 'paras más', icon: 'guante' }, tecnica: { name: 'Mano a mano', gains: 'salidas, colocación', gives: 'sales más rápido', icon: 'salida' },
    tactica: { name: 'Juego de pies', gains: 'saque, pase, visión', gives: 'saques al pie', icon: 'tactica' }, 'balon-parado': { name: 'Por alto', gains: 'centros, fuerza', gives: 'mandas en el área', icon: 'aereo' },
  },
  DFC: {
    fisico: run('Fuerza', 'fuerza, ritmo', 'ganas los choques'), tecnica: { name: 'Al corte', gains: 'entrada, colocación', gives: 'robas más', icon: 'robo' },
    tactica: { name: 'Sacar el balón', gains: 'pase, visión', gives: 'sales jugando', icon: 'tactica' }, 'balon-parado': { name: 'Juego aéreo', gains: 'cabeza, fuerza', gives: 'mandas por alto', icon: 'aereo' },
  },
  LAT: {
    fisico: run('Ida y vuelta', 'ritmo, aguante', 'subes y bajas'), tecnica: { name: 'Cerrar la banda', gains: 'entrada, colocación', gives: 'robas más', icon: 'robo' },
    tactica: { name: 'Centros', gains: 'pase, visión', gives: 'centros medidos', icon: 'centro' }, 'balon-parado': { name: 'Subir la banda', gains: 'regate, ritmo', gives: 'te vas del tuyo', icon: 'tecnica' },
  },
  MCD: {
    fisico: run('Motor', 'aguante, fuerza', 'llegas a todo'), tecnica: { name: 'Anticipar', gains: 'entrada, colocación', gives: 'cortas más', icon: 'robo' },
    tactica: { name: 'Primer pase', gains: 'pase, visión', gives: 'sales jugando', icon: 'tactica' }, 'balon-parado': { name: 'Juego aéreo', gains: 'cabeza, fuerza', gives: 'ganas las divididas', icon: 'aereo' },
  },
  MC: {
    fisico: run('Motor', 'aguante, ritmo', 'aguantas los 90'), tecnica: { name: 'Girar y conducir', gains: 'regate, remate', gives: 'te giras mejor', icon: 'tecnica' },
    tactica: { name: 'Rondo', gains: 'pase, visión', gives: 'pases finos', icon: 'tactica' }, 'balon-parado': { name: 'Faltas', gains: 'falta, remate', gives: 'faltas a la escuadra', icon: 'balon-parado' },
  },
  MCO: {
    fisico: run('Físico', 'ritmo, aguante', 'aguantas los 90'), tecnica: { name: 'Último pase', gains: 'visión, pase', gives: 'ves el hueco', icon: 'tactica' },
    tactica: { name: 'Entre líneas', gains: 'regate, remate', gives: 'encaras y defines', icon: 'tecnica' }, 'balon-parado': { name: 'Faltas', gains: 'falta, remate', gives: 'faltas a la escuadra', icon: 'balon-parado' },
  },
  EXT: {
    fisico: run('Velocidad', 'ritmo, aguante', 'los dejas atrás'), tecnica: { name: 'Desborde', gains: 'regate, ritmo', gives: 'regateas mejor', icon: 'tecnica' },
    tactica: { name: 'Centros', gains: 'pase, visión', gives: 'centros medidos', icon: 'centro' }, 'balon-parado': { name: 'Definir', gains: 'remate, falta', gives: 'mejor disparo', icon: 'diana' },
  },
  DC: {
    fisico: run('Choque', 'fuerza, ritmo', 'aguantas al central'), tecnica: { name: 'Definición', gains: 'remate, regate', gives: 'mejor disparo', icon: 'diana' },
    tactica: { name: 'Desmarque', gains: 'colocación, remate', gives: 'llegas al remate', icon: 'centro' }, 'balon-parado': { name: 'Faltas', gains: 'falta, remate', gives: 'faltas a la escuadra', icon: 'balon-parado' },
  },
};

type Words = Partial<Record<'title' | 'text' | 'done' | 'fail', string>>;
/** La misma historia, contada desde los guantes o desde la defensa. Lo que no está aquí se cuenta igual para todos. */
const KEEPER: Partial<Record<PlotId, Words>> = {
  pitos: { text: 'La última te pasó por debajo del cuerpo y la grada no lo ha olvidado. Hoy cada saque va a sonar a silbidos.', done: 'Paraste, y los pitos se volvieron tu nombre.' },
  examen: { text: 'El segundo portero ha entrenado toda la semana con el peto de titular. Nadie te ha explicado por qué.', done: 'El otro portero volvió a su sitio: el banquillo.', fail: 'El segundo portero calentó más de la cuenta.' },
  duelo: { text: '{who} contra ti. Uno vive de meterlas y el otro de que no entren. Hoy solo duerme bien uno.', done: '{who} se fue sin marcar y sin mirarte.', fail: '{who} te marcó y se acordó de ti al celebrarlo.' },
  gigante: { text: 'Nadie apuesta por vosotros. {rival} va a tirar desde todas partes, y el que está debajo eres tú.', done: 'Todo el mundo preguntaba quién era ese portero.' },
  favorito: { text: 'Todos dan por hecho que ganáis. Tendrás dos sustos en todo el partido: lo difícil es estar despierto.', done: 'Llegaron una vez y ahí estabas.', fail: 'Noventa minutos mirando, y una que entró.' },
  goleador: { text: '{who} está en el mejor momento de su vida. Estudia dónde la pone, porque va a tener la suya.', done: 'Le adivinaste el palo a {who}.', fail: '{who} tuvo una. Fue suficiente.' },
  hundidos: { text: '{rival} se juega la vida: once atrás y un balón largo de vez en cuando. A ti te toca no enfriarte.' },
  asfixia: { title: 'Te van a apretar', text: '{rival} presiona hasta la línea de gol. Cada pase atrás será un problema: juega rápido y con la cabeza fría.', done: 'Saliste jugando con tres encima.', fail: 'Entre la presión y los nervios, el balón quemaba.' },
  abierto: { title: 'Lluvia de goles', text: 'Ninguno de los dos sabe defender. Va a haber ocasiones en las dos porterías: que la tuya aguante.', done: 'Un partido loco y tú, el único cuerdo.', fail: 'Llovió, y te mojaste.' },
  barro: { text: 'Lleva días lloviendo: el balón pesa, bota raro y se escapa de las manos. Hoy se despeja, no se adorna.', done: 'Los guantes, para tirar; los puntos, para casa.' },
  silbato: { text: 'Pita todo, y dentro del área más. Si sales, sal al balón: ellos van a buscar el penalti.' },
  promesa: { text: 'En la grada hay alguien de los tuyos que nunca te ha visto jugar. Le dijiste que hoy pararías una de las buenas.' },
  revancha: { text: 'La última vez te marcaron y lo celebraron delante de ti. Hoy se les puede devolver.' },
  desgaste: { text: 'Demasiados partidos seguidos. Los reflejos llegan una décima tarde: hoy toca colocarse bien.' },
  ojeador: { text: 'Un ojeador de un club grande busca portero y tiene entrada para hoy. Te va a mirar a ti, hasta cuando no pase nada.' },
};
const DEFENDER: Partial<Record<PlotId, Words>> = {
  duelo: { text: '{who} va a caer por tu zona toda la tarde. Todos quieren ver quién sale ganando.', done: '{who} no encontró por dónde pasarte.', fail: '{who} marcó y todas las cámaras te buscaron a ti.' },
  favorito: { text: 'Todos dan por hecho que ganáis. {rival} se va a encerrar y a esperar un despiste tuyo.', fail: 'Una contra, un despiste y toda la culpa atrás.' },
  gigante: { text: 'Nadie apuesta por vosotros. {rival} saldrá a pasar por encima: van a llegar por tu lado una y otra vez.' },
  abierto: { text: 'Ninguno de los dos sabe defender. Hoy alguien tiene que poner orden atrás, y esa camiseta es la tuya.', done: 'En medio del lío, tú pusiste orden.', fail: 'Aquello fue una autopista.' },
  ex: { text: 'Tu antiguo club. Sabes cómo ataca cada uno de ellos, y ellos saben por dónde sufres.' },
  promesa: { text: 'En la grada hay alguien de los tuyos que nunca te ha visto jugar. Le dijiste que hoy no pasaba nadie.' },
  asfixia: { text: '{rival} te va a apretar arriba desde el primer minuto. El primer pase es tuyo: si sale limpio, se quedan vendidos.' },
};
export const PLOT_ROLE_TEXT: Partial<Record<RoleId, Partial<Record<PlotId, Words>>>> = { POR: KEEPER, DFC: DEFENDER, LAT: DEFENDER, MCD: DEFENDER };

/** Lo que te dice el DT al descanso cuando tu trabajo no es marcar, y lo que le prometes. */
export const HALFTIME_ROLE: Record<'POR' | 'DEF', { gol: string[]; bien: string[]; normal: string[]; mal: string[]; promise: { label: string; sub: string; say: string }; kept: string; broken: string }> = {
  POR: {
    gol: ['{me}, me quito el sombrero. ¿Quién te ha dicho que el portero también decide arriba?'],
    bien: ['{me}, nos has salvado tú. Míralos a la cara: te deben una. ¿Qué necesitas de ellos?', 'Si estamos vivos es por esas manos, {me}. ¿Qué ves desde ahí atrás?'],
    normal: ['{me}, te quiero oír más. Desde ahí lo ves todo: ordénalos.', '{me}, te han llegado poco. Que no te pillen frío. ¿Cómo lo ves?'],
    mal: ['{me}, esa la paras dormido. ¿Dónde tienes la cabeza?', '{me}, el otro portero ya está calentando la voz. Dame un motivo.'],
    promise: { label: '«Hoy no entra ni una más»', sub: 'Si no os marcan, cumples', say: 'Míster, apúntelo: por ahí no pasa ni una más.' },
    kept: 'Dijiste en el descanso que no entraba ni una más… y no entró.', broken: 'En el descanso prometiste cerrar la portería y no pudo ser.',
  },
  DEF: {
    gol: ['{me}, ¡menudo susto les diste arriba! Ahora vuelve a tu sitio: van a buscar tu espalda.'],
    bien: ['{me}, por tu lado no pasa ni el aire. ¿Qué necesitas de los de delante?', '{me}, estás leyendo todo antes que ellos. Cuéntales lo que ves.'],
    normal: ['{me}, correcto. Pero les dejas girarse, y uno de esos te la va a liar. ¿Cómo lo cerramos?', '{me}, un paso más cerca. Que te sientan. ¿Puedes?'],
    mal: ['{me}, te están ganando la espalda una y otra vez. Mírame. ¿Qué pasa?', '{me}, cada ataque suyo empieza en tu zona. Convénceme de que te deje ahí.'],
    promise: { label: '«Por mi lado no pasan más»', sub: 'Si no os marcan, cumples', say: 'Míster, apúntelo: no nos vuelven a marcar.' },
    kept: 'Dijiste en el descanso que no os marcaban más… y no os marcaron.', broken: 'En el descanso prometiste cerrar atrás y no pudo ser.',
  },
};
/** Lo que dice la bienvenida cuando faltaba justo el portero. */
export const KEEPER_WELCOME = 'Quince años, unos guantes prestados y una cancha de cemento. {club} juega contra el barrio de al lado y nadie quiere ponerse de portero. ¿Sabes parar?';
