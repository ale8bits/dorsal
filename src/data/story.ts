import type { DrillType, GoalId, MomentType, PressId, WorldId } from '../types/index.ts';

export const GOAL_TEXT: Record<GoalId, string> = {
  gol: 'Marca un gol', asistencia: 'Da una asistencia', participar: 'Marca o asiste', doblete: 'Marca dos goles', victoria: 'Gana el partido', nota: 'Acaba con 7,2 o más de nota', cero: 'No encajéis ningún gol',
  derbi: 'Gana el derbi', duelo: 'Gana a {nemesis}',
};

/** Titular y entradilla. Huecos: {me} {club} {rival} {score} {n} {a} {nemesis} {dt} */
export const PRESS: Record<PressId, [string, string][]> = {
  exhibicion: [['{me} jugó a otra cosa', 'Recital en el {score} ante {rival}. No hubo manera de pararlo.'], ['Una noche para enmarcar', '{me} firmó su mejor versión con {club}.']],
  'hat-trick': [['¡{n} goles de {me}!', '{rival} seguirá viendo ese dorsal en sueños. {score}.'], ['El balón se lo lleva {me}', 'Tarde redonda: {n} tantos y balón firmado bajo el brazo.']],
  doblete: [['Doblete con firma: {me}', 'Dos goles contra {rival} y marcador de {score}.'], ['{me} ve doble', 'Dos llegadas, dos goles. {club} encuentra a su referencia.']],
  decisivo: [['{me} decide', 'Un gol suyo inclina el {score} ante {rival}.'], ['Vale tres puntos', 'El tanto de {me} deja a {rival} sin premio.']],
  gol: [['{me} sigue viendo puerta', 'Gol en el {score} contra {rival}.'], ['Otro más para {me}', 'Marcó, aunque el {score} se comentará por más cosas.']],
  asistente: [['{me} pone el pase', 'Asistencia y buena lectura en el {score} ante {rival}.'], ['El gol empieza en {me}', 'Vio lo que nadie veía. {club} lo agradece.']],
  muro: [['Portería a cero, con {me} al mando', '{rival} no encontró la rendija.'], ['Por aquí no se pasa', '{club} cerró la puerta y {me} guardó la llave.']],
  'derbi-ganado': [['El derbi es de {club}', '{score} a {rival}. Esta noche no duerme nadie en la ciudad.'], ['{club} presume de vecindario', '{me} y los suyos se llevan el partido que nadie quiere perder.']],
  'derbi-perdido': [['Derbi para olvidar', '{rival} se lleva el honor. La grada de {club} pide respuestas.'], ['Toca aguantar las bromas', '{score}. {me} se marchó sin hablar.']],
  'duelo-ganado': [['{me} gana el duelo a {nemesis}', 'Se conocen desde críos. Esta vez, {score}.'], ['Primer asalto… y los que hagan falta', '{me} salió sonriendo; {nemesis}, no tanto.']],
  'duelo-perdido': [['{nemesis} ríe el último', '{rival} se impuso y su estrella saludó a {me} al acabar.'], ['Punto para {nemesis}', 'La eterna comparación tiene hoy un ganador claro.']],
  expulsion: [['Roja a {me}', 'Dejó a {club} con uno menos ante {rival}.'], ['{me} pierde la cabeza', 'Expulsión y sanción. {dt} torció el gesto.']],
  goleada: [['{club} arrolla', '{score} a {rival}, con {me} en la foto.'], ['Festival en la grada', 'Goleada y olas en el fondo. {rival} pidió la hora.']],
  paliza: [['{club} se hunde', '{score}. Nadie se salvó, tampoco {me}.'], ['Tarde negra', '{rival} pasó por encima. {dt} compareció cuatro minutos.']],
  gris: [['¿Dónde estuvo {me}?', 'Partido para olvidar ante {rival}.'], ['{me}, desconectado', 'Apenas apareció en el {score}. La afición lo notó.']],
  solido: [['{me} cumple', 'Sin ruido en el {score} ante {rival}.'], ['Trabajo callado', '{me} hizo lo que pedía {dt}. Ni más ni menos.'], ['{club}: {score}', 'Partido serio de {me} contra {rival}.']],
  'rival-ficha': [['{nemesis} cambia de aires: {club}', 'Tu rival de siempre estrena camiseta.']],
  'rival-titulo': [['{nemesis} levanta la liga con {club}', 'Mientras tanto, en tu casa, se apaga la tele.']],
  'rival-oro': [['Balón de Oro para {nemesis}', 'La comparación con {me} vuelve a todas las portadas.']],
  'rival-retiro': [['{nemesis} se retira', '«Sin {me} no habría llegado tan lejos», dijo entre lágrimas.']],
};

/** Noticias de otros. Huecos: {club} {rival} {score} {who} {n} {competition} */
export const WORLD: Record<WorldId, [string, string][]> = {
  'goleada-ajena': [['{club} se da un festín', '{score} a {rival}, que pidió la hora desde el descanso.'], ['{rival} no salió del vestuario', '{club} ganó {score} y pudo hacer más.'], ['{score}: noche histórica de {club}', 'La grada de {rival} se vació antes del final.']],
  sorpresa: [['Campanada de {club}', 'Tumba a {rival} por {score} contra todo pronóstico.'], ['Nadie apostaba por {club}', 'Y ganó {score} a {rival}. A veces el fútbol es eso.']],
  'hat-trick-ajeno': [['{who} se lleva el balón', 'Tres goles suyos en el {score} de {club} a {rival}.'], ['Tarde de {who}', 'Triplete para hundir a {rival}. {club} se frota las manos.']],
  lider: [['{club} manda en {competition}', 'Saca {n} puntos a {rival}. {who} prefiere no hablar del título.'], ['{club}, líder', '{rival} aprieta desde atrás. La diferencia: {n} puntos.']],
  racha: [['{club} no se cansa de ganar', 'Van {n} seguidas. {who} dice que lo importante es el entrenamiento del martes.'], ['{n} victorias seguidas de {club}', 'Nadie encuentra la manera de frenarlos.']],
  apuros: [['{who}, en la cuerda floja', '{club} lleva {n} jornadas sin ganar. La directiva «confía plenamente».'], ['Pañuelos en {club}', '{n} jornadas sin ganar. {who} se fue sin comparecer.']],
  destituido: [['{club} despide a {who}', '{n} jornadas sin ganar acabaron con la paciencia del palco.'], ['{who} ya no es técnico de {club}', 'Se despidió uno a uno de la plantilla. Llevaban {n} sin ganar.']],
  'cae-grande': [['{club}, eliminado', '{rival} lo deja fuera de {competition}. Nadie lo vio venir.'], ['Adiós de {club}', '{competition} se queda sin un favorito. {rival} sigue soñando.']],
  fichaje: [['{who} ficha por {club}', 'Deja {rival} tras un verano de llamadas.'], ['Oficial: {who}, a {club}', 'En {rival} ya buscan recambio.']],
  'empate-loco': [['Locura en {club}: {score}', '{rival} y {club} jugaron sin porteros, o eso pareció.'], ['{score} y nadie se fue contento', 'Partido para el recuerdo entre {club} y {rival}.']],
};

export const MOMENTS: Record<MomentType, { kicker: string; title: string; text: string; button: string }> = {
  bienvenida: { kicker: '{city}', title: 'Aquí empieza todo', text: 'Quince años, unas botas prestadas y una cancha de cemento. {club} juega contra el barrio de al lado y falta uno. ¿Sabes jugar?', button: 'Ya sé jugar' },
  nemesis: { kicker: 'Alguien de tu quinta', title: '{nemesis}', text: 'Misma edad, mismo sueño, otra camiseta: {rival}. Los ojeadores apuntan dos nombres en la libreta, el suyo y el tuyo.', button: 'Que tome nota' },
  presentacion: { kicker: 'Nuevo fichaje', title: 'Bienvenido a {club}', text: 'Flashes, unos toques en el césped y la camiseta con tu dorsal. La grada ya corea tu nombre.', button: 'Al vestuario' },
  debut: { kicker: 'Tu debut', title: 'Ya eres profesional', text: 'Tu primer partido con {club}, contra {rival}. Alguien de tu casa ha guardado la entrada.', button: 'Seguir' },
  'primer-gol': { kicker: 'Primer gol como profesional', title: 'Ese no se olvida', text: 'Contra {rival}. El balón ya está en la estantería de tu madre.', button: 'Seguir' },
  convocatoria: { kicker: '{competition} {year}', title: 'Convocado', text: 'Suena el teléfono: vas con {club}. En el barrio han colgado una bandera en cada ventana.', button: 'A por ello' },
  final: { kicker: 'La final · {competition}', title: '{club} – {rival}', text: 'Noventa minutos. El trofeo espera al lado del túnel. Dicen que da mala suerte mirarlo.', button: 'Prepararse' },
  capitulo: { kicker: 'Tu carrera', title: '', text: '', button: 'Pasar página' },
  campeon: { kicker: '{competition} {year}', title: '¡Campeones!', text: '{club} levanta el título. Confeti, abrazos y una vuelta de honor que nadie quiere terminar.', button: 'Celebrarlo' },
  record: { kicker: 'Récord histórico · {year}', title: 'Nadie marcó más', text: 'Ya eres el máximo goleador de la historia de {club}. Paran el partido, te dan el balón y la grada tarda diez minutos en callarse.', button: 'Seguir haciendo historia' },
  estatua: { kicker: '{club} · {year}', title: 'De bronce', text: 'Quitan la sábana delante del estadio y ahí estás, con el brazo en alto. Tu familia dice que la nariz no se parece.', button: 'Una foto y a entrenar' },
  gala: { kicker: 'Gala del Balón de Oro {year}', title: '{winner}', text: '', button: 'Salir de la gala' },
};

export const DRILL_TEXT: Record<DrillType, { title: string; goal: string; keys: string; steps?: string[] }> = {
  circuito: { title: 'Circuito físico', goal: 'Llega a cada círculo antes de que se acabe el tiempo.', keys: 'WASD para moverte · Mayús para correr' },
  regates: { title: 'Uno contra uno', goal: 'Lleva el balón hasta el círculo sin que te lo quiten.', keys: 'WASD conducir · Mayús correr · J regate · Mayús+J autopase' },
  pases: { title: 'Rondo de pases', goal: 'Dásela al compañero marcado antes de que lleguen a robar.', keys: 'Apunta con WASD · Espacio para pasar' },
  faltas: { title: 'Faltas', goal: 'Supera la barrera y ponla entre los tres palos: vale gol o parada.', keys: 'Mantén K para dar fuerza · W o S eligen palo · E con efecto' },
  paradas: { title: 'Paradas', goal: 'Lee el tiro y evita el gol.', keys: 'W y S para colocarte · Espacio para lanzarte' },
  tutorial: { title: 'Un minuto en la cancha', goal: '', keys: '', steps: ['Muévete con WASD hasta el círculo', 'Mantén Mayús para correr hasta el otro círculo', 'Pulsa Espacio para pedirla', 'Apunta a tu compañero y pulsa Espacio para pasársela', 'Acércate al rival y pulsa Espacio para robar', 'Ve hacia el rival y pulsa J para regatearlo', 'Mantén K, suelta… ¡y gol!'] },
};
