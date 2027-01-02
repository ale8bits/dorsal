import type { CareerState, Club, SquadPlayer } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { lookOf } from './faces.ts';
import { inLeague, isMinor, isNationId } from './world.ts';

const keyOf = (q: SquadPlayer): string => `${q.name}/${q.birth.year}`;
/** Los de los clubes, por nombre y año: en la selección son la misma persona. */
function clubMen(clubs: readonly Club[]): Map<string, SquadPlayer> {
  const men = new Map<string, SquadPlayer>();
  for (const c of clubs) if (!isNationId(c.id)) for (const q of c.squad) men.set(keyOf(q), q);
  return men;
}
/** Quiénes de las selecciones juegan ahora en algún club del juego. */
export function capped(clubs: readonly Club[]): Set<string> {
  const men = clubMen(clubs);
  return new Set(clubs.filter((c) => isNationId(c.id)).flatMap((c) => c.squad.filter((q) => men.has(keyOf(q))).map((q) => q.id)));
}
/** Un inventado para llenar la lista, no alguien que traía su selección. */
const made = (q: SquadPlayer): boolean => /-\d{4}$/.test(q.id);

/**
 * Cada seleccionado es el mismo que en su club: nivel, edad y cara. Los que lo dejan ceden su sitio
 * al mejor de su país en ese puesto, y quien viene pisando fuerte se gana la convocatoria.
 * `before`: los que tenían club antes de cumplir años.
 */
export function syncNations(clubs: readonly Club[], year: number, before: ReadonlySet<string> = new Set()): void {
  const men = clubMen(clubs);
  const pool = new Map<string, SquadPlayer[]>();
  for (const c of clubs) {
    if (!inLeague(c) || isMinor(c) || c.tier === 5) continue;
    for (const q of c.squad) if (q.nation) { const k = `${q.nation}/${q.position}`; pool.set(k, [...(pool.get(k) ?? []), q]); }
  }
  for (const list of pool.values()) list.sort((a, b) => b.ovr - a.ovr);
  for (const team of clubs) {
    if (!isNationId(team.id)) continue;
    const here = new Set(team.squad.map(keyOf));
    const best = (q: SquadPlayer, least: number): SquadPlayer | undefined => pool.get(`${team.id.slice(4)}/${q.position}`)?.find((m) => m.ovr >= least && !here.has(keyOf(m)));
    const wear = (m: SquadPlayer, q: SquadPlayer): SquadPlayer => {
      here.add(keyOf(m));
      return { ...m, id: `${team.id}-${q.jersey - 1}-${year}`, jersey: q.jersey, look: m.look ?? lookOf(m.id) };
    };
    team.squad = team.squad.map((q) => {
      const twin = men.get(keyOf(q));
      if (twin) return { ...q, ovr: twin.ovr, potential: twin.potential, look: twin.look ?? lookOf(twin.id) };
      const heir = before.has(q.id) ? best(q, team.baseOvr - 8) : made(q) ? best(q, q.ovr - 3) : undefined;
      return heir ? wear(heir, q) : q;
    });
    // El más flojo de cada puesto le deja el sitio a quien ya es claramente mejor.
    for (const position of new Set(team.squad.map((q) => q.position))) {
      const last = team.squad.filter((q) => q.position === position).sort((a, b) => a.ovr - b.ovr)[0]!;
      const next = best(last, last.ovr + 2);
      if (next) team.squad[team.squad.indexOf(last)] = wear(next, last);
    }
  }
}
/** El nivel de un equipo es el de sus trece mejores. */
export function rate(club: Club): void {
  const best = club.squad.map((q) => q.ovr).sort((a, b) => b - a).slice(0, 13);
  club.ovr = Math.round(best.reduce((a, b) => a + b, 0) / best.length);
  club.reputation = clamp((club.ovr - 52) * 2.5, 0, 100);
}
