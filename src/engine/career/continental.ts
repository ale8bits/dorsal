import { hasCup } from '../../config/academy.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, Fixture, Slot, SlotKind, StandingRow } from '../../types/index.ts';
import { type Rng, streamRng } from '../core/rng.ts';
import { leagueRounds } from './calendar.ts';
import { libertadoresSpots } from './libertadores.ts';
import { groupTable, grouped } from './national.ts';
import { bracket, CONTINENTAL, knockout, roundRobin, shuffled } from './schedule.ts';
import { clubOf, draw, inLeague, isNationId } from './world.ts';

const S = BALANCE_CONFIG.season;
const C = BALANCE_CONFIG.continental;
/** Nombre del «grupo» único de la fase de liga europea. */
export const PHASE = 'Liga';

/** Fase de liga: una sola tabla y seis rivales distintos, evitando cruces del mismo país siempre que se pueda. */
export function leaguePhase(rng: Rng, id: string, teams: readonly string[], land: (id: string) => string): Fixture[] {
  let ring = shuffled(rng, teams);
  const build = (ids: string[]) => roundRobin(id, ids).filter((f) => f.round <= C.rounds);
  const clashes = (list: Fixture[]) => list.reduce((n, f) => n + (land(f.home) === land(f.away) ? 1 : 0), 0);
  let best = build(ring);
  let cost = clashes(best);
  for (let i = 0; i < C.tries && cost > 0; i++) {
    const next = [...ring];
    const [a, b] = [Math.floor(rng() * next.length), Math.floor(rng() * next.length)];
    [next[a], next[b]] = [next[b]!, next[a]!];
    const list = build(next);
    const now = clashes(list);
    if (now <= cost) { ring = next; best = list; cost = now; }
  }
  return best.map((f) => ({ ...f, group: PHASE }));
}

/** Grupos de cuatro a doble vuelta, con un club de cada nivel. */
function fourGroups(rng: Rng, st: CareerState, id: string, teams: readonly string[]): Fixture[] {
  const count = teams.length / 4;
  const ranked = [...teams].sort((a, b) => clubOf(st, b).ovr - clubOf(st, a).ovr || a.localeCompare(b));
  const groups: string[][] = Array.from({ length: count }, () => []);
  for (let pot = 0; pot < 4; pot++) shuffled(rng, ranked.slice(pot * count, (pot + 1) * count)).forEach((t, i) => groups[i]!.push(t));
  return groups.flatMap((ids, i) => grouped(id, 'ABCDEFGH'[i]!, shuffled(rng, ids), false));
}

export function openSeason(st: CareerState): void {
  const rng = draw(st, 'career');
  // Otro orden de rivales cada curso y en cada carrera.
  const order = streamRng(st.seed, 'career', 700_000 + st.date.year);
  const own = clubOf(st, st.player.clubId).competitionId;
  const leagues = [...new Set(st.clubs.filter(inLeague).map((c) => c.competitionId))];
  const rounds = S.calendar.filter((k) => k === 'L').length;
  const fixtures = leagues.flatMap((id) => leagueRounds(order, id, st.clubs.filter((c) => c.competitionId === id).map((c) => c.id))).filter((f) => f.round <= rounds);
  const cup = !hasCup(own) ? [] : st.clubs.filter((c) => c.competitionId === own).sort((a, b) => b.ovr - a.ovr || a.id.localeCompare(b.id)).map((c) => c.id).slice(0, 8);
  if (cup.length && !cup.includes(st.player.clubId)) cup[7] = st.player.clubId;
  fixtures.push(...knockout('copa', 1, shuffled(rng, cup)));
  // La primera vez, y en partidas antiguas, los puestos salen del nivel.
  st.libertadores ??= libertadoresSpots(st, (id) => st.clubs.filter((c) => c.competitionId === id).sort((a, b) => b.ovr - a.ovr).map((c) => c.id));
  const land = (id: string) => clubOf(st, id).identity.country;
  for (const [id, teams] of [['europa', st.european], ['uel', st.europeMinor?.uel ?? []], ['uecl', st.europeMinor?.uecl ?? []]] as const) if (teams.length >= C.least && teams.length % 2 === 0) fixtures.push(...leaguePhase(rng, id, teams, land));
  if (st.libertadores.length === 32 || st.libertadores.length === 16) fixtures.push(...fourGroups(rng, st, 'libertadores', st.libertadores));
  const count: Record<string, number> = {};
  // Los años de torneo hay fechas de clasificación entre medias.
  const calendar: SlotKind[] = S.calendar.flatMap((kind, i): SlotKind[] => (((st.date.year + 1) % 2 === 0 || isNationId(st.manager?.clubId)) && BALANCE_CONFIG.national.qualifyingAfter.includes(i) ? [kind as SlotKind, 'Q'] : [kind as SlotKind]));
  const slots = calendar.map((kind): Slot => ({ kind, round: (count[kind] = (count[kind] ?? 0) + 1) }));
  st.season = { year: st.date.year, slots, cursor: 0, fixtures, actionsLeft: BALANCE_CONFIG.energy.actionsPerWeek, renegotiated: false, teamMatches: 0 };
}

/** Tabla de la fase de liga, o del grupo de `clubId` en la Libertadores. `[]` si ese torneo no tiene fase previa este curso. */
export function phaseTable(st: CareerState, competitionId: string, clubId: string | null): StandingRow[] {
  const group = st.season.fixtures.find((f) => f.competitionId === competitionId && f.group && (clubId === null || f.home === clubId || f.away === clubId))?.group;
  return group ? groupTable(st, competitionId, group) : [];
}
/** Hasta qué puesto se pasa directo y hasta cuál por el play-off. */
export function phaseCuts(competitionId: string, teams: number): { through: number; playoff: number } {
  if (competitionId === 'libertadores') return { through: 2, playoff: 2 };
  return teams >= 32 ? { through: 8, playoff: 24 } : teams >= 20 ? { through: 16, playoff: 16 } : { through: 8, playoff: 8 };
}

/** Tras la sexta fecha se cierra la fase y salen las eliminatorias. Devuelve quién sigue vivo. */
export function closePhase(st: CareerState, slot: Slot): string[] {
  if (slot.kind !== 'E' || slot.round !== C.rounds) return [];
  const alive: string[] = [];
  for (const id of CONTINENTAL) {
    const groups = [...new Set(st.season.fixtures.filter((f) => f.competitionId === id && f.group).map((f) => f.group!))].sort();
    if (!groups.length) continue;
    const tables = groups.map((g) => groupTable(st, id, g).map((r) => r.clubId));
    if (id === 'libertadores') {
      const pairs = tables.flatMap((_, i) => (i % 2 ? [] : [tables[i]![0]!, tables[i + 1]![1]!]));
      const back = tables.flatMap((_, i) => (i % 2 ? [] : [tables[i + 1]![0]!, tables[i]![1]!]));
      const next = [...pairs, ...back];
      st.season.fixtures.push(...knockout(id, next.length === 16 ? C.last16 : C.last16 + 1, next));
      alive.push(...next);
      continue;
    }
    const table = tables[0]!;
    const { through, playoff } = phaseCuts(id, table.length);
    if (playoff > through) {
      (st.season.seeds ??= {})[id] = table.slice(0, through);
      const rest = table.slice(through, playoff);
      st.season.fixtures.push(...knockout(id, C.rounds + 1, rest.slice(0, rest.length / 2).flatMap((t, i) => [t, rest[rest.length - 1 - i]!])));
    } else st.season.fixtures.push(...knockout(id, through === 16 ? C.last16 : C.last16 + 1, bracket(table.slice(0, through))));
    alive.push(...table.slice(0, playoff));
  }
  return alive;
}
