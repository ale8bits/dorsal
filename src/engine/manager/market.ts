import { MANAGER } from '../../config/manager.ts';
import type { CareerState, Club, Coach, DtStyle, PlayStyle } from '../../types/index.ts';
import type { Rng } from '../core/rng.ts';
import { styleOf } from '../career/squads.ts';
import { clubOf, pick } from '../career/world.ts';
import { benches, dt, expected, imprint, nameOf, note, pct } from './core.ts';
import { tell } from './social.ts';

const K = MANAGER.market;
const STYLES = Object.keys(MANAGER.styles) as DtStyle[];
const FROM: Record<PlayStyle, DtStyle | null> = { presion: 'gegen', posesion: 'tiki', contra: 'contra', cierre: 'autobus', bandas: 'bandas', directo: 'bandas', equilibrio: null };
/** La escuela de un club: a qué está acostumbrada su gente. */
export function schoolOf(club: Club): DtStyle {
  const h = [...club.id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);
  return FROM[styleOf(club)] ?? STYLES[h % STYLES.length]!;
}
const spread = (rng: Rng, [lo, hi]: readonly [number, number]): number => Math.round(lo + rng() * (hi - lo));
/** Nombre nuevo, hecho con los de la gente del fútbol de esta partida. */
function newName(st: CareerState, rng: Rng, taken: Set<string>): { name: string; nation: string } {
  const list = benches(st);
  for (let i = 0; i < 12; i++) {
    const club = pick(rng, list);
    const name = `${pick(rng, club.squad).name.split(' ')[0]} ${pick(rng, club.squad).name.split(' ').at(-1)}`;
    if (!taken.has(name)) { taken.add(name); return { name, nation: club.identity.country }; }
  }
  return { name: `${pick(rng, pick(rng, list).squad).name} Jr.`, nation: 'ES' };
}

/** El mundo de los banquillos al empezar: quien ya está en cada club y los que buscan equipo. */
export function seedCoaches(st: CareerState, rng: Rng): void {
  const m = dt(st);
  const taken = new Set<string>();
  const coaches: Coach[] = benches(st).map((club, i) => {
    taken.add(club.coachName);
    return { id: `dt-${i}`, name: club.coachName, nation: club.identity.country, style: schoolOf(club), fame: Math.round(pct(club.reputation + (rng() - 0.5) * 16)), clubId: club.id, security: Math.round(pct(spread(rng, K.start) + (club.now?.mood ?? 0) * K.now)), since: -Math.floor(rng() * 60) };
  });
  for (let i = 0; i < K.free; i++) coaches.push({ id: `dt-l${i}`, ...newName(st, rng, taken), style: pick(rng, STYLES), fame: spread(rng, K.freeFame), clubId: null, security: 50, since: 0 });
  m.coaches = coaches;
}
export const coachOf = (st: CareerState, clubId: string): Coach | undefined => dt(st).coaches.find((c) => c.clubId === clubId);

/** Un banquillo se queda vacío: el segundo se hace cargo mientras el club decide. */
export function vacate(st: CareerState, club: Club, rng: Rng): Coach {
  const m = dt(st);
  const taken = new Set(m.coaches.map((c) => c.name));
  for (const c of m.coaches) if (c.clubId === club.id) Object.assign(c, { clubId: null, security: 50, since: m.clock });
  // Los libres más olvidados dejan sitio: la lista no crece sin fin.
  const idle = m.coaches.filter((c) => c.clubId === null).sort((a, b) => a.fame - b.fame);
  if (idle.length > K.free + 6) m.coaches.splice(m.coaches.indexOf(idle[0]!), 1);
  const interim: Coach = { id: `dt-${m.clock}-${club.id}`, ...newName(st, rng, taken), nation: club.identity.country, style: schoolOf(club), fame: Math.round(pct(club.reputation - 22)), clubId: club.id, security: 50, since: m.clock, interim: true };
  m.coaches.push(interim);
  club.coachName = interim.name;
  if (!m.openings.some((o) => o.clubId === club.id)) m.openings.push({ clubId: club.id, left: spread(rng, K.decide) });
  return interim;
}

/** Cuánto le gusta a un club un entrenador, con los criterios que manejan las directivas. */
export function appeal(st: CareerState, club: Club, c: Coach): number {
  const s = K.score;
  const school = schoolOf(club);
  let score = 60 - Math.abs(c.fame - club.reputation) * s.fame * (c.fame > club.reputation ? 0.7 : 1);
  score += c.style === school ? s.style : -(K.open[school] ?? s.style / 2);
  if (c.nation === club.identity.country) score += s.nation;
  if (c.clubId === null) return score;
  const now = clubOf(st, c.clubId);
  // Con trabajo solo se mueve hacia arriba, y cuesta sacar a quien está seguro o acaba de llegar.
  if (now.reputation >= club.reputation - 2) return -99;
  return score - s.employed - Math.max(0, c.security - 50) * s.safe - (dt(st).clock - c.since < 12 ? s.newcomer : 0);
}

/** El club firma a alguien. Si estaba en otro equipo, allí queda otra vacante. */
function hire(st: CareerState, club: Club, rng: Rng): void {
  const m = dt(st);
  const interim = coachOf(st, club.id);
  const best = m.coaches.filter((c) => c !== interim && c.clubId !== club.id).map((c) => ({ c, score: appeal(st, club, c) + rng() * 10 })).reduce((a, b) => (b.score > a.score ? b : a));
  if (best.score < 30 && interim) {
    delete interim.interim;
    imprint(club, interim);
    note(st, 'dt-interino', { who: interim.name, club: club.identity.name });
    return;
  }
  const { c } = best;
  const from = c.clubId === null ? null : clubOf(st, c.clubId);
  if (interim) m.coaches.splice(m.coaches.indexOf(interim), 1);
  Object.assign(c, { clubId: null });
  if (from) vacate(st, from, rng);
  Object.assign(c, { clubId: club.id, security: spread(rng, K.start), since: m.clock });
  imprint(club, c);
  tell(st, 'banquillo', club.id, { who: c.name, club: club.identity.name });
  if (from) note(st, 'dt-robado', { who: c.name, club: club.identity.name, from: from.identity.name });
  else note(st, 'dt-nuevo', { who: c.name, club: club.identity.name, style: c.style });
}

/** Tras cada fecha: sube o baja la seguridad de cada uno, caen los que peor van y los clubes deciden. */
export function turnMarket(st: CareerState, rng: Rng): void {
  const m = dt(st);
  const slot = st.season.slots[st.season.cursor - 1];
  const by = new Map(m.coaches.filter((c) => c.clubId !== null).map((c) => [c.clubId!, c]));
  if (slot?.kind === 'L') {
    for (const f of st.season.fixtures) {
      if (f.round !== slot.round || !f.score) continue;
      const [h, a] = [by.get(f.home), by.get(f.away)];
      if (!h && !a) continue;
      const [home, away] = [clubOf(st, f.home), clubOf(st, f.away)];
      if (home.competitionId !== f.competitionId) continue;
      const got = f.score[0] === f.score[1] ? 0.5 : f.score[0] > f.score[1] ? 1 : 0;
      const by1 = (got - expected(home.ovr, away.ovr, true)) * K.match;
      if (h) h.security = pct(h.security + by1);
      if (a) a.security = pct(a.security - by1);
    }
    const doomed = [...by.values()].filter((c) => !c.interim && c.security < K.sackBelow && m.clock - c.since >= K.tenure && c.clubId !== m.clubId).sort((a, b) => a.security - b.security);
    let out = 0;
    for (const c of doomed) {
      if (out === K.perRound) break;
      if (rng() > K.sackChance) continue;
      out++;
      const club = clubOf(st, c.clubId!);
      c.fame = Math.round(pct(c.fame - 6));
      vacate(st, club, rng);
      note(st, 'dt-fuera', { who: c.name, club: club.identity.name });
    }
  }
  for (const o of m.openings) o.left--;
  const due = m.openings.filter((o) => o.left <= 0);
  m.openings = m.openings.filter((o) => o.left > 0);
  for (const o of due) hire(st, clubOf(st, o.clubId), rng);
}
/** Verano: el prestigio sigue a los resultados y alguno se despide tras muchos años. */
export function summerMarket(st: CareerState, place: (c: Club) => { position: number; teams: number }, rng: Rng): void {
  const m = dt(st);
  for (const c of [...m.coaches]) {
    if (c.clubId === null || c.clubId === m.clubId) continue;
    const club = clubOf(st, c.clubId);
    const { position, teams } = place(club);
    c.fame = Math.round(pct(c.fame + (club.reputation - c.fame) * 0.12 + (0.5 - (position - 1) / Math.max(1, teams - 1)) * 6));
    c.security = Math.round(pct(c.security + (60 - c.security) * 0.4));
    if (!c.interim && m.clock - c.since > K.leaveAfter && rng() < K.leave) { vacate(st, club, rng); note(st, 'dt-se-va', { who: c.name, club: nameOf(st, club.id) }); }
  }
}
