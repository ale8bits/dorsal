import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, Club, Fixture, WorldId, WorldItem } from '../../types/index.ts';
import { streamRng, type Rng } from '../core/rng.ts';
import { currentSlot, isKnockout, standings, winnerOf } from './schedule.ts';
import { NEMESIS_ID, storyOf } from './story.ts';
import { clubOf, inLeague, pick } from './world.ts';

const W = BALANCE_CONFIG.story.world;
type News = WorldItem & { weight: number };
/** Azar propio, para no alterar los resultados. */
const dice = (st: CareerState, salt: number): Rng => streamRng(st.seed, 'drama', 1_300_000 + st.season.year * 4_000 + st.season.cursor * 40 + salt);

function push(st: CareerState, items: WorldItem[]): void {
  const story = storyOf(st);
  story.world = [...items, ...(story.world ?? [])].slice(0, W.limit);
}
/** Resultados seguidos en liga, del más reciente al más antiguo: 1 gana, 0 empata, -1 pierde. */
function runOf(st: CareerState, club: Club): number[] {
  return st.season.fixtures.filter((f) => f.competitionId === club.competitionId && f.score && (f.home === club.id || f.away === club.id))
    .map((f) => Math.sign(f.score![0] - f.score![1]) * (f.home === club.id ? 1 : -1)).reverse();
}
const lasts = (run: number[], ok: (r: number) => boolean): number => { const end = run.findIndex((r) => !ok(r)); return end < 0 ? run.length : end; };

/** Tras cada fecha: lo más sonado de los partidos en los que no estabas. */
export function reportWorld(st: CareerState, played: readonly Fixture[], mine: Fixture | undefined): void {
  const slot = currentSlot(st);
  if (!slot) return;
  const rng = dice(st, 0);
  const news: News[] = [];
  const add = (id: WorldId, weight: number, clubId: string, otherId: string, score: [number, number], who = '', n = 0) => {
    news.push({ id, variant: Math.floor(rng() * 12), date: { ...st.date }, clubId, otherId, score, who, n, weight: weight + rng() * 2 });
  };
  const own = clubOf(st, st.player.clubId);
  // Tu mentor y los de tu familia no pierden el banquillo por aquí.
  const loved = new Set([st.memory?.mentor?.name, ...(st.lineage?.ancestors ?? []).map((a) => a.name)]);
  for (const f of played) {
    if (!f.score || f === mine) continue;
    const [home, away] = [clubOf(st, f.home), clubOf(st, f.away)];
    if (home.tier === 5) continue;
    const near = home.competitionId === own.competitionId ? 1.5 : home.tier <= 2 ? 0.8 : 0;
    const win = winnerOf(f) === f.home;
    const [w, l] = win ? [home, away] : [away, home];
    const score: [number, number] = win ? f.score : [f.score[1], f.score[0]];
    const gap = score[0] - score[1];
    if (gap >= W.rout) add('goleada-ajena', 2 + gap + near, w.id, l.id, score);
    if (gap === 0 && score[0] >= 3) add('empate-loco', 4 + near, w.id, l.id, score);
    if (l.ovr - w.ovr >= W.upset && gap > 0) add('sorpresa', 3 + near + (l.ovr - w.ovr) * 0.3, w.id, l.id, score);
    if (isKnockout(slot, f) && l.ovr >= w.ovr + 3) add('cae-grande', 5 + near, l.id, w.id, [score[1], score[0]]);
    if (score[0] >= 4) {
      const star = [...w.squad].filter((q) => q.id !== NEMESIS_ID && ['DC', 'EI', 'ED'].includes(q.position)).sort((a, b) => b.ovr - a.ovr)[Math.floor(rng() * 3)];
      if (star && rng() < 0.35) add('hat-trick-ajeno', 3 + near + star.ovr * 0.02, w.id, l.id, score, star.name, 3);
    }
  }
  if (slot.kind === 'L') {
    for (const id of new Set(st.clubs.filter((c) => c.tier <= 2 || c.competitionId === own.competitionId).filter((c) => inLeague(c) && c.tier < 5).map((c) => c.competitionId))) {
      const table = standings(st, id);
      const [first, second] = table;
      const near = id === own.competitionId ? 1.5 : 0;
      if (first && second && first.played >= 5 && first.clubId !== own.id) add('lider', 3.4 + near, first.clubId, second.clubId, [first.points, second.points], clubOf(st, first.clubId).coachName, first.points - second.points);
      for (const row of table) {
        if (row.clubId === own.id) continue;
        const club = clubOf(st, row.clubId);
        const run = runOf(st, club);
        const wins = lasts(run, (r) => r > 0);
        const dry = lasts(run, (r) => r <= 0);
        if (wins >= W.run) add('racha', 3 + near + wins * 0.4, club.id, club.id, [0, 0], club.coachName, wins);
        if (dry >= W.sack && run.slice(0, dry).filter((r) => r < 0).length >= 3) add(rng() < W.sackChance && !loved.has(club.coachName) ? 'destituido' : 'apuros', 4 + near + dry * 0.3, club.id, club.id, [0, 0], club.coachName, dry);
      }
    }
  }
  // Nada de repetir club ni de contar lo mismo que la fecha anterior.
  const recent = (st.story?.world ?? []).slice(0, W.perRound * 2);
  const out: WorldItem[] = [];
  for (const { weight: _w, ...item } of news.sort((a, b) => b.weight - a.weight)) {
    if (out.length === W.perRound) break;
    if (out.some((o) => o.id === item.id || o.clubId === item.clubId || o.otherId === item.clubId) || recent.some((o) => o.clubId === item.clubId && (o.id === item.id || o.id === 'destituido'))) continue;
    if (item.id === 'destituido') replaceCoach(st, clubOf(st, item.clubId), rng);
    out.push(item);
  }
  push(st, out);
}

function replaceCoach(st: CareerState, club: Club, rng: Rng): void {
  const names = pick(rng, st.clubs.filter((c) => inLeague(c) && c.id !== club.id)).squad.map((q) => q.name.split(' '));
  club.coachName = `${pick(rng, names)[0]} ${pick(rng, names).at(-1)}`;
}

/** Verano: algunos jugadores cambian de club de verdad (intercambian sitio con otro de su puesto) y sale en el periódico. */
export function summerMoves(st: CareerState): void {
  const rng = dice(st, 1);
  const elite = st.clubs.filter((c) => c.tier <= 2 && inLeague(c) && c.id !== st.player.clubId);
  const out: WorldItem[] = [];
  for (let i = 0; i < W.moves * 6 && out.length < W.moves; i++) {
    const [from, to] = [pick(rng, elite), pick(rng, elite)];
    if (from === to || to.ovr < from.ovr || out.some((o) => [o.clubId, o.otherId].some((id) => id === from.id || id === to.id))) continue;
    const star = [...from.squad].filter((q) => q.id !== NEMESIS_ID).sort((a, b) => b.ovr - a.ovr)[Math.floor(rng() * 4)]!;
    const rival = to.squad.filter((q) => q.position === star.position && q.id !== NEMESIS_ID && q.ovr <= star.ovr).sort((a, b) => b.ovr - a.ovr)[0];
    if (!rival) continue;
    from.squad[from.squad.indexOf(star)] = { ...rival, jersey: star.jersey };
    to.squad[to.squad.indexOf(rival)] = { ...star, jersey: rival.jersey };
    out.push({ id: 'fichaje', variant: Math.floor(rng() * 12), date: { ...st.date }, clubId: to.id, otherId: from.id, score: [0, 0], who: star.name, n: 0 });
  }
  push(st, out);
}
