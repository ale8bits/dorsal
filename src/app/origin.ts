import { ORIGINS, START } from '../config/origins.ts';
import { CATALOG } from '../data/catalog.ts';
import { FIGURES, YOUNG_FIGURES } from '../data/figures.ts';
import { LOOKS } from '../data/looks.ts';
import { LEGEND_START, LEGENDS, NICKS, ORIGIN_TEXT, WHEN_TEXT } from '../data/origins.ts';
import { lookOf } from '../engine/career/squads.ts';
import { namesIn } from '../engine/career/locals.ts';
import type { CareerOptions } from '../engine/career/world.ts';
import type { ClubSeed, Figure, LeagueSeed, OriginId, Position, Rival, StartWhen } from '../types/index.ts';
import { ARCHETYPE_OF, startOptions } from './setup.ts';
import type { ClubView } from './views.ts';

/** Lo que vas eligiendo en la pantalla de «Nueva carrera». */
export interface StartDraft { origin: OriginId; when: StartWhen; age: number; ovr: number; real: string; legend: string }
export const START_DRAFT: StartDraft = { origin: 'barrio', when: 'agosto', age: 18, ovr: 72, real: '', legend: LEGENDS[0]!.id };
interface Base { name: string; nationId: string; position: Position; roll: number; clubId: string; aliases: boolean; look: CareerOptions['look']; start: StartDraft }

/** Las ligas que habrá en la partida: las de siempre y la de tu país. A un jugador real solo se le busca en las primeras. */
function leaguesFor(nationId: string | null): LeagueSeed[] {
  const ids = [...new Set([...(CATALOG.majors ?? []), ...(nationId ? [nationId] : [])])];
  const all = [...CATALOG.leagues.filter((l) => l.tier !== 5), ...ids.flatMap((id) => CATALOG.homes?.[id] ?? [])];
  return all.filter((l, i) => all.findIndex((x) => x.id === l.id) === i);
}
const view = (c: ClubSeed, aliases: boolean): ClubView => ({
  id: c.id, name: aliases ? c.alias.name : c.real.name, short: aliases ? c.alias.shortName : c.real.shortName, ovr: c.ovr,
  primary: c.real.primaryColor, secondary: c.real.secondaryColor, pattern: c.real.pattern, ...(aliases ? { alias: true as const } : {}),
});
/** El país de un futbolista, si está en alguna selección. */
const NATION_OF = new Map(CATALOG.nations.flatMap((n) => (CATALOG.rosters[`nat-${n.id}`]?.players ?? []).map((p) => [`${p.name}/${p.birth.year}`, n.id] as const)));
const ROLE = [[5, 'Serías la estrella.'], [-1, 'Titular desde el primer día.'], [-5, 'Entrarías en la rotación.'], [-11, 'Suplente: habrá que ganarse el sitio.'], [-99, 'Casi no jugarías al principio.']] as const;

/** Quién será tu rival: con su cara y lo que lleva ganado. */
function rivalOf(f: Figure, young: boolean): Rival {
  const legend = LEGENDS.find((l) => l.name === f.rival);
  const his = (young ? YOUNG_FIGURES : FIGURES)[f.rival];
  const now = Object.values(CATALOG.rosters).flatMap((r) => r.players).find((p) => p.name === f.rival);
  const count = (golden: boolean) => his?.honours.filter((h) => (golden ? h.type === 'balon-de-oro' : !h.type.startsWith('b'))).length ?? 0;
  return {
    name: f.rival, position: (young ? legend?.position : now?.position ?? legend?.position) ?? 'DC', look: (young ? legend?.look : LOOKS[f.rival] ?? legend?.look) ?? LOOKS[f.rival] ?? lookOf(f.rival),
    titles: count(false), golden: count(true), goals: his?.stats.goals ?? 0, assists: his?.stats.assists ?? 0, ...(young ? { young: true as const } : {}),
  };
}
const NATURE = [[85, 'Showman'], [70, 'Carismático'], [50, 'Cercano'], [0, 'Reservado']] as const;
const WORK = [[88, 'obsesivo con su cuerpo'], [65, 'profesional'], [40, 'cumple lo justo'], [0, 'alérgico a entrenar']] as const;
const KIND: Partial<Record<string, string>> = { liga: 'Liga', copa: 'Copa', continental: 'Champions', libertadores: 'Libertadores', 'europa-league': 'Europa League', conference: 'Conference', 'mundial-clubes': 'Mundial de Clubes', 'balon-de-oro': 'Balón de Oro', 'bota-de-oro': 'Máximo goleador' };
/** La ficha de quien eliges. `null`: no tiene historia escrita. */
function profile(f: Figure | undefined) {
  if (!f) return null;
  const word = (list: readonly (readonly [number, string])[], v: number): string => list.find(([from]) => v >= from)![1];
  const cups = new Map<string, number>();
  for (const h of f.honours) { const name = h.type === 'seleccion' ? (h.competitionId === 'mundial' ? 'Mundial' : 'Título con su país') : KIND[h.type]!; cups.set(name, (cups.get(name) ?? 0) + 1); }
  const r = f.relations;
  return {
    text: f.text, rival: f.rival, mentor: f.mentor, nature: `${word(NATURE, f.charisma)} y ${word(WORK, f.care)}`, caps: f.caps, goals: f.stats.goals, games: f.stats.appearances,
    cups: [...cups].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name)), bars: [['Afición', r.fans], ['Vestuario', r.dressingRoom], ['Prensa', r.press], ['Directiva', r.board]] as [string, number][],
  };
}

/** Todo lo que se ve al preparar el comienzo, ya resuelto. */
export function startView(d: Base) {
  const { start: s } = d;
  const cards = (Object.keys(ORIGIN_TEXT) as OriginId[]).map((id) => ({ id, name: ORIGIN_TEXT[id].name, text: ORIGIN_TEXT[id].text, on: id === s.origin }));
  const whens = (Object.keys(WHEN_TEXT) as StartWhen[]).map((id) => ({ id, ...WHEN_TEXT[id], on: id === s.when }));
  const rule = ORIGINS[s.origin];
  const street = s.origin === 'barrio' || (s.origin === 'propia' && s.age === START.ages[0]);
  const base = { cards, whens, street, custom: s.origin === 'propia' ? { ages: START.ages as readonly number[], levels: START.levels as readonly number[] } : null, groups: [] as { league: string; clubs: { id: string; name: string }[] }[], players: null as { id: string; name: string; position: Position; ovr: number }[] | null, legends: null as { id: string; name: string; position: Position }[] | null, profile: null as ReturnType<typeof profile> };
  if (street) {
    const { league, clubs } = startOptions(d.nationId, d.roll);
    const club = clubs.find((c) => c.id === d.clubId) ?? clubs[0]!;
    return { ...base, league, clubs, club, age: START.ages[0] as number, ovr: null, name: d.name, position: d.position, jersey: club.jersey, nationId: d.nationId, look: d.look, say: '' };
  }
  const real = s.origin === 'real';
  const legend = s.origin === 'leyenda' ? LEGENDS.find((l) => l.id === s.legend) ?? LEGENDS[0]! : null;
  const aliases = d.aliases && !real;
  const nationId = legend?.nationId ?? d.nationId;
  const leagues = leaguesFor(real ? null : nationId);
  const all = leagues.flatMap((l) => l.clubs.map((c) => ({ c, country: l.country })));
  const ovr = legend ? legend.ovr - LEGEND_START.under : rule?.ovr ?? s.ovr;
  const taken = new Set<string>();
  // Uno que te queda grande, uno a tu medida y uno donde mandarías; mejor si es de tu país.
  const three = [5, 0, -5].map((gap, i) => {
    const cost = (x: (typeof all)[number], n: number) => Math.abs(x.c.ovr - ovr - gap) + (x.country === nationId.toUpperCase() ? 0 : 2.5) + ((n * 31 + d.roll + i) % 97) / 60;
    const best = all.map((x, n) => ({ x, cost: cost(x, n) })).filter((o) => !taken.has(o.x.c.id)).sort((a, b) => a.cost - b.cost)[0]!.x.c;
    taken.add(best.id);
    return best;
  });
  const seed = all.find((x) => x.c.id === d.clubId)?.c ?? (real ? all.find((x) => x.c.id === 'rmadrid')!.c : three[1]!);
  const role = (club: ClubSeed, level: number) => { const text = ROLE.find(([from]) => level - club.ovr >= from)![1]; return rule?.bet && level - club.ovr < -5 ? 'Creen en ti: tendrás minutos.' : text; };
  const groups = leagues.map((l) => ({ league: l.name, clubs: l.clubs.map((c) => ({ id: c.id, name: view(c, aliases).name })) }));
  const shared = { ...base, groups, club: view(seed, aliases), league: '' };
  if (real) {
    const squad = (CATALOG.rosters[seed.id]?.players ?? []).map((p, i) => ({ ...p, id: `${seed.id}-${i}` })).filter((p) => 2026 - p.birth.year >= 18);
    const p = squad.find((q) => q.id === s.real) ?? [...squad].sort((a, b) => b.ovr - a.ovr)[0]!;
    const home = leagues.find((l) => l.clubs.includes(seed))!.country.toLowerCase();
    return {
      ...shared, clubs: [], players: [...squad].sort((a, b) => b.ovr - a.ovr).map(({ id, name, position, ovr: level }) => ({ id, name, position, ovr: level })), real: p.id,
      name: p.name, position: p.position, jersey: p.jersey, age: 2026 - p.birth.year, ovr: p.ovr, nationId: NATION_OF.get(`${p.name}/${p.birth.year}`) ?? (CATALOG.nations.some((n) => n.id === home) ? home : 'es'),
      look: { ...(p.look ?? lookOf(p.id)), boots: 0 }, say: role(seed, p.ovr), profile: profile(FIGURES[p.name]),
    };
  }
  const age = legend ? LEGEND_START.age : rule?.age ?? s.age;
  return {
    ...shared, clubs: three.map((c) => ({ ...view(c, aliases), say: role(c, ovr) })), legends: legend ? LEGENDS.map(({ id, name, position }) => ({ id, name: NICKS[id] ? `${name} «${NICKS[id]}»` : name, position })) : null,
    profile: profile(legend ? YOUNG_FIGURES[legend.name] : undefined), name: legend?.name ?? d.name, position: legend?.position ?? d.position, age, ovr, nationId, look: legend ? { ...legend.look, boots: 0 } : d.look, say: role(seed, ovr),
    jersey: legend?.jersey ?? JERSEYS[d.position],
  };
}
export type StartView = ReturnType<typeof startView>;
const JERSEYS: Record<Position, number> = { POR: 1, DFC: 4, LI: 3, LD: 2, MCD: 5, MC: 8, MCO: 10, EI: 11, ED: 7, DC: 9 };

/** Quien no escribe su nombre recibe uno de su país. */
export function anyName(nationId: string, seed: number): string {
  const { firstNames: f, lastNames: l } = namesIn(nationId);
  return `${f[seed % f.length]} ${l[(seed >>> 7) % l.length]}`;
}
/** Lo que necesita el motor para arrancar. */
export function startSetup(d: Base, seed: number): CareerOptions {
  const v = startView(d);
  const { start: s } = d;
  const figure = s.origin === 'real' ? FIGURES[v.name] : s.origin === 'leyenda' ? YOUNG_FIGURES[v.name] : undefined;
  return {
    name: v.name.trim() || anyName(v.nationId, seed), nationId: v.nationId, position: v.position, archetype: ARCHETYPE_OF[v.position], jersey: v.jersey, seed, look: { ...v.look }, clubId: v.club.id, aliases: d.aliases && s.origin !== 'real',
    start: { id: s.origin, when: s.when, ...(s.origin === 'propia' ? { age: s.age, ovr: s.ovr } : {}), ...('real' in v && v.real ? { real: v.real } : {}), ...(s.origin === 'leyenda' ? { age: v.age, ovr: v.ovr!, potential: LEGEND_START.potential } : {}), ...(figure ? { figure, rival: rivalOf(figure, s.origin === 'leyenda') } : {}) },
  };
}
