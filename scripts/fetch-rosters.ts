/**
 * Descarga de Wikipedia las plantillas y entrenadores actuales y genera src/data/rosters.ts.
 * El nivel (OVR) no existe como dato libre: se estima con extensión de su ficha, partidos jugados y edad, más una lista de figuras.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { LEAGUES, NATIONS, WORLD_CLUBS } from '../src/data/clubs.ts';
import { HOMES } from '../src/data/homes.ts';
import { HOME_PAGES } from './home-pages.ts';
import { ROSTERS } from '../src/data/rosters.ts';
import { STARS } from './stars.ts';

/** Con `nuevos` solo baja los equipos que aún no están y conserva los demás como estaban. */
const onlyNew = process.argv[2] === 'nuevos';

const PAGES: Record<string, string> = {
  zaragoza: 'Real Zaragoza', sporting: 'Sporting de Gijón', racing: 'Racing de Santander', deportivo: 'Deportivo de La Coruña', malaga: 'Málaga CF', cadiz: 'Cádiz CF', almeria: 'UD Almería', laspalmas: 'UD Las Palmas', eibar: 'SD Eibar', huesca: 'SD Huesca',
  pec: 'PEC Zwolle', ajax: 'AFC Ajax', psv: 'PSV Eindhoven', feyenoord: 'Feyenoord', az: 'AZ Alkmaar', twente: 'FC Twente', utrecht: 'FC Utrecht', heerenveen: 'SC Heerenveen', groningen: 'FC Groningen', sparta: 'Sparta Rotterdam',
  bvb: 'Borussia Dortmund', bayern: 'FC Bayern Munich', leverkusen: 'Bayer 04 Leverkusen', leipzig: 'RB Leipzig', frankfurt: 'Eintracht Frankfurt', stuttgart: 'VfB Stuttgart', freiburg: 'SC Freiburg', gladbach: 'Borussia Mönchengladbach', bremen: 'SV Werder Bremen', wolfsburg: 'VfL Wolfsburg',
  inter: 'Inter Milan', milan: 'AC Milan', juventus: 'Juventus FC', napoli: 'SSC Napoli', roma: 'AS Roma', lazio: 'SS Lazio', atalanta: 'Atalanta BC', fiorentina: 'ACF Fiorentina', bologna: 'Bologna FC 1909', torino: 'Torino FC',
  mancity: 'Manchester City F.C.', liverpool: 'Liverpool F.C.', arsenal: 'Arsenal F.C.', chelsea: 'Chelsea F.C.', manutd: 'Manchester United F.C.', tottenham: 'Tottenham Hotspur F.C.', newcastle: 'Newcastle United F.C.', astonvilla: 'Aston Villa F.C.', brighton: 'Brighton & Hove Albion F.C.', westham: 'West Ham United F.C.',
  flamengo: 'CR Flamengo', palmeiras: 'SE Palmeiras', river: 'Club Atlético River Plate', boca: 'Boca Juniors', alhilal: 'Al Hilal SFC', alahly: 'Al Ahly SC', miami: 'Inter Miami CF', america: 'Club América',
  rmadrid: 'Real Madrid CF', barca: 'FC Barcelona', atletico: 'Atlético Madrid', athletic: 'Athletic Bilbao', betis: 'Real Betis', sociedad: 'Real Sociedad', villarreal: 'Villarreal CF', sevilla: 'Sevilla FC', valencia: 'Valencia CF', celta: 'RC Celta de Vigo',
  'mallorca': 'RCD Mallorca', 'girona': 'Girona FC', 'oviedo': 'Real Oviedo', 'rayo': 'Rayo Vallecano', 'osasuna': 'CA Osasuna', 'getafe': 'Getafe CF', 'espanyol': 'RCD Espanyol', 'alaves': 'Deportivo Alavés', 'levante': 'Levante UD', 'elche': 'Elche CF', 'nec': 'NEC Nijmegen', 'fortuna': 'Fortuna Sittard', 'goahead': 'Go Ahead Eagles', 'excelsior': 'Excelsior Rotterdam', 'cambuur': 'SC Cambuur', 'telstar': 'SC Telstar', 'ado': 'ADO Den Haag', 'willemii': 'Willem II (football club)', 'hoffenheim': 'TSG 1899 Hoffenheim', 'mainz': '1. FSV Mainz 05', 'augsburg': 'FC Augsburg', 'union': '1. FC Union Berlin', 'koln': '1. FC Köln', 'hsv': 'Hamburger SV', 'de-schalke-04': 'FC Schalke 04', 'de-sc-paderborn': 'SC Paderborn 07', 'elversberg': 'SV Elversberg', 'como': 'Como 1907', 'udinese': 'Udinese Calcio', 'genoa': 'Genoa CFC', 'sassuolo': 'US Sassuolo Calcio', 'parma': 'Parma Calcio 1913', 'cagliari': 'Cagliari Calcio', 'lecce': 'US Lecce', 'monza': 'AC Monza', 'it-venezia': 'Venezia FC', 'it-frosinone': 'Frosinone Calcio', 'everton': 'Everton F.C.', 'crystalpalace': 'Crystal Palace F.C.', 'nforest': 'Nottingham Forest F.C.', 'bournemouth': 'AFC Bournemouth', 'brentford': 'Brentford F.C.', 'fulham': 'Fulham F.C.', 'sunderland': 'Sunderland A.F.C.', 'leeds': 'Leeds United F.C.', 'coventry': 'Coventry City F.C.', 'ipswich': 'Ipswich Town F.C.', 'hull': 'Hull City A.F.C.',
};
for (const [nation, list] of Object.entries(HOME_PAGES)) for (const [i, page] of list.split(', ').entries()) if (page !== '=') PAGES[HOMES[nation]!.clubs[i]!.id] = page;
const NAT: Record<string, string> = { es: 'Spain', ar: 'Argentina', br: 'Brazil', fr: 'France', en: 'England', pt: 'Portugal', de: 'Germany', nl: 'Netherlands', it: 'Italy', co: 'Colombia', uy: 'Uruguay', mx: 'Mexico', do: 'Dominican Republic', ec: 'Ecuador', ve: 'Venezuela', cl: 'Chile', pe: 'Peru', hr: 'Croatia', be: 'Belgium', ch: 'Switzerland', dk: 'Denmark', tr: 'Turkey', py: 'Paraguay', no: 'Norway', se: 'Sweden', at: 'Austria', pl: 'Poland', rs: 'Serbia', ua: 'Ukraine', sc: 'Scotland', gr: 'Greece', hu: 'Hungary', cz: 'Czech Republic', ro: 'Romania', wl: 'Wales', ma: 'Morocco', sn: 'Senegal', ng: 'Nigeria', ci: 'Ivory Coast', eg: 'Egypt', dz: 'Algeria', cm: 'Cameroon', gh: 'Ghana', jp: 'Japan', kr: 'South Korea', ir: 'Iran', sa: 'Saudi Arabia' };
const natPage = (id: string) => id === 'us' ? "United States men's national soccer team" : id === 'se' ? "Sweden men's national football team" : id === 'au' ? "Australia men's national soccer team" : `${NAT[id]} national football team`;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const cache = new URL('../node_modules/.cache/plantillas/', import.meta.url);
mkdirSync(cache, { recursive: true });
/** Una petición a la vez, con pausa, caché en disco y respeto a Retry-After. */
async function api(host: string, params: Record<string, string>): Promise<any> {
  const body = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', maxlag: '5', ...params });
  const file = new URL(`${createHash('sha1').update(host + body).digest('hex')}.json`, cache);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  for (let i = 0; i < 12; i++) {
    await wait(1200);
    const r = await fetch(`https://${host}/w/api.php`, { method: 'POST', body, headers: { 'User-Agent': 'roster-script/1.0' } });
    const j: any = r.ok ? await r.json() : null;
    if (j && !j.error) { writeFileSync(file, JSON.stringify(j)); return j; }
    const pause = Math.min(90, Number(r.headers.get('retry-after')) || 10 * (i + 1));
    console.error(`${host} ${r.status}: espero ${pause} s`);
    await wait(pause * 1000);
  }
  throw new Error(`${host} no responde`);
}
/** Título pedido → { texto, elemento de Wikidata }, siguiendo redirecciones y lotes. */
async function pages(titles: string[], intro = false): Promise<Map<string, { text: string; item: string }>> {
  const out = new Map<string, { text: string; item: string }>();
  const lots: string[][] = [];
  for (let i = 0; i < titles.length; i += intro ? 50 : 10) lots.push(titles.slice(i, i + (intro ? 50 : 10)));
  await Promise.all([0].map(async () => { for (let lot = lots.shift(); lot; lot = lots.shift()) {
    const found = new Map<string, { text: string; item: string }>();
    const alias = new Map<string, string>();
    let more: Record<string, string> | null = {};
    while (more) {
      const j: any = await api('en.wikipedia.org', { redirects: '1', prop: 'revisions|pageprops', ppprop: 'wikibase_item', rvprop: 'content', ...(intro ? { rvsection: '0' } : {}), rvslots: 'main', titles: lot.join('|'), ...more });
      for (const k of ['normalized', 'redirects']) for (const r of j.query[k] ?? []) alias.set(r.from, r.to);
      for (const p of j.query.pages) {
        const old = found.get(p.title) ?? { text: '', item: '' };
        found.set(p.title, { text: p.revisions?.[0]?.slots.main.content ?? old.text, item: p.pageprops?.wikibase_item ?? old.item });
      }
      more = j.continue ?? null;
    }
    for (const t of lot) { let k = t; for (let n = 0; n < 4 && alias.has(k); n++) k = alias.get(k)!; const p = found.get(k); if (p?.text) out.set(t, p); }
    process.stderr.write('.');
  } }));
  return out;
}

interface Raw { club: string; no: number; pos: string; link: string; name: string }
const plain = (s: string) => s.replace(/&nbsp;/g, ' ').replace(/<!--.*?-->|<ref.*?(\/>|<\/ref>)/gs, '').replace(/\{\{(?:ill|interlanguage link)\|([^|}]+)[^}]*\}\}/gi, '[[$1]]').replace(/\{\{sortname\|([^|}]+)\|([^|}]+)[^}]*\}\}/gi, '[[$1 $2]]').replace(/\{\{nowrap\|(.*?)\}\}/gi, '$1');
const linkOf = (s: string): [string, string] | null => { const m = /\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/.exec(plain(s)); return m ? [m[1]!.trim(), (m[2] ?? m[1]!).replace(/\s*\(.*\)|'''?/g, '').trim()] : null; };

function squad(club: string, text: string): Raw[] {
  const lines = text.split('\n');
  const isPlayer = /\{\{\s*(nat )?(fs2?|football squad2?)\s*(g\s*|r\s*)?player/i;
  const first = lines.findIndex((l) => isPlayer.test(l));
  const out: Raw[] = [];
  for (let i = first; i >= 0 && i < lines.length; i++) {
    const l = plain(lines[i]!);
    if (/\{\{\s*(nat )?(fs|football squad)\s*(g\s*|r\s*)?end/i.test(l) && out.length > 10) break;
    if (/^==/.test(l) && out.length > 10) break;
    if (!isPlayer.test(l)) continue;
    // El formato Fs2 parte el nombre en trozos.
    const parts = `${value(l, 'first').trim()} ${value(l, 'last').trim()}`.trim();
    const linked = value(l, 'link').trim() || parts;
    const raw = value(l, 'name') || (parts && !parts.includes('[') ? `[[${linked}|${parts}]]` : parts);
    const plainName = bare(raw);
    const who = linkOf(raw) ?? (/^\p{L}[\p{L}.'’ -]{3,28}$/u.test(plainName) ? ['', plainName] as const : null);
    if (!who || out.some((o) => o.name === who[1])) continue;
    out.push({ club, no: Number(/\|\s*no\s*=\s*(\d+)/i.exec(l)?.[1] ?? 0), pos: (/\|\s*pos\s*=\s*(\w+)/i.exec(l)?.[1] ?? 'MF').toUpperCase(), link: who[0], name: who[1] });
  }
  return out;
}
/** Valor de un campo aunque lleve enlaces o plantillas dentro: corta en la primera barra suelta. */
function value(line: string, key: string): string {
  const at = new RegExp(`\\|\\s*${key}\\s*=`, 'i').exec(line);
  if (!at) return '';
  let depth = 0;
  let out = '';
  for (let i = at.index + at[0].length; i < line.length; i++) {
    const two = line.slice(i, i + 2);
    if (two === '[[' || two === '{{') { depth++; out += two; i++; continue; }
    if (two === ']]' || two === '}}') { if (!depth) break; depth--; out += two; i++; continue; }
    if (line[i] === '|' && !depth) break;
    out += line[i];
  }
  return out;
}
/** Nombre sin enlace: jugador sin página propia. */
const bare = (s: string): string => plain(s).replace(/\{\{[^}]*\}\}|\[\[[^\]|]*\||[[\]]|'''?|<[^>]*>/g, '').replace(/\s*\(.*\)/g, '').replace(/[/;"]/g, '').trim();
const field = (text: string, key: string) => new RegExp(`^\\s*\\|\\s*${key}\\s*=\\s*(.*)$`, 'mi').exec(text)?.[1] ?? '';

const KEYS: [RegExp, string][] = [
  [/goalkeeper/i, 'POR'], [/left[- ](wing[- ]?)?back/i, 'LI'], [/right[- ](wing[- ]?)?back/i, 'LD'], [/cent(re|er|ral)[- ](back|defender|half)/i, 'DFC'], [/defensive midfielder/i, 'MCD'],
  [/attacking midfielder/i, 'MCO'], [/central midfielder/i, 'MC'], [/left[- ]wing(er)?\b/i, 'EI'], [/right[- ]wing(er)?\b/i, 'ED'], [/\bwinger/i, 'EX'], [/striker|cent(re|er)[- ]forward/i, 'DC'], [/full[- ]?back|wing[- ]back/i, 'LX'], [/midfielder/i, 'MC'], [/defender/i, 'DFC'], [/forward/i, 'DC'],
];
const GROUP: Record<string, string[]> = { GK: ['POR'], DF: ['DFC', 'LI', 'LD', 'LX'], MF: ['MCD', 'MC', 'MCO', 'EI', 'ED', 'EX'], FW: ['DC', 'EI', 'ED', 'EX', 'MCO'] };
function position(infobox: string, pos: string, no: number): string {
  // Manda la primera posición nombrada que encaje con la línea en que lo pone su club.
  const text = infobox.replace(/\[\[[^\]|]*\|/g, '').replace(/\[\[/g, '');
  const hits = KEYS.map(([re, p]) => ({ p, at: text.search(re) })).filter((h) => h.at >= 0).sort((a, b) => a.at - b.at);
  const best = hits.find((h) => (GROUP[pos] ?? []).includes(h.p))?.p ?? { GK: 'POR', DF: 'DFC', MF: 'MC', FW: 'DC' }[pos] ?? 'MC';
  return best === 'EX' ? (no % 2 ? 'EI' : 'ED') : best === 'LX' ? (no % 2 ? 'LI' : 'LD') : best;
}

const clubs = [...LEAGUES, WORLD_CLUBS, ...Object.values(HOMES)].flatMap((l) => l.clubs).filter((c, i, all) => PAGES[c.id] && all.findIndex((x) => x.id === c.id) === i).map((c) => ({ id: c.id, ovr: c.ovr, page: PAGES[c.id]! }));
const teams = [...clubs, ...NATIONS.map((n) => ({ id: `nat-${n.id}`, ovr: n.ovr, page: natPage(n.id) }))].filter((t) => !onlyNew || !ROSTERS[t.id]?.[1]);
const teamPages = await pages(teams.map((t) => t.page));
// Algunas fichas de club guardan la plantilla en una plantilla aparte de Wikipedia.
const boxOf = (t: { page: string }) => /\{\{\s*([^|{}\n]+ squad)\s*[|}]/i.exec(teamPages.get(t.page)?.text ?? '')?.[1];
/** Con `format=table` la plantilla está siempre ahí: lo que sigue en la ficha son los fichajes del invierno. */
const tableOf = (t: { page: string }) => /\{\{\s*([^|{}\n]+ squad)\s*\|\s*format=table/i.exec(teamPages.get(t.page)?.text ?? '')?.[1];
const boxes = await pages(teams.filter((t) => tableOf(t) || squad(t.id, teamPages.get(t.page)?.text ?? '').length < 8).flatMap((t) => (tableOf(t) ?? boxOf(t) ? [`Template:${tableOf(t) ?? boxOf(t)}`] : [])));
const raw = teams.flatMap((t) => { const own = squad(t.id, teamPages.get(t.page)?.text ?? ''); const box = boxes.get(`Template:${tableOf(t) ?? boxOf(t)}`); return box && (tableOf(t) || own.length < 8) ? squad(t.id, box.text) : own; });
const people = await pages([...new Set(raw.map((r) => r.link).filter(Boolean))], true);
interface Man extends Raw { year: number; week: number; at: string; score: number }
/** El del Palmeiras se llama igual que el portero argentino, pero no es él. */
const starOf = (r: Raw): number | undefined => (r.club === 'palmeiras' && r.name === 'Emiliano Martínez' ? undefined : STARS[r.name]);
const known = new Map<string, number>();
// Quien ya está en un club conserva su nivel en la selección.
const before = new Map(onlyNew ? Object.values(ROSTERS).flatMap(([, list]) => list.split(';').map((p) => p.split('/')).map((p) => [p[0]!, Number(p[2])] as const)) : []);
const usedStars = new Set<string>();
const rows: string[] = onlyNew ? Object.entries(ROSTERS).filter(([, r]) => r[1]).map(([id, [coach, list]]) => `  '${id}': [${JSON.stringify(coach)}, ${JSON.stringify(list)}],`) : [];
const report: string[] = [];
for (const t of teams) {
  const men: Man[] = [];
  for (const r of raw.filter((x) => x.club === t.id)) {
    const page = people.get(r.link);
    const text = page?.text ?? '';
    const born = /\|(\d{4})\|(\d{1,2})\|(\d{1,2})/.exec(field(text, 'birth_date'));
    // Sin ficha propia no se sabe la edad: una normal, siempre la misma para cada nombre.
    const year = born ? Number(born[1]) : 1997 + [...r.name].reduce((n, c) => n + c.charCodeAt(0), 0) % 9;
    const age = 2026 - year;
    const caps = [...text.matchAll(/^\s*\|\s*caps\d+\s*=\s*(\d+)/gm)].reduce((n, m) => n + Number(m[1]), 0);
    const nat = [...text.matchAll(/^\s*\|\s*nationalcaps\d+\s*=\s*(\d+)/gm)].reduce((n, m) => n + Number(m[1]), 0);
    const score = Math.log2(1 + text.length / 1000) * 1.2 + Math.log2(1 + caps / Math.max(3, age - 17)) * 0.8 + Math.log2(1 + nat) * 0.35 - Math.max(0, age - 31) * 0.35 + Math.max(0, 23 - age) * 0.25;
    men.push({ ...r, year, week: born ? Math.min(52, Math.ceil((Number(born[2]) - 1) * 4.34 + Number(born[3]) / 7)) : 26, at: position(field(text, 'position'), r.pos, r.no), score: score + (starOf(r) ?? 0) });
  }
  men.sort((a, b) => b.score - a.score);
  // 20 fichas con mínimos por línea.
  const need: [string[], number][] = [[['POR'], 2], [['DFC'], 3], [['LI'], 1], [['LD'], 1], [['MCD', 'MC', 'MCO'], 5], [['EI', 'ED', 'DC'], 5]];
  const chosen = new Set<Man>();
  for (const [at, n] of need) men.filter((m) => at.includes(m.at)).slice(0, n).forEach((m) => chosen.add(m));
  for (const m of men) if (chosen.size < 20 && !chosen.has(m) && !(m.at === 'POR')) chosen.add(m);
  const list = men.filter((m) => chosen.has(m));
  const jerseys = new Set<number>();
  const text = list.map((m, i) => {
    const fair = t.ovr + 4.5 - i * 0.52;
    const star = starOf(m);
    if (star) usedStars.add(m.name);
    const ovr = star ?? (t.id.startsWith('nat-') ? known.get(m.link) ?? before.get(m.name) : undefined) ?? Math.min(88, Math.round(fair));
    if (m.link) known.set(m.link, ovr);
    let no = m.no;
    while (!no || jerseys.has(no)) no = no ? no + 1 : 2;
    jerseys.add(no);
    return `${m.name}/${m.at}/${ovr}/${m.year}/${m.week}/${no}`;
  });
  const page = teamPages.get(t.page)?.text ?? '';
  const coach = linkOf(field(page, 'manager') || field(page, 'coach') || field(page, 'head coach'))?.[1] ?? linkOf(field(page, 'mgrtitle'))?.[1] ?? '';
  if (list.length < 20 || !coach || !list.some((m) => m.at === 'POR')) report.push(`${t.id}: ${list.length} jugadores, DT «${coach}»`);
  rows.push(`  '${t.id}': [${JSON.stringify(coach)}, ${JSON.stringify(text.join(';'))}],`);
}
const NOTE = `/** Generado por scripts/fetch-rosters.ts con datos de Wikipedia (${new Date().toISOString().slice(0, 10)}). No editar a mano. Formato: nombre/posición/OVR/año/semana/dorsal */\n`;
const TYPE = 'Record<string, readonly [coach: string, players: string]>';
// Los clubes de las ligas de cada país van aparte: juntos no caben en un archivo razonable.
const abroad = (row: string): boolean => /^ {2}'(?!nat-)[a-z0-9]{2,3}-/.test(row);
writeFileSync(new URL('../src/data/rosters.ts', import.meta.url), `import { WORLD_ROSTERS } from './rosters-world.ts';\n\n${NOTE}export const ROSTERS: ${TYPE} = {\n${rows.filter((r) => !abroad(r)).join('\n')}\n  ...WORLD_ROSTERS,\n};\n`);
writeFileSync(new URL('../src/data/rosters-world.ts', import.meta.url), `${NOTE}export const WORLD_ROSTERS: ${TYPE} = {\n${rows.filter(abroad).join('\n')}\n};\n`);
console.log(`${raw.length} fichas, ${people.size} páginas. Incompletos:\n${report.join('\n')}\nFiguras sin encontrar: ${Object.keys(STARS).filter((s) => !usedStars.has(s)).join(', ')}`);
