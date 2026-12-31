/**
 * Lo que dice quien narra. Frases enteras y cortas, escritas para una voz: comas donde se respira.
 * Huecos: {who} quien la hace, {team} su equipo, {other} el contrario, {help} quien asiste, {score} el marcador hablado, {n} un número.
 */
export type CallId = 'inicio' | 'segunda' | 'descanso' | 'final' | 'final-empate' | 'gol' | 'gol-chilena' | 'gol-volea' | 'gol-cabeza' | 'gol-penalti' | 'gol-empata' | 'gol-remonta' | 'gol-tarde' | 'asiste' | 'doblete' | 'hat-trick'
  | 'parada' | 'parada-penalti' | 'parada-racha' | 'poste' | 'fuera' | 'clara-fallada' | 'falta-peligro' | 'falta-lejos' | 'penalti' | 'corner' | 'amarilla' | 'segunda-amarilla' | 'roja' | 'fuera-de-juego' | 'rina' | 'lesion' | 'cambio' | 'anadido'
  | 'toca' | 'toca-area' | 'regate' | 'portero-tranquilo' | 'dominio' | 'apretado' | 'goleada';

export const CALLS: Record<CallId, readonly string[]> = {
  inicio: ['Rueda el balón. {team} recibe a {other}.', 'Empieza el partido. {team}, contra {other}.', 'Ya está en marcha. {team} y {other}, noventa minutos por delante.', 'Arranca el encuentro entre {team} y {other}. Que lo disfruten.'],
  segunda: ['Comienza la segunda parte.', 'Volvemos. Cuarenta y cinco minutos para decidirlo.', 'Ya se juega la segunda mitad.'],
  descanso: ['Final de la primera parte. {score}.', 'Nos vamos al descanso. {score}.', 'Todos al vestuario. {score}.'],
  final: ['Se acabó. Gana {team}. {score}.', 'Final del partido. La victoria es para {team}. {score}.', 'No hay tiempo para más. {team} se lleva el partido. {score}.'],
  'final-empate': ['Se acabó. Empate. {score}.', 'Final del partido. Reparto de puntos. {score}.', 'Termina en tablas. {score}.'],
  gol: ['¡Gol! ¡Gol de {who}! Marca {team}.', '¡Gol de {team}! Lo hace {who}.', '¡Adentro! ¡Gol de {who}!', '¡Gol, gol de {who}! Lo celebra {team}.', '¡La red se mueve! Ha marcado {who}.'],
  'gol-chilena': ['¡De chilena! ¡Qué barbaridad ha hecho {who}!', '¡Gol de chilena de {who}! Esto se va a repetir durante años.'],
  'gol-volea': ['¡Qué volea de {who}! ¡Golazo!', '¡Golazo de {who}! La ha cazado en el aire.'],
  'gol-cabeza': ['¡Gol de cabeza! {who} se elevó sobre todos.', '¡Cabezazo de {who}, y gol!'],
  'gol-penalti': ['¡Gol! No perdona {who} desde los once metros.', '¡Gol de penalti! Lo transforma {who}.'],
  'gol-empata': ['¡Gol de {who}! ¡Empata {team}!', '¡Lo empata {who}! Volvemos a empezar.'],
  'gol-remonta': ['¡Gol de {who}! ¡{team} le da la vuelta al partido!', '¡Remontada! ¡Marca {who}, y {team} se pone por delante!'],
  'gol-tarde': ['¡Gol de {who} al final! ¡{team} acaricia la victoria!', '¡En el último suspiro! ¡Gol de {who}!'],
  asiste: ['El pase es de {help}. {score}.', 'Medio gol es de {help}. {score}.', 'Asistencia de {help}. {score}.'],
  doblete: ['Doblete de {who}. {score}.', 'Es el segundo de {who}. {score}.'],
  'hat-trick': ['¡Tres goles de {who}! El balón ya tiene dueño.', '¡Triplete de {who}! Tarde inolvidable.'],
  parada: ['¡Qué parada de {who}!', '¡Paradón de {who}! Salva a {team}.', '¡La saca {who}!', 'Responde {who}. Gran intervención.', '¡Mano salvadora de {who}!', 'Vuela {who}, y la detiene.'],
  'parada-penalti': ['¡Lo ha parado! ¡{who} detiene el penalti!', '¡{who} adivina el lado y para el penalti!'],
  'parada-racha': ['¡Otra vez {who}! Lleva {n} paradas.', '{who} se está vistiendo de héroe. Van {n} paradas.'],
  poste: ['¡Al palo! Se ha salvado {other}.', '¡La madera! Qué cerca ha estado {team}.', '¡El poste le dice que no a {who}!'],
  fuera: ['Se marcha fuera el disparo de {who}.', 'Desviado. Lo intentaba {who}.', 'Prueba {who}. Fuera.'],
  'clara-fallada': ['¡La que ha fallado {who}!', 'Era clarísima. {who} no se lo cree.'],
  'falta-peligro': ['Falta muy peligrosa para {team}. Se prepara {who}.', 'Tiro libre en la frontal. Atención a {who}.', 'Falta en zona de disparo. El balón es para {who}.'],
  'falta-lejos': ['Falta a favor de {team}.', 'Señala falta el árbitro. Saca {team}.'],
  penalti: ['¡Penalti! Penalti a favor de {team}.', '¡El árbitro señala el punto de penalti! Lo tiene {team}.'],
  corner: ['Saque de esquina para {team}.', 'Córner. Suben los centrales de {team}.', 'Balón a la esquina. Saca {team}.'],
  amarilla: ['Tarjeta amarilla para {who}.', 'Amonestado {who}.', 'Amarilla. El árbitro apunta el nombre de {who}.'],
  'segunda-amarilla': ['¡Segunda amarilla para {who}! {team} se queda con uno menos.'],
  roja: ['¡Roja! ¡Expulsado {who}!', '¡Tarjeta roja para {who}! {team} se queda con uno menos.'],
  'fuera-de-juego': ['Fuera de juego de {who}.', 'Bandera arriba. Estaba adelantado {who}.', 'No vale. Fuera de juego.'],
  rina: ['Se calientan los ánimos. Hay empujones en el campo.', 'Tangana sobre el césped. Tiene trabajo el árbitro.'],
  lesion: ['Se duele {who}. Malas noticias para {team}.', 'Está en el suelo {who}. Piden asistencia.'],
  cambio: ['Cambio en {team}. Entra {who}.', 'Mueve el banquillo {team}. Al campo, {who}.', 'Entra {who} en {team}.'],
  anadido: ['El árbitro añade {n}.', 'Habrá {n} más.'],
  toca: ['La tiene {who}.', 'Balón para {who}.', 'Aparece {who}.', 'Atención, que la lleva {who}.', '{who}, levanta la cabeza.', 'Controla {who}.', 'Encara {who}.'],
  'toca-area': ['¡Peligro! La tiene {who} en el área.', '¡{who}, dentro del área!', 'Ojo, que se mete {who}.'],
  regate: ['¡Qué bien se ha ido {who}!', 'Regate de {who}. Deja atrás a su marca.', '¡Precioso lo de {who}!'],
  'portero-tranquilo': ['Sin problemas para {who}.', 'Atento {who}.'],
  dominio: ['El balón es de {team}. {other} corre detrás.', 'Mucho dominio de {team} en estos minutos.', 'Está encerrando {team} a {other}.'],
  apretado: ['Quedan pocos minutos, y esto sigue abierto.', 'Tramo final. Un detalle lo puede decidir.', 'Se acerca el final, y nadie se guarda nada.'],
  goleada: ['Está siendo un vendaval de {team}.', 'Noche muy larga para {other}.'],
};

/** Cómo se dicen los nombres que una voz leería mal o que nadie dice enteros. */
export const SPOKEN: Record<string, string> = {
  'Vinícius Júnior': 'Vinícius', 'Lamine Yamal': 'Lamine Yamal', 'Cristiano Ronaldo': 'Cristiano', 'Ronaldo Nazário': 'Ronaldo', 'Raúl González': 'Raúl', 'Son Heung-min': 'Son', 'Julián Alvarez': 'Julián Álvarez', 'Luis Díaz': 'Lucho Díaz', 'Nico Williams': 'Nico Williams',
  'Diego Maradona': 'Maradona', 'Virgil van Dijk': 'Van Dáik', 'Kevin De Bruyne': 'De Bróine', 'Jude Bellingham': 'Bélinjam', 'Kylian Mbappé': 'Embapé', 'Erling Haaland': 'Jáland', 'Bukayo Saka': 'Saka', 'Harry Kane': 'Jarry Kein', 'Thibaut Courtois': 'Curtuá',
  'Robert Lewandowski': 'Levandovski', 'Khvicha Kvaratskhelia': 'Kvaratsjelia', 'Joshua Kimmich': 'Kímij', 'Antoine Griezmann': 'Griezman', 'Zinedine Zidane': 'Zidán', 'Thierry Henry': 'Anrí', 'Wayne Rooney': 'Runi', 'David Beckham': 'Békam', 'Johan Cruyff': 'Cróif',
  'Franz Beckenbauer': 'Békenbauer', 'Zlatan Ibrahimović': 'Ibrajímovich', 'Luka Modrić': 'Módrich', 'Manuel Neuer': 'Nóier', 'Achraf Hakimi': 'Achraf', 'Emiliano Martínez': 'el Dibu Martínez', 'Florian Wirtz': 'Virtz', 'Cole Palmer': 'Pálmer', 'Phil Foden': 'Foden',
  'Eric Cantona': 'Cantoná', 'Didier Drogba': 'Drogbá', "Samuel Eto'o": 'Etó', 'Marco van Basten': 'Van Básten', 'Dennis Bergkamp': 'Bérjkamp', 'Steven Gerrard': 'Yérrard', 'Alan Shearer': 'Shírer', 'George Best': 'Yorch Best', 'Duke Verduin': 'Duke Verdáin',
};
