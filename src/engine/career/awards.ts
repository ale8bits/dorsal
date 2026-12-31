import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { Award, AwardId, CareerState, Club, Gala, Nominee, Position, SquadPlayer, StatLine } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { streamRng } from '../core/rng.ts';
import { standings, winnerOf } from './schedule.ts';
import { lookOf } from './squads.ts';
import { NEMESIS_ID } from './story.ts';
import { inLeague } from './world.ts';

const G = BALANCE_CONFIG.story.gala;
/** `golden` y `boot`: lo que ya decidió el cierre del curso para ti; `rivalGolden`, si le toca a tu rival. */
export interface GalaInput { stats: StatLine; score: number; golden: boolean; boot: boolean; topScorer: number; rivalGolden: boolean }
type Row = Nominee & { score: number; age: number; position: Position };

/** Goles y asistencias que se esperan de cada puesto, respecto al máximo goleador. */
const PART: Record<Position, [goals: number, assists: number]> = {
  MCO: [0.45, 0.8], POR: [0, 0], DFC: [0.12, 0.05], LI: [0.08, 0.35], LD: [0.08, 0.35], MCD: [0.12, 0.3], MC: [0.3, 0.6], EI: [0.6, 0.7], ED: [0.6, 0.7], DC: [1, 0.35],
};

/** La gala del curso: se calcula con las plantillas y resultados de este año, antes de que nadie cumpla años. */
export function holdGala(st: CareerState, input: GalaInput): Gala {
  const rng = streamRng(st.seed, 'drama', 900_000 + st.season.year);
  const year = st.season.year;
  const p = st.player;
  const elite = st.clubs.filter((c) => c.tier <= 2 && inLeague(c));
  const position = new Map(elite.map((c) => [c.id, standings(st, c.competitionId).findIndex((r) => r.clubId === c.id)]));
  const final = (id: string) => { const cup = st.season.fixtures.filter((f) => f.competitionId === id && f.score && f.group === undefined); const last = Math.max(...cup.map((f) => f.round)); const f = cup.filter((x) => x.round === last); return f.length === 1 ? winnerOf(f[0]!) : null; };
  const europe = final('europa');
  /** Lo que suma el curso de su club: liga ganada, Champions y buen puesto. */
  const shine = (c: Club): number => (position.get(c.id) === 0 ? G.title : 0) + (c.id === europe ? G.europe : 0) - (position.get(c.id) ?? 9) * G.place;
  const row = (q: SquadPlayer, c: Club): Row => {
    const [g, a] = PART[q.position];
    const level = clamp((q.ovr - G.from) / (94 - G.from), 0, 1.05);
    const goals = Math.max(0, Math.round(input.topScorer * g * level * (0.75 + rng() * 0.3)));
    const assists = Math.max(0, Math.round(input.topScorer * a * level * (0.6 + rng() * 0.5)));
    const sheets = q.position === 'POR' ? Math.max(1, Math.round((c.ovr - 66) * G.sheets + shine(c) + rng() * 3)) : 0;
    return { name: q.name, clubId: c.id, me: false, goals, assists, sheets, look: q.look ?? lookOf(q.id), jersey: q.jersey, position: q.position, age: ageAt(q.birth, { year: year + 1, week: 26 }), score: q.ovr + goals * 0.12 + assists * 0.1 + shine(c) + (rng() - 0.5) * G.noise };
  };
  const nemesis = st.story?.nemesis;
  const field = elite.flatMap((c) => [...c.squad].sort((x, y) => y.ovr - x.ovr).slice(0, 14).map((q) => (q.id === NEMESIS_ID && nemesis ? { ...row(q, c), goals: nemesis.season.goals, assists: nemesis.season.assists, look: nemesis.look } : row(q, c))));
  const own = st.clubs.find((c) => c.id === p.clubId)!;
  const eligible = own.tier <= 2 && input.stats.minutes >= G.minutes;
  const { skin, hair, hairColor } = p.appearance;
  const me: Row = { name: p.name, clubId: p.clubId, me: true, goals: input.stats.goals, assists: input.stats.assists, sheets: p.position === 'POR' ? input.stats.cleanSheets : 0, look: { skin, hair, hairColor }, jersey: p.jersey, position: p.position, age: ageAt(p.birth, { year: year + 1, week: 26 }), score: input.score };
  const all = eligible ? [me, ...field] : field;
  const best = (list: Row[], by: (r: Row) => number): Row[] => [...list].sort((x, y) => by(y) - by(x));
  /** Tres nombres, con quien gana primero. `forced`: ya está decidido. `mine`: si puedes ganarlo tú por aquí. */
  const award = (id: AwardId, ranked: Row[], forced?: Row, mine = true): Award => {
    let list = forced ? [forced, ...ranked.filter((r) => r !== forced)] : ranked;
    if (!mine && list[0]?.me) list = [list[1]!, list[0], ...list.slice(2)];
    return { id, nominees: list.slice(0, 3).map(({ score: _s, age: _a, position: _p, ...n }) => n) };
  };
  const star = field.find((r) => nemesis && r.name === nemesis.name);
  const goalkeeper = (r: Row) => r.position === 'POR';
  const byScore = (r: Row) => r.score;
  const clubs = [...elite].sort((x, y) => shine(y) * 3 + y.ovr * 0.2 - shine(x) * 3 - x.ovr * 0.2);
  const over = [...elite].sort((x, y) => (shine(y) - y.ovr * 0.06) - (shine(x) - x.ovr * 0.06));
  const house = (c: Club, name: string): Nominee => ({ name, clubId: c.id, me: false, goals: 0, assists: 0, sheets: 0, look: lookOf(c.coachName), jersey: 0 });
  const forwards = all.filter((r) => ['DC', 'EI', 'ED'].includes(r.position));
  // Tu bota de una liga menor no compite con las grandes; en ellas, si el curso te la dio, es esta.
  const boots = best(all, (r) => r.goals + r.score * 0.001);
  const line = (positions: Position[], n: number) => best(all.filter((r) => positions.includes(r.position)), byScore).slice(0, n);
  const eleven = [...line(['POR'], 1), ...line(['LD'], 1), ...line(['DFC'], 2), ...line(['LI'], 1), ...line(['MC', 'MCO', 'MCD'], 3), ...line(['ED'], 1), ...line(['DC'], 1), ...line(['EI'], 1)];
  const awards: Award[] = [
    { id: 'club', nominees: clubs.slice(0, 3).map((c) => house(c, c.identity.name)) },
    { id: 'entrenador', nominees: over.slice(0, 3).map((c) => house(c, c.coachName)) },
    award('kopa', best(all.filter((r) => r.age <= G.kopaAge), byScore)),
    award('yashin', best(all.filter(goalkeeper), (r) => r.score + r.sheets * 0.25)),
    award('muller', best(forwards, (r) => r.score + r.goals * 0.2)),
    award('bota-de-oro', boots, eligible && input.boot ? me : undefined, input.boot),
    award('balon-de-oro', best(all, byScore), input.golden ? me : input.rivalGolden ? star : undefined, input.golden),
  ];
  return { awards: awards.filter((a) => a.nominees.length === 3), eleven: eleven.map((r) => ({ name: r.name, position: r.position, me: r.me })), invited: eligible };
}
/** Premios de la gala que has ganado y no cuenta ya el cierre del curso. */
export const wonAwards = (g: Gala): AwardId[] => g.awards.filter((a) => a.nominees[0]!.me && !['balon-de-oro', 'bota-de-oro'].includes(a.id)).map((a) => a.id);
