import { ACADEMY as A, RESERVE, RESERVE_NAMES, RESERVES, type Reserve } from '../../config/academy.ts';
import type { CareerState, Club, TransferOffer } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { streamRng, type Rng } from '../core/rng.ts';
import { memoryOf } from './memory.ts';
import { clubOf, inLeague, isMinor, pick, userOvr, youthSquad } from './world.ts';

/** Liga de los filiales que ya no juegan: se quedan solo para que tu historial los recuerde. */
export const ARCHIVE = 'archivo';
export const filialId = (parentId: string): string => `${parentId}-filial`;
/** El club cuyo filial es el tuyo, o null si no estás en ninguno. */
export function parentOf(st: CareerState): Club | null {
  const { parentId } = clubOf(st, st.player.clubId);
  return parentId ? clubOf(st, parentId) : null;
}
/** ¿Cuánto te falta para el primer equipo? Con 0 o menos, te suben. */
export function missing(st: CareerState): number {
  const parent = parentOf(st);
  if (!parent) return 0;
  const { player: p } = st;
  return Math.max(0, Math.ceil(parent.ovr - A.gap - userOvr(st) - (p.relationships.coach - 50) / A.coach - p.form * A.form));
}

const levelOf = (parent: Club): number => Math.round(clamp(A.level.base + (parent.ovr - A.level.from) * A.level.per, 52, A.level.max));

const PATTERNS: Record<string, Club['identity']['pattern']> = { l: 'liso', r: 'rayas', f: 'franja', m: 'mitades' };

/** Los clubes con filial en tu liga: el tuyo y, según el país, tres más o los diez. */
function parentsIn(st: CareerState, parent: Club, style: Reserve): Club[] {
  // En una liga de veinte, los diez filiales de clubes más parecidos al tuyo.
  if (!style.clubs) return [parent, ...st.clubs.filter((c) => c !== parent && c.competitionId === parent.competitionId).sort((a, b) => Math.abs(a.ovr - parent.ovr) - Math.abs(b.ovr - parent.ovr) || a.id.localeCompare(b.id)).slice(0, A.size - 1)];
  const order = (c: Club) => { const i = style.with!.indexOf(c.id); return i < 0 ? 99 : i; };
  const others = st.clubs.filter((c) => c !== parent && c.tier !== 5 && inLeague(c) && !isMinor(c) && c.identity.country === parent.identity.country)
    .sort((a, b) => order(a) - order(b) || b.ovr - a.ovr);
  return [parent, ...others.slice(0, A.size - 1 - style.clubs.length)];
}

/** Crea (o recupera) la liga donde juega el filial de este club. */
export function openAcademy(st: CareerState, parent: Club): Club {
  const country = parent.identity.country;
  const style = RESERVES[country] ?? RESERVE;
  const league = `filial-${country.toLowerCase()}`;
  const words = st.clubs.filter((c) => c.competitionId === parent.competitionId).flatMap((c) => c.squad).map((q) => q.name.split(' ')).filter((w) => w.length > 1);
  const names = { firstNames: words.map((w) => w[0]!), lastNames: words.map((w) => w.slice(1).join(' ')) };
  for (const c of st.clubs) if (c.competitionId === league) c.competitionId = ARCHIVE;
  const enter = (id: string, make: (rng: Rng) => Omit<Club, 'id' | 'competitionId' | 'tier' | 'coachName'>): void => {
    const old = st.clubs.find((c) => c.id === id);
    if (old) { old.competitionId = league; return; }
    const rng = streamRng(st.seed, 'career', 900_000 + st.clubs.length);
    st.clubs.push({ ...make(rng), id, competitionId: league, tier: 4, coachName: `${pick(rng, names.firstNames)} ${pick(rng, names.lastNames)}` });
  };
  for (const club of parentsIn(st, parent, style)) {
    const level = levelOf(club);
    const id = filialId(club.id);
    enter(id, (rng) => ({
      parentId: club.id, ovr: level, baseOvr: level, reputation: 10, formation: club.formation, mentality: club.mentality,
      identity: { ...club.identity, name: RESERVE_NAMES[club.id] ?? style.name.replace('~', club.identity.name) },
      squad: youthSquad(id, level, [17, 20], st.date.year, names, rng),
    }));
  }
  for (const [i, row] of (style.clubs ?? []).entries()) {
    const parts = row.split(' ');
    const [shortName, a, b, pattern, ovr] = parts.splice(-5) as [string, string, string, string, string];
    const id = `${league}-${i}`;
    enter(id, (rng) => ({
      lower: true, ovr: Number(ovr), baseOvr: Number(ovr), reputation: 10, formation: parent.formation, mentality: 'equilibrada',
      identity: { name: parts.join(' '), shortName, country, primaryColor: `#${a}`, secondaryColor: `#${b}`, pattern: PATTERNS[pattern]! },
      squad: youthSquad(id, Number(ovr), [18, 33], st.date.year, names, rng),
    }));
  }
  return clubOf(st, filialId(parent.id));
}

/** Al empezar curso: si sigues en el filial, se rehace su liga; si no, se archiva y tu amigo sube contigo. */
export function closeAcademy(st: CareerState): void {
  const parent = parentOf(st);
  if (parent) { openAcademy(st, parent); return; }
  const friend = memoryOf(st).friend;
  for (const c of st.clubs) {
    if (!isMinor(c) || c.competitionId === ARCHIVE) continue;
    c.competitionId = ARCHIVE;
    if (!c.parentId) continue;
    const i = friend ? c.squad.findIndex((q) => q.id === friend.id) : -1;
    if (i < 0 || !friend) continue;
    const pal = c.squad[i]!;
    const up = clubOf(st, c.parentId);
    const same = up.squad.filter((q) => q.position === pal.position && q.id !== 'nemesis');
    const out = (same.length ? same : up.squad.filter((q) => q.position !== 'POR' && q.id !== 'nemesis')).reduce((a, b) => (b.ovr < a.ovr ? b : a));
    up.squad[up.squad.indexOf(out)] = { ...pal, jersey: out.jersey };
    c.squad[i] = { ...out, id: `${c.id}-${i}-x`, jersey: pal.jersey };
    friend.clubId = up.id;
  }
}

/** Con 16 o 17 años, clubes mejores que tú te quieren en su filial. Son una opción más: puedes firmar con uno pequeño y jugar ya con los mayores. */
export function academyClubs(st: CareerState, near: Club[], age: number, rng: Rng): Club[] {
  const ovr = userOvr(st);
  if (age < A.ages[0] || age > A.ages[1] || ovr < A.minOvr) return [];
  const size = new Map<string, number>();
  for (const c of st.clubs) size.set(c.competitionId, (size.get(c.competitionId) ?? 0) + 1);
  const star = st.player.potential >= A.star;
  // Solo en países con cantera de verdad: a nadie le apetece el filial de un club de una liga menor.
  const list = near.filter((c) => A.countries.includes(c.identity.country) && size.get(c.competitionId)! >= A.size && c.ovr >= ovr + A.above[0] && (star || c.ovr <= ovr + A.above[1]));
  const out = new Set<Club>();
  for (let n = rng() < A.second ? 2 : 1; list.length && n > 0; n--) out.add(pick(rng, list));
  return [...out];
}

/** Papel que tendrías en el filial. */
export const academyGap = (st: CareerState, parent: Club): number => userOvr(st) - levelOf(parent);
export const isAcademy = (o: Pick<TransferOffer, 'type'>): boolean => o.type === 'cantera';
