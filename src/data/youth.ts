import type { YouthSeed } from '../types/index.ts';

/**
 * El fútbol de barrio de cada país: liga, copa, campos típicos y diez equipos inventados.
 * Los diez puestos son siempre los mismos clubes por dentro (`barrio-norte`, `la-loma`…); aquí solo cambia cómo se llaman.
 */
const y = (league: string, cup: string, grounds: string, clubs: string): YouthSeed => ({ league, cup, grounds: grounds.split(' ') as YouthSeed['grounds'], clubs: clubs.split(', ') });

export const YOUTH: Record<string, YouthSeed> = {
  ar: y('Liga de Potreros', 'Copa del Potrero', 'solar solar parque poli', 'Sportivo El Ombú, Defensores del Sur, Unión Barracas Chico, Atlético La Esquina, Juventud Los Álamos, El Triunfo FC, Sacachispas del Oeste, Villa Esperanza, Social Tres Esquinas, Estrella Federal'),
  br: y('Campeonato de Várzea', 'Taça da Quebrada', 'solar solar parque solar', 'Unidos da Vila, Estrela do Morro, Beira Rio FC, Família Jardim, Ajax da Várzea, Leões da Quebrada, Nova Aurora, Pé na Areia, Real Ladeira, Bola de Meia'),
  fr: y('Championnat des Quartiers', 'Coupe des Quartiers', 'poli colegio poli parque', 'Les Tilleuls FC, AS Belleroche, Étoile du Canal, FC Grand Ensemble, Racing des Moulins, US Beauséjour, Olympique du Marché, Cité des Fleurs, JS Vieux Port, Les Remparts'),
  en: y('Sunday League', 'Sunday Cup', 'parque parque colegio parque', 'Millbrook Rovers, Red Lion FC, Canal Street Athletic, Oakfield Town, Dockside United, Station Road FC, Hillcrest Wanderers, Old Mill Albion, Meadow Lane Juniors, Kingsway Rangers'),
  pt: y('Liga dos Bairros', 'Taça dos Bairros', 'solar poli parque colegio', 'Bairro Alto Velho, União da Ribeira, Estrela do Cais, Sporting da Colina, Os Pescadores, Atlético do Moinho, FC Azulejo, Juventude da Serra, Académico da Fonte, Ponte Nova'),
  de: y('Kreisliga Jugend', 'Kreispokal', 'parque colegio parque poli', 'SV Lindenhof, TSV Waldrand, FC Bergstadt, SpVgg Neudorf, Eintracht Mühlbach, SC Hafenviertel, Grün-Weiß Auental, TuS Steinbrück, Fortuna Altmarkt, VfL Sonnenfeld'),
  nl: y('Jeugdcompetitie', 'Jeugdbeker', 'parque colegio parque parque', 'VV De Molen, SV Oranjeplein, DVV Waterland, FC Grachtenbuurt, Sparta Polder, VV Tulpenveld, De Dijkers, SC Havenkwartier, Blauw-Wit Zuiderveld, RKSV De Brug'),
  it: y('Torneo degli Oratori', "Coppa dell'Oratorio", 'colegio solar poli colegio', 'Oratorio San Marco, Polisportiva Borgo, Virtus Collina, US Stella Azzurra, Real Piazzetta, AC Vecchio Mulino, Audace Rione, Pro Fontana, Juventus Cortile, Aurora Marina'),
  co: y('Liga de Barrios', 'Torneo del Barrio', 'poli solar poli parque', 'Deportivo La Ceiba, Atlético Buenos Vientos, Real Comuna, Estrellas del Valle, Los Cafeteros FC, Unión La Playa, El Mirador Alto, Juventud Tricolor, Independiente del Parque, San Judas FC'),
  uy: y('Liga de Baby Fútbol', 'Copa del Baby', 'solar parque solar colegio', 'La Cumparsita FC, Rambla Juniors, Defensor del Cerrito, El Tanque Viejo, Candombe FC, Huracán de la Teja, Playa Honda, Nacional del Paso, Oriental Chico, Estrella del Prado'),
  mx: y('Liga Llanera', 'Copa Llanera', 'solar solar poli parque', 'Deportivo El Llano, Atlético Nopales, Coyotes de la Colonia, Real Tepito Chico, Águilas del Cerro, Unión Mercado, Los Magueyes, San Isidro FC, Halcones del Barrio, Cantera Vieja'),
  do: y('Liga de los Barrios', 'Copa del Malecón', 'poli solar poli parque', 'Malecón FC, Los Mameyes, Atlético Villa Real, Unión del Cibao, Deportivo La Yagua, Ensanche Norte, Bravos del Play, Real Guayacán, Juventud del Este, Cayena FC'),
  ec: y('Liga Barrial', 'Copa Barrial', 'poli solar parque poli', 'Deportivo La Mitad, Liga del Volcán, Atlético Guayacanes, Sporting El Puerto, Unión Panecillo, Cóndores FC, Real Manabita, Estrella Andina, Juventud del Estero, La Floresta'),
  ve: y('Liga de Caimaneras', 'Copa de la Cuadra', 'poli solar poli colegio', 'Atlético Araguaney, Deportivo La Cuadra, Real Petare Chico, Unión Los Cerros, Llaneros del Barrio, El Ávila Juvenil, Marinos del Lago, Estudiantes de la Plaza, Turpial FC, Vinotinto del Sur'),
  cl: y('Liga de Barrio', 'Copa Pichanga', 'solar poli solar parque', 'Unión Pichanga, Deportivo Los Copihues, Atlético Cerro Alegre, Real Población, Juventud Mapocho, Cóndor de Quinta, Estrella del Puerto, El Roble FC, Defensor Lo Valle, Minas del Norte'),
  pe: y('Liga Distrital', 'Copa Pichanguita', 'poli solar poli solar', 'Sport La Quinta, Defensor Las Lomas, Juventud Rímac Chico, Atlético Totora, Unión Pescadores, Real Huaca, Cultural El Sol, Deportivo Cantuta, Estrella del Callejón, Los Ficus FC'),
  us: y('Youth Rec League', 'Rec League Cup', 'colegio parque colegio parque', 'Riverside Soccer Club, Maple Street FC, Lakeview Strikers, Eastside United, Sunset Park SC, Liberty Hill Lions, Harbor City Kicks, Cedar Grove SC, Westfield Comets, Union Yard FC'),
  hr: y('Kvartovska Liga', 'Kvartovski Kup', 'poli parque solar colegio', 'NK Stari Grad, NK Luka, Mladost Brijeg, NK Kamen, Jadran Riva, NK Topola, Sloga Kvart, NK Novo Naselje, Zvijezda Most, NK Maslina'),
  be: y('Ligue des Quartiers', 'Coupe des Quartiers', 'parque colegio poli parque', 'FC Vieux Marché, KV Molenhoek, RC des Forges, SK Kanaalzicht, US Houblon, KFC Lindeplein, Étoile du Parc, VV Steenweg, AS Beffroi, Racing Tramplein'),
  ch: y('Juniorenliga', 'Junioren Cup', 'parque colegio parque parque', 'FC Seeblick, SC Bergdorf, FC Altbrücke, US du Lac, FC Tannenwald, AC Ticinella, FC Sonnenhang, Étoile des Alpes, SV Rheinufer, FC Glockental'),
  dk: y('Ungdomsligaen', 'Ungdomspokalen', 'parque colegio parque poli', 'Havnens BK, Skovby IF, Mølle IF, BK Fyrtårn, Strandby FC, Nørrebakke BK, Egelund IF, Sydhavn Boldklub, Vestervang IF, BK Klitten'),
  tr: y('Mahalle Ligi', 'Mahalle Kupası', 'solar poli solar colegio', 'Yıldız Mahallesi, Çınar Spor, Kale Gençlik, Liman Spor, Yeşiltepe, Çarşı Gücü, Gül Sokak, Köprü Spor, Dere Gençlik, Bahçe Spor'),
  py: y('Liga Barrial', 'Copa Tereré', 'solar solar parque solar', 'Sportivo Lapacho, Tierra Roja FC, 3 de Mayo del Barrio, Atlético Ñandutí, Deportivo Tereré, Unión Ribereña, Sol del Chaco, El Mangal, Guaraní Chico, Libertad del Bajo'),
  sc: y('Sunday Amateur League', 'Amateur Cup', 'parque parque colegio poli', 'Glenburn Thistle, Harbour Vale, Castle Road FC, Lochside Rovers, Old Bridge Athletic, Heather Park, Shipyard United, Kirkhill Star, Moorland FC, Northgate Juniors'),
  gr: y('Liga Geitonias', 'Kypello Geitonias', 'solar poli parque poli', 'AO Limani, Asteras Plateias, Doxa Lofou, PAS Elia, Olympiada Gefyra, Niki Akti, Ethnikos Mylos, AE Kastro, Thyella Agora, Apollon Nisi'),
  sa: y('Liga Al-Hara', 'Copa Al-Hara', 'solar solar poli solar', 'Al-Nakheel, Al-Wahah, Najm Al-Hara, Al-Suq FC, Al-Saqr, Shabab Al-Madinah, Al-Bahr, Al-Qalaa, Al-Rimal, Ittihad Al-Hayy'),
};
