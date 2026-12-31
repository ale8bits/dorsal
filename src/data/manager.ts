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
  'racha-casa': 'Ganar {n} partidos seguidos en casa', grada: 'Terminar con la afición por encima del {n} %',
};
export const FLOWS: Record<FlowId, string> = {
  taquilla: 'Taquilla', patrocinio: 'Patrocinadores', television: 'Televisión', premios: 'Premios', sueldos: 'Sueldos de la plantilla', 'cuerpo-tecnico': 'Cuerpo técnico', instalaciones: 'Instalaciones',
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
  titulo: { icon: '🏆', text: '¡El {club} gana el título: {competition}!', tone: 'bien' },
};
/** Por qué le gustas (o no) a un club. */
export const FITS = {
  fama: 'Tu prestigio está a su altura', 'fama-corta': 'Te falta prestigio para un club así', estilo: 'Buscan justo tu forma de jugar', 'estilo-no': 'Su gente está acostumbrada a otro juego',
  pais: 'Eres de la casa', directiva: 'Tu directiva actual habla bien de ti', 'directiva-mal': 'En tu club no están contentos contigo', titulos: 'Has levantado títulos',
} as const;
