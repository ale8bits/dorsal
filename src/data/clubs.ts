import type { ClubIdentity, ClubSeed, LeagueSeed, NationSeed } from '../types/index.ts';

type P = ClubIdentity['pattern'];
/** id, nombre, siglas, alias ficticio, siglas del alias, color, segundo color, dibujo, OVR */
type Row = [string, string, string, string, string, string, string, P, number];

const league = (id: string, name: string, tier: LeagueSeed['tier'], country: string, rows: Row[]): LeagueSeed => ({
  id, name, tier, country,
  clubs: rows.map(([cid, real, short, alias, aliasShort, primaryColor, secondaryColor, pattern, ovr]): ClubSeed => ({
    id: cid, ovr, alias: { name: alias, shortName: aliasShort },
    real: { name: real, shortName: short, country, primaryColor, secondaryColor, pattern },
  })),
});

/** Nombres y colores; los escudos se dibujan genéricos y los jugadores son inventados. */
export const LEAGUES: LeagueSeed[] = [
  league('juvenil', 'Liga Juvenil', 5, 'ES', [
    ['barrio-norte', 'Barrio Norte', 'BNO', 'Barrio Norte', 'BNO', '#e8622c', '#1b1b2a', 'liso', 56],
    ['la-loma', 'Atlético La Loma', 'LOM', 'Atlético La Loma', 'LOM', '#2f8f4e', '#f4f1e4', 'rayas', 58],
    ['puerto', 'Puerto Viejo', 'PTO', 'Puerto Viejo', 'PTO', '#1f6fb5', '#ffd23f', 'franja', 57],
    ['san-roque', 'San Roque CF', 'SRQ', 'San Roque CF', 'SRQ', '#b3202e', '#f4f1e4', 'mitades', 55],
    ['el-faro', 'Escuela El Faro', 'FAR', 'Escuela El Faro', 'FAR', '#f2c230', '#20304f', 'liso', 60],
    ['las-canas', 'Las Cañas', 'CAÑ', 'Las Cañas', 'CAÑ', '#6b3fa0', '#f4f1e4', 'liso', 54],
    ['tranvia', 'Unión Tranvía', 'TRA', 'Unión Tranvía', 'TRA', '#20262e', '#e04f3d', 'rayas', 59],
    ['rio-seco', 'Río Seco', 'RSE', 'Río Seco', 'RSE', '#35a7a0', '#10323a', 'liso', 53],
    ['mirador', 'CD Mirador', 'MIR', 'CD Mirador', 'MIR', '#f4f1e4', '#c3332f', 'franja', 57],
    ['estacion', 'La Estación', 'EST', 'La Estación', 'EST', '#7a2032', '#8ec5e8', 'mitades', 55],
  ]),
  league('segunda', 'LaLiga Hypermotion', 4, 'ES', [
    ['zaragoza', 'Real Zaragoza', 'ZAR', 'Zaragoza Blanco', 'ZGZ', '#f4f6fb', '#1c4fa1', 'liso', 71],
    ['sporting', 'Sporting de Gijón', 'SPG', 'Gijón Rojiblanco', 'GIJ', '#d5202b', '#ffffff', 'rayas', 70],
    ['racing', 'Racing de Santander', 'RAC', 'Santander Verde', 'SAN', '#f4f6fb', '#15804a', 'liso', 71],
    ['deportivo', 'Deportivo de La Coruña', 'DEP', 'Coruña Azul', 'COR', '#2f6fd0', '#ffffff', 'rayas', 71],
    ['malaga', 'Málaga CF', 'MLG', 'Málaga Costa', 'MAL', '#59a7e0', '#ffffff', 'rayas', 69],
    ['cadiz', 'Cádiz CF', 'CAD', 'Cádiz Bahía', 'CDZ', '#f7d331', '#1c4fa1', 'liso', 70],
    ['almeria', 'UD Almería', 'ALM', 'Almería Sur', 'ALS', '#d5202b', '#ffffff', 'rayas', 72],
    ['laspalmas', 'UD Las Palmas', 'LPA', 'Palmas Isla', 'PAL', '#f7d331', '#1f5fb8', 'liso', 72],
    ['eibar', 'SD Eibar', 'EIB', 'Eibar Armero', 'EBR', '#a3203e', '#24489c', 'rayas', 69],
    ['huesca', 'SD Huesca', 'HUE', 'Huesca Alto', 'HSC', '#24489c', '#b3202e', 'rayas', 67],
  ]),
  league('eredivisie', 'VriendenLoterij Eredivisie', 3, 'NL', [
    ['pec', 'PEC Zwolle', 'PEC', 'Zwolle Azul', 'ZWO', '#1d4ed8', '#ffffff', 'liso', 71],
    ['ajax', 'Ajax', 'AJA', 'Ámsterdam Rojo', 'AMS', '#f7f7f7', '#d2122e', 'franja', 80],
    ['psv', 'PSV Eindhoven', 'PSV', 'Eindhoven Luz', 'EIN', '#e01f2d', '#ffffff', 'rayas', 81],
    ['feyenoord', 'Feyenoord', 'FEY', 'Róterdam Puerto', 'ROT', '#d8232a', '#f7f7f7', 'mitades', 80],
    ['az', 'AZ Alkmaar', 'AZ', 'Alkmaar Queso', 'ALK', '#d61a2b', '#ffffff', 'liso', 77],
    ['twente', 'FC Twente', 'TWE', 'Enschede Rojo', 'ENS', '#c8102e', '#ffffff', 'liso', 76],
    ['utrecht', 'FC Utrecht', 'UTR', 'Utrecht Canal', 'UTC', '#e4252b', '#f7f7f7', 'mitades', 75],
    ['heerenveen', 'SC Heerenveen', 'HEE', 'Frisia Norte', 'FRI', '#1f55b5', '#ffffff', 'rayas', 72],
    ['groningen', 'FC Groningen', 'GRO', 'Groninga Verde', 'GRV', '#1c9a4b', '#ffffff', 'mitades', 72],
    ['sparta', 'Sparta Rotterdam', 'SPA', 'Róterdam Oeste', 'ROE', '#cc1f2f', '#ffffff', 'rayas', 71],
  ]),
  league('bundesliga', 'Bundesliga', 2, 'DE', [
    ['bvb', 'Borussia Dortmund', 'BVB', 'Dortmund Amarillo', 'DOR', '#fde100', '#161616', 'liso', 85],
    ['bayern', 'Bayern München', 'FCB', 'Múnich Rojo', 'MUN', '#dc052d', '#ffffff', 'liso', 89],
    ['leverkusen', 'Bayer Leverkusen', 'B04', 'Leverkusen León', 'LEV', '#1b1b1b', '#e32221', 'rayas', 85],
    ['leipzig', 'RB Leipzig', 'RBL', 'Leipzig Este', 'LEI', '#f7f7f7', '#dd0741', 'liso', 83],
    ['frankfurt', 'Eintracht Frankfurt', 'SGE', 'Fráncfort Águila', 'FRA', '#1b1b1b', '#e1000f', 'rayas', 81],
    ['stuttgart', 'VfB Stuttgart', 'VFB', 'Stuttgart Suabo', 'STU', '#f7f7f7', '#e32219', 'franja', 81],
    ['freiburg', 'SC Freiburg', 'SCF', 'Friburgo Bosque', 'FRB', '#c8102e', '#1b1b1b', 'liso', 79],
    ['gladbach', 'Mönchengladbach', 'BMG', 'Gladbach Potro', 'GLA', '#f7f7f7', '#1d8f4a', 'liso', 78],
    ['bremen', 'Werder Bremen', 'SVW', 'Bremen Verde', 'BRE', '#1d9053', '#ffffff', 'liso', 78],
    ['wolfsburg', 'VfL Wolfsburg', 'WOB', 'Wolfsburgo Lobo', 'WOL', '#65b32e', '#ffffff', 'liso', 78],
  ]),
  league('seriea', 'Serie A Enilive', 2, 'IT', [
    ['inter', 'Inter', 'INT', 'Milán Azul', 'MIA', '#1257b0', '#151515', 'rayas', 88],
    ['milan', 'AC Milan', 'MIL', 'Milán Rojo', 'MIR', '#c8142b', '#151515', 'rayas', 85],
    ['juventus', 'Juventus', 'JUV', 'Turín Cebra', 'TUR', '#f7f7f7', '#151515', 'rayas', 85],
    ['napoli', 'Napoli', 'NAP', 'Nápoles Volcán', 'NPL', '#1f9ad6', '#ffffff', 'liso', 86],
    ['roma', 'AS Roma', 'ROM', 'Roma Loba', 'RLO', '#8e1f2f', '#f0b323', 'liso', 83],
    ['lazio', 'Lazio', 'LAZ', 'Roma Celeste', 'RCE', '#8fd0f2', '#ffffff', 'liso', 82],
    ['atalanta', 'Atalanta', 'ATA', 'Bérgamo Diosa', 'BER', '#1e5fae', '#151515', 'rayas', 84],
    ['fiorentina', 'Fiorentina', 'FIO', 'Florencia Lila', 'FLO', '#5b2c8c', '#ffffff', 'liso', 81],
    ['bologna', 'Bologna', 'BOL', 'Bolonia Torre', 'BLN', '#a31d2e', '#1b3a73', 'rayas', 81],
    ['torino', 'Torino', 'TOR', 'Turín Toro', 'TRT', '#8a1e1e', '#ffffff', 'liso', 78],
  ]),
  league('premier', 'Premier League', 1, 'EN', [
    ['mancity', 'Manchester City', 'MCI', 'Mánchester Cielo', 'MCC', '#6caddf', '#ffffff', 'liso', 90],
    ['liverpool', 'Liverpool', 'LIV', 'Mersey Rojo', 'MER', '#c8102e', '#f6eb61', 'liso', 90],
    ['arsenal', 'Arsenal', 'ARS', 'Londres Cañón', 'LCA', '#e2231a', '#ffffff', 'mitades', 90],
    ['chelsea', 'Chelsea', 'CHE', 'Londres Azul', 'LAZU', '#1a4fb0', '#ffffff', 'liso', 87],
    ['manutd', 'Manchester United', 'MUN', 'Mánchester Diablo', 'MDI', '#da291c', '#1b1b1b', 'liso', 84],
    ['tottenham', 'Tottenham', 'TOT', 'Londres Gallo', 'LGA', '#f7f7f7', '#1b2754', 'liso', 84],
    ['newcastle', 'Newcastle United', 'NEW', 'Tyne Urraca', 'TYN', '#1b1b1b', '#ffffff', 'rayas', 85],
    ['astonvilla', 'Aston Villa', 'AVL', 'Birmingham Vino', 'BIR', '#7a1b3d', '#95bfe5', 'mitades', 84],
    ['brighton', 'Brighton', 'BHA', 'Brighton Gaviota', 'BRG', '#1459b3', '#ffffff', 'rayas', 82],
    ['westham', 'West Ham', 'WHU', 'Londres Martillo', 'LMA', '#7c2c3b', '#8fc8ec', 'mitades', 80],
  ]),
  league('laliga', 'LaLiga EA Sports', 1, 'ES', [
    ['rmadrid', 'Real Madrid', 'RMA', 'Madrid Corona', 'MCO', '#f8fafc', '#caa53d', 'liso', 91],
    ['barca', 'FC Barcelona', 'BAR', 'Barcelona Azulgrana', 'BCN', '#a50044', '#1d3f8f', 'rayas', 91],
    ['atletico', 'Atlético de Madrid', 'ATM', 'Madrid Oso', 'MOS', '#d02737', '#ffffff', 'rayas', 87],
    ['athletic', 'Athletic Club', 'ATH', 'Bilbao León', 'BIL', '#e2211c', '#ffffff', 'rayas', 84],
    ['betis', 'Real Betis', 'BET', 'Sevilla Verde', 'SVE', '#0f9a4e', '#ffffff', 'rayas', 82],
    ['sociedad', 'Real Sociedad', 'RSO', 'San Sebastián Mar', 'SSM', '#1f5fb8', '#ffffff', 'rayas', 82],
    ['villarreal', 'Villarreal', 'VIL', 'Villa Submarino', 'VSU', '#f8e34a', '#1b4f9c', 'liso', 83],
    ['sevilla', 'Sevilla FC', 'SEV', 'Sevilla Roja', 'SRO', '#f7f7f7', '#d4122a', 'liso', 80],
    ['valencia', 'Valencia CF', 'VAL', 'Valencia Murciélago', 'VLM', '#f7f7f7', '#1b1b1b', 'liso', 79],
    ['celta', 'Celta de Vigo', 'CEL', 'Vigo Celeste', 'VIG', '#8ac3ee', '#ffffff', 'liso', 79],
  ]),
];

/** Fuera de Europa: solo aparecen en el Mundial de Clubes y en el partido rápido. */
export const WORLD_CLUBS = league('mundo', 'Clubes del mundo', 2, 'BR', [
  ['flamengo', 'Flamengo', 'FLA', 'Río Rubronegro', 'RIO', '#c4161c', '#15181c', 'rayas', 82],
  ['palmeiras', 'Palmeiras', 'PAL', 'São Paulo Verde', 'SPV', '#006437', '#ffffff', 'liso', 82],
  ['river', 'River Plate', 'RIV', 'Buenos Aires Banda', 'BAB', '#f7f7f7', '#d5202b', 'franja', 80],
  ['boca', 'Boca Juniors', 'BOC', 'Buenos Aires Ribera', 'BAR', '#103f79', '#f3b229', 'franja', 79],
  ['alhilal', 'Al-Hilal', 'HIL', 'Riad Azul', 'RIA', '#0a4ea2', '#ffffff', 'liso', 84],
  ['alahly', 'Al-Ahly', 'AHL', 'El Cairo Rojo', 'CAI', '#c8102e', '#ffffff', 'liso', 77],
  ['miami', 'Inter Miami', 'MIA', 'Miami Rosa', 'MRO', '#f5b5c8', '#15181c', 'liso', 80],
  ['america', 'Club América', 'AME', 'Ciudad Águila', 'AGU', '#ffe11a', '#0a2a66', 'liso', 78],
]);
const LANDS: Record<string, string> = { river: 'AR', boca: 'AR', alhilal: 'SA', alahly: 'EG', miami: 'US', america: 'MX' };
for (const c of WORLD_CLUBS.clubs) c.real.country = LANDS[c.id] ?? c.real.country;

const n = (id: string, name: string, ovr: number, primaryColor: string, secondaryColor: string): NationSeed => ({ id, name, ovr, primaryColor, secondaryColor });
export const NATIONS: NationSeed[] = [
  n('es', 'España', 89, '#c60b1e', '#ffc400'), n('ar', 'Argentina', 89, '#75aadb', '#ffffff'), n('br', 'Brasil', 88, '#ffdf00', '#009c3b'),
  n('fr', 'Francia', 90, '#1f3f94', '#ffffff'), n('en', 'Inglaterra', 88, '#ffffff', '#cf142b'), n('pt', 'Portugal', 87, '#b3122a', '#0b6b3a'),
  n('de', 'Alemania', 87, '#ffffff', '#1b1b1b'), n('nl', 'Países Bajos', 86, '#f36c21', '#ffffff'), n('it', 'Italia', 85, '#1f5fb8', '#ffffff'),
  n('co', 'Colombia', 83, '#fcd116', '#003893'), n('uy', 'Uruguay', 84, '#7ab8e6', '#1b1b1b'), n('mx', 'México', 81, '#0b6b4a', '#ffffff'),
  n('do', 'República Dominicana', 76, '#1f3f94', '#ce1126'), n('ec', 'Ecuador', 81, '#ffd100', '#0b4ea2'), n('ve', 'Venezuela', 79, '#7a1733', '#ffffff'),
  n('cl', 'Chile', 79, '#d52b1e', '#0039a6'), n('pe', 'Perú', 78, '#ffffff', '#d91023'), n('us', 'Estados Unidos', 80, '#ffffff', '#1f2f6b'),
  n('hr', 'Croacia', 86, '#d8202c', '#ffffff'), n('be', 'Bélgica', 86, '#c8102e', '#1b1b1b'), n('ch', 'Suiza', 84, '#d52b1e', '#ffffff'),
  n('dk', 'Dinamarca', 84, '#c60c30', '#ffffff'), n('tr', 'Turquía', 84, '#e30a17', '#ffffff'), n('py', 'Paraguay', 81, '#d52b1e', '#0038a8'),
  n('no', 'Noruega', 85, '#ba0c2f', '#00205b'), n('se', 'Suecia', 83, '#fecc02', '#006aa7'), n('at', 'Austria', 83, '#d8202c', '#ffffff'),
  n('pl', 'Polonia', 81, '#ffffff', '#dc143c'), n('rs', 'Serbia', 82, '#c6363c', '#0c4076'), n('ua', 'Ucrania', 82, '#ffd500', '#005bbb'),
  n('sc', 'Escocia', 81, '#0b2a5b', '#ffffff'), n('gr', 'Grecia', 82, '#ffffff', '#0d5eaf'), n('hu', 'Hungría', 80, '#c8102e', '#477050'),
  n('cz', 'Chequia', 80, '#d7141a', '#11457e'), n('ro', 'Rumanía', 79, '#fcd116', '#002b7f'), n('wl', 'Gales', 79, '#c8102e', '#00ab39'),
  n('ma', 'Marruecos', 86, '#c1272d', '#006233'), n('sn', 'Senegal', 85, '#ffffff', '#00853f'), n('ng', 'Nigeria', 83, '#008751', '#ffffff'),
  n('ci', 'Costa de Marfil', 83, '#f77f00', '#009e60'), n('eg', 'Egipto', 82, '#ce1126', '#ffffff'), n('dz', 'Argelia', 82, '#ffffff', '#006233'),
  n('cm', 'Camerún', 81, '#007a5e', '#ce1126'), n('gh', 'Ghana', 80, '#ffffff', '#fcd116'),
  n('jp', 'Japón', 84, '#0b1f6b', '#ffffff'), n('kr', 'Corea del Sur', 82, '#cd2e3a', '#0f64cd'), n('ir', 'Irán', 79, '#ffffff', '#da0000'),
  n('au', 'Australia', 79, '#ffcd00', '#00843d'), n('sa', 'Arabia Saudita', 77, '#006c35', '#ffffff'),
];
