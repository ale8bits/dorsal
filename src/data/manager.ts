import type { DtGoalId, DtStyle, FameId, FlowId, GoalKind, GoalPriority, NoteId } from '../types/index.ts';

/** Textos del Modo Mánager. Los huecos van entre llaves. */
export const DT_STYLES: Record<DtStyle, { name: string; text: string }> = {
  gegen: { name: 'Gegenpressing', text: 'Morder arriba y robar al instante. 4-3-3, línea alta.' },
  tiki: { name: 'Tiki-Taka', text: 'Balón propio y pase corto. 4-3-3, mucha paciencia.' },
  contra: { name: 'Contraataque', text: 'Esperar juntos y salir volando. 4-4-2.' },
  autobus: { name: 'Autobús', text: 'Cinco atrás y la portería a cero. 5-3-2.' },
  bandas: { name: 'Juego por bandas', text: 'Campo ancho, extremos abiertos y centros. 4-4-2.' },
};
export const FAMES: Record<FameId, { name: string; text: string }> = {
  novato: { name: 'Desconocido', text: 'Nadie te conoce. Los grandes te mirarán con lupa.' },
  exjugador: { name: 'Exfutbolista', text: 'Tu nombre abre alguna puerta.' },
  reconocido: { name: 'Reconocido', text: 'Con experiencia y buena prensa.' },
  elite: { name: 'De élite', text: 'Cualquier club del mundo te escucharía.' },
};
export const GOAL_KINDS: Record<GoalKind, string> = { deportivo: 'Deportivo', financiero: 'Finanzas', cantera: 'Cantera', aficion: 'Afición' };
export const PRIORITIES: Record<GoalPriority, string> = { critica: 'Crítica', alta: 'Alta', media: 'Media', baja: 'Baja' };
export const GOALS: Record<DtGoalId, string> = {
  liga: 'Acabar la liga entre los {n} primeros', copa: 'Pasar {n} ronda(s) de copa', europa: 'Pasar {n} ronda(s) en el torneo continental',
  saldo: 'Cerrar el curso con {n} en caja', masa: 'Bajar la masa salarial a {n} por semana', jovenes: 'Dar {n} titularidades a menores de 21',
  ventas: 'Ingresar {n} en ventas de jugadores', estrella: 'Fichar a un jugador de nivel {n} o más', subir: 'Subir {n} chico(s) de la cantera',
  clasificar: 'Clasificarse para el torneo de verano', torneo: 'Pasar {n} ronda(s) en el torneo de verano', grupo: 'Acabar el grupo entre los {n} primeros',
  'racha-casa': 'Ganar {n} partidos seguidos en casa', grada: 'Terminar con la afición por encima del {n} %',
};
export const FLOWS: Record<FlowId, string> = {
  fichajes: 'Fichajes', taquilla: 'Taquilla', patrocinio: 'Patrocinadores', television: 'Televisión', premios: 'Premios', sueldos: 'Sueldos de la plantilla', 'cuerpo-tecnico': 'Cuerpo técnico', instalaciones: 'Instalaciones', ventas: 'Venta de jugadores', cantera: 'Cantera', imprevistos: 'Imprevistos',
};
/** Titular y tono de cada noticia. */
export const NOTES: Record<NoteId, { icon: string; text: string; tone?: 'bien' | 'mal' }> = {
  fichado: { icon: '✍️', text: '{who} es el nuevo DT del {club}. Llega con el {style}.', tone: 'bien' },
  despedido: { icon: '🚪', text: 'El {club} te destituye. La directiva perdió la confianza.', tone: 'mal' },
  dimites: { icon: '🚪', text: 'Dejas el banquillo del {club}.' },
  ultimatum: { icon: '⚠️', text: 'Ultimátum de la directiva: {need} puntos en los próximos {left} partidos, o estás fuera.', tone: 'mal' },
  'ultimatum-ok': { icon: '💪', text: 'Superas el ultimátum. La directiva te da aire.', tone: 'bien' },
  'dt-fuera': { icon: '🔻', text: 'El {club} despide a {who}.' },
  'dt-nuevo': { icon: '📋', text: 'El {club} ficha a {who}, amante del {style}.' },
  'dt-robado': { icon: '🔁', text: 'El {club} le quita el entrenador al {from}: firma {who}.' },
  'dt-interino': { icon: '🪑', text: 'El {club} confirma en el puesto al interino, {who}.' },
  'dt-se-va': { icon: '👋', text: '{who} se despide del {club} tras muchos años.' },
  oferta: { icon: '📞', text: 'El {club} te quiere como entrenador.', tone: 'bien' },
  solicitud: { icon: '📨', text: 'Envías tu candidatura al {club}. Responderán tras la próxima fecha.' },
  'solicitud-no': { icon: '📪', text: 'El {club} agradece tu candidatura, pero busca otro perfil.', tone: 'mal' },
  'caja-roja': { icon: '🧾', text: 'El club entra en números rojos. La directiva pide explicaciones.', tone: 'mal' },
  'meta-ok': { icon: '✅', text: 'Objetivo cumplido: {goal}.', tone: 'bien' },
  baja: { icon: '📄', text: '{who} rescinde su contrato y deja el club.' },
  renovado: { icon: '🖊️', text: '{who} renueva hasta el verano de {until}.', tone: 'bien' },
  'se-van': { icon: '🧳', text: 'Dejan el club al acabar contrato o por retiro: {list}. En total, {n}.' },
  ayudante: { icon: '🤝', text: '{who} se une a tu cuerpo técnico: {role}.', tone: 'bien' },
  lesion: { icon: '🚑', text: '{who} sufre {what}. Baja para {n} fecha(s).', tone: 'mal' },
  alta: { icon: '💚', text: '{who} recibe el alta y vuelve al grupo.', tone: 'bien' },
  sancion: { icon: '🟥', text: '{who} se pierde {n} partido(s) por sanción.', tone: 'mal' },
  molesto: { icon: '😠', text: '{who} está molesto y quiere hablar contigo.', tone: 'mal' },
  'promesa-rota': { icon: '💔', text: 'Le prometiste minutos a {who} y no los tuvo. No lo olvida.', tone: 'mal' },
  charla: { icon: '💬', text: 'Buena charla con {who}: sale con otra cara.', tone: 'bien' },
  'charla-mal': { icon: '💬', text: 'La charla con {who} no era la que necesitaba.' },
  crece: { icon: '📈', text: '{who} sigue creciendo: ya es un {n}.', tone: 'bien' },
  llega: { icon: '✈️', text: 'Fichaje cerrado: {who} ({ovr}). Llega de: {from}.', tone: 'bien' },
  'llega-cedido': { icon: '✈️', text: '{who} ({ovr}) llega cedido por el {from}.', tone: 'bien' },
  'se-queda': { icon: '🖊️', text: '{who} se queda en propiedad.', tone: 'bien' },
  vendido: { icon: '💸', text: '{who} se va al {club} por {fee}.' },
  'sale-cedido': { icon: '🎒', text: '{who} se va cedido al {club} hasta el verano.' },
  interes: { icon: '👀', text: 'El {club} pregunta por {who}. Mira la oferta en Fichajes.' },
  'comprador-fuera': { icon: '🚪', text: 'El {club} no sube su oferta por {who} y se retira.', tone: 'mal' },
  'trato-roto': { icon: '⛔', text: 'El club de {who} se levanta de la mesa.', tone: 'mal' },
  'trato-no': { icon: '⛔', text: '{who} rechaza tu contrato y corta la negociación.', tone: 'mal' },
  'mercado-abre': { icon: '🛒', text: 'Se abre el mercado de fichajes.' },
  'mercado-cierra': { icon: '🔒', text: 'Se cierra el mercado de fichajes. Hasta la próxima, solo jugadores libres.' },
  hornada: { icon: '🌱', text: 'Nueva hornada en la cantera: {n} chicos.' },
  sube: { icon: '🎓', text: '{who} sube al primer equipo.', tone: 'bien' },
  obras: { icon: '🏗️', text: 'La cantera estrena instalaciones: nivel {n}.', tone: 'bien' },
  informe: { icon: '🔭', text: 'Tus ojeadores vuelven de {region} con {n} nombre(s).', tone: 'bien' },
  'informe-vacio': { icon: '🔭', text: 'Tus ojeadores vuelven de {region} sin nadie que encaje.' },
  firmado: { icon: '✍️', text: '{who} ({ovr}) firma contigo. Se incorpora al acabar el curso; hasta entonces sigue en el {from}.', tone: 'bien' },
  'firmado-luego': { icon: '✍️', text: '{who} ({ovr}) ya ha firmado contigo. Llega {when}; hasta entonces sigue en el {from}.', tone: 'bien' },
  'sale-luego': { icon: '💸', text: '{who} se va al {club} {when}. Hasta entonces sigue contigo.' },
  llegan: { icon: '✈️', text: 'Ya están aquí los que firmaron: {list}.', tone: 'bien' },
  'sale-verano': { icon: '💸', text: '{who}, vendido al {club} por {fee}. Se queda contigo hasta el final del curso.' },
  reventa: { icon: '💰', text: 'Revenden a {who} al {club} y te toca tu parte: {fee}.', tone: 'bien' },
  'opcion-si': { icon: '💸', text: 'El {club} ejecuta la opción y se queda con {who} por {fee}.' },
  europa: { icon: '🌍', text: 'Sorteo: {list}.' },
  pasa: { icon: '🌍', text: 'Pasas la fase de liga: seguís vivos en las eliminatorias.', tone: 'bien' },
  vestuario: { icon: '🚿', text: '{text}' },
  vuelven: { icon: '↩️', text: 'Acaban las cesiones. Vuelven a sus clubes: {list}.' },
  titulo: { icon: '🏆', text: '¡El {club} gana el título: {competition}!', tone: 'bien' },
};
/** Por qué le gustas (o no) a un club. */
export const FITS = {
  fama: 'Tu prestigio está a su altura', 'fama-corta': 'Te falta prestigio para un club así', estilo: 'Buscan justo tu forma de jugar', 'estilo-no': 'Su gente está acostumbrada a otro juego',
  pais: 'Eres de la casa', directiva: 'Tu directiva actual habla bien de ti', 'directiva-mal': 'En tu club no están contentos contigo', titulos: 'Has levantado títulos',
} as const;
