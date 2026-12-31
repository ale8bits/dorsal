/** Máximos goleadores históricos, cifras redondeadas de 2026. El juego las adapta a su calendario más corto. */
export const CLUB_RECORDS: Record<string, { name: string; goals: number }> = {
  barca: { name: 'Lionel Messi', goals: 672 }, rmadrid: { name: 'Cristiano Ronaldo', goals: 450 }, atletico: { name: 'Antoine Griezmann', goals: 200 }, athletic: { name: 'Telmo Zarra', goals: 335 },
  bayern: { name: 'Gerd Müller', goals: 566 }, bvb: { name: 'Adi Preissler', goals: 177 }, mancity: { name: 'Sergio Agüero', goals: 260 }, liverpool: { name: 'Ian Rush', goals: 346 }, arsenal: { name: 'Thierry Henry', goals: 228 },
  chelsea: { name: 'Frank Lampard', goals: 211 }, manutd: { name: 'Wayne Rooney', goals: 253 }, tottenham: { name: 'Harry Kane', goals: 280 }, juventus: { name: 'Alessandro Del Piero', goals: 290 }, inter: { name: 'Giuseppe Meazza', goals: 284 },
  milan: { name: 'Gunnar Nordahl', goals: 221 }, roma: { name: 'Francesco Totti', goals: 307 }, napoli: { name: 'Dries Mertens', goals: 148 }, ajax: { name: 'Piet van Reenen', goals: 273 }, psv: { name: 'Willy van der Kuijlen', goals: 311 },
};
export const NATION_RECORDS: Record<string, { name: string; goals: number }> = {
  es: { name: 'David Villa', goals: 59 }, ar: { name: 'Lionel Messi', goals: 115 }, pt: { name: 'Cristiano Ronaldo', goals: 143 }, br: { name: 'Neymar', goals: 79 }, fr: { name: 'Olivier Giroud', goals: 57 }, de: { name: 'Miroslav Klose', goals: 71 }, en: { name: 'Harry Kane', goals: 78 }, it: { name: 'Gigi Riva', goals: 35 }, uy: { name: 'Luis Suárez', goals: 69 }, co: { name: 'Radamel Falcao', goals: 36 }, ve: { name: 'Salomón Rondón', goals: 49 }, mx: { name: 'Javier Hernández', goals: 52 },
  hr: { name: 'Davor Šuker', goals: 45 }, be: { name: 'Romelu Lukaku', goals: 89 }, ch: { name: 'Alexander Frei', goals: 42 }, dk: { name: 'Poul Nielsen', goals: 52 }, tr: { name: 'Hakan Şükür', goals: 51 }, py: { name: 'Roque Santa Cruz', goals: 32 },
};

export const FAME = ['', 'Canción propia', 'Mural en el barrio', 'Puerta con tu nombre', 'Estatua en el estadio'] as const;

/** `key` y `need` los evalúa el motor. */
export interface Achievement { id: string; name: string; text: string; key: AchievementKey; need: number }
export type AchievementKey = 'goles' | 'asistencias' | 'partidos' | 'golesCurso' | 'triplete' | 'ligas' | 'copas' | 'europas' | 'libertadores' | 'uel' | 'uecl' | 'mundoClubes' | 'seleccion' | 'oros' | 'botas' | 'caps' | 'clubes' | 'unSoloClub' | 'fama' | 'records' | 'promesas' | 'duelos' | 'seguidores' | 'dinero' | 'jugadas' | 'porteriaCero' | 'ovr' | 'veterano' | 'curado' | 'nota' | 'superar';
const a = (id: string, name: string, text: string, key: AchievementKey, need: number): Achievement => ({ id, name, text, key, need });
export const ACHIEVEMENTS: Achievement[] = [
  a('gol-1', 'El primero', 'Marca tu primer gol', 'goles', 1), a('gol-100', 'Centenario', '100 goles en tu carrera', 'goles', 100), a('gol-300', 'Máquina', '300 goles en tu carrera', 'goles', 300),
  a('asis-100', 'Generoso', '100 asistencias', 'asistencias', 100), a('pj-300', 'De hierro', '300 partidos', 'partidos', 300), a('pj-600', 'Eterno', '600 partidos', 'partidos', 600),
  a('curso-30', 'Temporada de locos', '30 goles en un curso', 'golesCurso', 30), a('cero-50', 'Candado', '50 porterías a cero', 'porteriaCero', 50), a('nota-8', 'Sobresaliente', 'Nota media de 8 en un curso', 'nota', 8),
  a('liga', 'Campeón de liga', 'Gana una liga', 'ligas', 1), a('liga-5', 'Dinastía', 'Gana cinco ligas', 'ligas', 5), a('copa', 'Noche de copa', 'Gana una copa', 'copas', 1), a('europa', 'Rey de Europa', 'Gana la Champions League', 'europas', 1), a('libertadores', 'La gloria eterna', 'Gana la Copa Libertadores', 'libertadores', 1), a('uel', 'Noches de jueves', 'Gana la Europa League', 'uel', 1), a('uecl', 'La otra Europa', 'Gana la Conference League', 'uecl', 1), a('mundo-clubes', 'El mejor club del planeta', 'Gana el Mundial de Clubes', 'mundoClubes', 1), a('triplete', 'Triplete', 'Liga, copa y Europa el mismo año', 'triplete', 1),
  a('mundo', 'Por tu país', 'Gana un torneo con la selección', 'seleccion', 1), a('caps-50', 'Fijo en la lista', '50 partidos con la selección', 'caps', 50), a('oro', 'Balón de Oro', 'Gana la gala', 'oros', 1), a('oro-4', 'Vitrina dorada', 'Cuatro Balones de Oro', 'oros', 4), a('bota', 'Pichichi', 'Gana una Bota de Oro', 'botas', 1),
  a('record', 'Historia viva', 'Bate un récord histórico', 'records', 1), a('estatua', 'De bronce', 'Consigue una estatua', 'fama', 4), a('fiel', 'Un solo escudo', 'Diez cursos en el mismo club profesional', 'unSoloClub', 10), a('viajero', 'Trotamundos', 'Juega en seis clubes profesionales', 'clubes', 6),
  a('palabra', 'Palabra cumplida', 'Cumple cinco promesas', 'promesas', 5), a('rival', 'Tu quinta manda', 'Gana diez duelos a tu rival', 'duelos', 10), a('red', 'Fenómeno global', '100 millones de seguidores', 'seguidores', 100e6), a('rico', 'Hucha llena', 'Ten 50 millones en el banco', 'dinero', 50e6), a('magia', 'Repertorio', 'Aprende seis jugadas', 'jugadas', 6),
  a('ovr-90', 'Élite', 'Llega a 90 de nivel', 'ovr', 90), a('viejo', 'Vino añejo', 'Juega un partido con 37 años', 'veterano', 37), a('vuelta', 'Volver', 'Supera cinco lesiones', 'curado', 5), a('apellido', 'Más que un apellido', 'Marca más goles que tu antecesor', 'superar', 1),
];
