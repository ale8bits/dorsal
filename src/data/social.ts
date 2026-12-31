import type { PostKind, ReplyId } from '../types/index.ts';
export const FANS = ['@fondosur_', '@la10delbarrio', '@tribunalateral', '@pepe_gol', '@martafutbol', '@bufandaalviento', '@elultimohincha', '@tacticaypizarra', '@sofi.arquera', '@golyfiesta', '@abonado1987', '@nachoenlagrada', '@laviejaescuela', '@rabona_diaria', '@soloporhoy'] as const;
/** {n} es tu apellido. */
export const REPLIES: Record<ReplyId, readonly string[]> = {
  gol: ['Lo de {n} hoy, para enmarcar', 'GOOOL y yo en el baño', 'Me he quedado sin voz por culpa de {n}', 'Pónganle el gol en bucle'],
  crack: ['El mejor del campo y no hay debate', '{n} juega con zapatillas de andar por casa', '¿Le hacemos ya la estatua a {n}?', 'Qué manera de jugar, madre mía'],
  mal: ['Hoy {n} no ha venido', 'Banquillo y a pensar', 'Yo a {n} lo quiero, pero hoy no', 'Partido para olvidar'],
  normal: ['Cumplidor. Sin más', 'Ni frío ni calor', 'Correcto {n}, esperaba algo más', 'Hoy tocaba trabajar'],
  victoria: ['TRES PUNTOS Y A CASA', 'Hoy se cena contento', 'Este equipo me va a matar, pero de felicidad'],
  derrota: ['Apago el móvil hasta el lunes', 'Así no vamos a ningún lado', 'Otra tarde tirada'],
  asistencia: ['Ese pase vale medio gol', '{n} ve cosas que nadie ve', 'Qué asistencia, por favor'],
  roja: ['¿Pero qué haces, {n}?', 'Nos deja con uno menos. Gracias, eh', 'Roja infantil'],
  banquillo: ['¿Dónde está {n}?', 'Que juegue {n}, DT', 'Echamos de menos a {n}'],
  'pique-bien': ['JAJAJA lo ha matado', 'Capturado y a la pared', 'Qué grande eres, {n}'],
  'pique-mal': ['Más jugar y menos escribir', 'Esto lo van a colgar en su vestuario', 'Borra eso, {n}'],
  grada: ['Nos cuida como nadie', 'Uno de los nuestros', 'Gracias a ti, {n}'],
  humilde: ['Cabeza baja y a trabajar. Así sí', 'Ejemplo para los chavales', 'Humildad y fútbol'],
  anuncio: ['Vale, lo compro', 'Al menos es gracioso', 'Otro anuncio, pero te lo perdono'],
  'anuncio-mal': ['¿Futbolista o teletienda?', 'Dejo de seguir', 'Menos champú y más goles'],
};
export const POSTS: Record<PostKind, { name: string; text: string }> = {
  humilde: { name: '«A seguir trabajando»', text: 'Gusta al DT y al vestuario. Baja la polémica' },
  grada: { name: '«Gracias por el aliento»', text: 'La afición te quiere más' },
  pique: { name: 'Picar al rival', text: 'Muchos seguidores. Puede salir mal y enfadar a todos' },
  anuncio: { name: 'Publicar un anuncio', text: 'Dinero ahora. Cansa a tus seguidores' },
};
