/**
 * Dónde juega el filial en cada país. `~` es el nombre del club.
 * Con `clubs`, juega mezclado con clubes normales de una categoría inferior, y sin copa: los filiales no pueden entrar en ella.
 * `with`: qué otros filiales hay en esa liga. Sin `clubs`, es un torneo solo de filiales, como en Inglaterra o Brasil.
 */
export interface Reserve { name: string; league: string; cup: string | null; clubs?: readonly string[]; with?: readonly string[] }
/** Cada club: nombre, siglas, colores, dibujo (l liso, r rayas, f franja, m mitades) y nivel. */
const mixed = (name: string, league: string, rows: string, ...others: string[]): Reserve => ({ name, league, cup: null, clubs: rows.split(', '), with: others });
export const RESERVES: Record<string, Reserve> = {
  ES: mixed('~ B', 'Primera Federación', 'SD Ponferradina PON 1f4fa1 ffffff r 62, Cultural Leonesa CUL ffffff 7a1f3d l 63, CD Mirandés MIR d8202c 111111 l 63, Pontevedra CF PNT 7a1f3d ffffff l 61, CD Lugo LUG d8202c ffffff r 61, Racing de Ferrol FER 007a3d ffffff l 61', 'rmadrid', 'villarreal', 'athletic', 'atletico', 'deportivo'),
  DE: mixed('~ II', '3. Liga', 'Hansa Rostock ROS 1f6fd0 ffffff l 65, MSV Duisburg DUI ffffff 1f4fa1 r 64, Rot-Weiss Essen RWE d8202c ffffff l 64, 1. FC Saarbrücken SAA 1f3f94 111111 l 64, Alemannia Aachen AAC ffd400 111111 l 63, Waldhof Mannheim WAL 1f3f94 111111 l 62', 'stuttgart', 'bvb', 'bayern', 'freiburg'),
  NL: mixed('Jong ~', 'Eerste Divisie', 'Vitesse VIT ffd400 111111 r 65, NAC Breda NAC ffd400 111111 l 66, Roda JC ROD ffd400 111111 l 64, De Graafschap GRA 1f4fa1 ffffff r 63, Heracles Almelo HER 111111 ffffff r 66, VVV-Venlo VVV ffd400 111111 l 62', 'ajax', 'psv', 'az', 'utrecht'),
  PT: mixed('~ B', 'Liga Portugal 2', 'Académica de Coimbra ACA 111111 ffffff l 63, Tondela TON ffd400 007a3d l 66, GD Chaves CHA 1f3f94 d8202c r 65, União de Leiria LEI ffffff d8202c l 64, Feirense FEI 1f4fa1 ffffff l 63, Penafiel PNF d8202c 111111 r 63', 'pt-sl-benfica', 'pt-sporting-cp', 'pt-fc-porto', 'pt-sc-braga'),
  FR: mixed('~ II', 'National 2', 'Girondins de Bordeaux BOR 1c2030 ffffff f 63, FC Chambly CHM d8202c 1f3f94 l 59, US Créteil CRE 1f4fa1 ffd400 l 60, AS Cannes CAN d8202c ffffff l 61, US Avranches AVR 1f4fa1 ffffff l 59, SC Toulon TOU ffd400 1f4fa1 l 60', 'fr-paris-saintgermain', 'fr-olympique-lyonnais', 'fr-rc-lens', 'fr-fc-nantes'),
  BE: mixed('~ U23', 'Challenger Pro League', 'Beerschot BEE 5b2c83 ffffff l 65, Lommel SK LOM 007a3d ffffff l 65, Patro Eisden PAT 5b2c83 ffffff l 64, Lierse LIE ffd400 111111 l 63, RFC Liège RFL d8202c 1f3f94 r 63, KAS Eupen EUP 111111 ffffff l 64', 'be-club-brugge', 'be-rsc-anderlecht', 'be-krc-genk', 'be-kaa-gent'),
  CH: mixed('~ II', 'Promotion League', 'SC Kriens KRI 007a3d ffffff l 60, FC Biel-Bienne BIE d8202c ffffff l 60, SC Brühl BRU 111111 ffffff l 58, SC Cham CHA d8202c ffffff l 58, FC Schaffhausen SCH ffd400 111111 l 60, FC Breitenrain BRE d8202c 111111 r 58', 'ch-fc-basel', 'ch-young-boys', 'ch-fc-zurich', 'ch-luzern'),
  PE: mixed('~ II', 'Liga 3', 'Juan Aurich AUR d8202c ffffff l 58, Unión Huaral HUA ff7a1a ffffff l 57, Carlos Stein STE 1f3f94 d8202c l 57, Ecosem Pasco ECO ffd400 111111 l 57, Nacional de Mollendo NMO d8202c ffffff r 55, Juventud Santo Domingo JSD 1f4fa1 ffffff l 55', 'pe-alianza-lima', 'pe-universitario-de-deportes', 'pe-sporting-cristal', 'pe-fbc-melgar', 'pe-cienciano', 'pe-sport-boys'),
  EN: { name: '~ Sub-21', league: 'Premier League 2', cup: 'Premier League Cup' },
  IT: { name: '~ Primavera', league: 'Campionato Primavera', cup: 'Coppa Italia Primavera' },
  BR: { name: '~ Sub-20', league: 'Brasileirão Sub-20', cup: 'Copa do Brasil Sub-20' },
  AR: { name: '~ Reserva', league: 'Torneo de Reserva', cup: 'Copa Proyección' },
  US: { name: '~ II', league: 'MLS Next Pro', cup: null }, MX: { name: '~ Sub-21', league: 'Liga MX Sub-21', cup: null },
};
export const RESERVE: Reserve = { name: '~ Reserva', league: 'Torneo de Reserva', cup: null };
/** Filiales (`filial-xx`) sin copa. */
export const hasCup = (competitionId: string): boolean => !competitionId.startsWith('filial-') || (RESERVES[competitionId.slice(7).toUpperCase()] ?? RESERVE).cup !== null;
/** Los que tienen nombre propio. */
export const RESERVE_NAMES: Record<string, string> = {
  rmadrid: 'Real Madrid Castilla', barca: 'Barça Atlètic', atletico: 'Atlético Madrileño', athletic: 'Bilbao Athletic', sevilla: 'Sevilla Atlético', betis: 'Betis Deportivo', valencia: 'Valencia Mestalla', celta: 'Celta Fortuna',
  deportivo: 'Deportivo Fabril', racing: 'Rayo Cantabria', malaga: 'Atlético Malagueño', cadiz: 'Cádiz Mirandilla', laspalmas: 'Las Palmas Atlético', zaragoza: 'Deportivo Aragón', bvb: 'Borussia Dortmund II', juventus: 'Juventus Next Gen',
  bayern: 'Bayern München II', stuttgart: 'VfB Stuttgart II', psv: 'Jong PSV', az: 'Jong AZ', 'pt-sl-benfica': 'Benfica B', 'pt-sporting-cp': 'Sporting CP B', 'pt-fc-porto': 'FC Porto B',
  'be-club-brugge': 'Club NXT', 'be-rsc-anderlecht': 'RSCA Futures', 'be-krc-genk': 'Jong Genk', 'be-kaa-gent': 'Jong KAA Gent', 'fr-paris-saintgermain': 'PSG II', 'fr-olympique-lyonnais': 'Lyon II',
  'pe-universitario-de-deportes': 'Universitario II', 'pe-fbc-melgar': 'Melgar II', 'pe-deportivo-garcilaso': 'Garcilaso II',
  'us-seattle-sounders': 'Tacoma Defiance', 'us-atlanta-united': 'Atlanta United 2', 'us-columbus-crew': 'Columbus Crew 2', 'us-portland-timbers': 'Portland Timbers 2', 'us-lafc': 'LAFC 2', 'us-new-york-city-fc': 'NYCFC II',
};

/**
 * Cantera. `ages`: a qué edad te llaman; `minOvr`: desde qué nivel; `above`: cuánto mejor que tú es el club, y `star`: techo con el que te quiere cualquiera.
 * `level`: nivel del filial según el del primer equipo. `years`: lo máximo que te tienen. `gap`: cuánto por debajo del primer equipo puedes estar para que te suban.
 * `betUntil`: hasta qué edad te guarda los minutos el club pequeño que te hace debutar ya.
 */
export const ACADEMY = { countries: ['ES', 'EN', 'DE', 'IT', 'FR', 'PT', 'NL', 'BR', 'AR'] as readonly string[], ages: [16, 17], size: 10, minOvr: 54, above: [8, 21], star: 88, second: 0.5, level: { base: 57, from: 68, per: 0.45, max: 69 }, years: 2, gap: 10, coach: 12, form: 2, wage: 120, betUntil: 19, relations: 6 } as const;
