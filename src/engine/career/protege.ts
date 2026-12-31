import { BONDS } from '../../config/bonds.ts';
import type { CareerState, Club, Position, Protege } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { streamRng } from '../core/rng.ts';
import { ageAt } from '../core/calendar.ts';
import { memoryOf, note } from './memory.ts';
import { currentSlot, isNational, nextUserFixture } from './schedule.ts';
import { NEMESIS_ID } from './story.ts';
import { clubOf, inLeague, isMinor, makeSquadPlayer, pick } from './world.ts';

const P = BONDS.protege;
const dice = (st: CareerState, salt: number) => streamRng(st.seed, 'drama', 820_000 + st.season.year * 31 + (st.protege?.advice ?? 0) * 7 + salt);
const POSITIONS: Position[] = ['DC', 'EI', 'MC', 'ED', 'MCO', 'DFC', 'MCD'];
/** Lo que se cuenta: cantera → situaciones que faltan → debut. */
export interface Call { id: string; who: string; vars: Record<string, string> }

/** ¿Ya tienes edad y sitio para que un chaval te busque? */
function ready(st: CareerState): boolean {
  const c = clubOf(st, st.player.clubId);
  return ageAt(st.player.birth, st.date) >= P.from && c.tier !== 5 && !isMinor(c) && st.player.career.appearances >= P.matches;
}
function meet(st: CareerState): Protege {
  const c = clubOf(st, st.player.clubId);
  const rng = dice(st, 1);
  const words = st.clubs.filter((x) => x.competitionId === c.competitionId).flatMap((x) => x.squad).map((q) => q.name.split(' ')).filter((w) => w.length > 1);
  const position = pick(rng, POSITIONS);
  const q = makeSquadPlayer(`juvenil-${st.season.year}`, position, 58 + rng() * 5, P.age, st.date.year, 30, { firstNames: words.map((w) => w[0]!), lastNames: words.map((w) => w.slice(1).join(' ')) }, rng);
  return {
    id: q.id, name: q.name, look: { skin: Math.floor(rng() * 6), hair: Math.floor(rng() * 7), hairColor: Math.floor(rng() * 6) }, position, age: P.age, ovr: q.ovr, potential: Math.round(P.potential[0] + rng() * (P.potential[1] - P.potential[0])),
    bond: P.bond, growth: 0, advice: 0, nextAt: memoryOf(st).turn + P.every, clubId: c.id, state: 'cantera', seen: [],
  };
}
/** Tras cada partido: ¿pasa algo con tu juvenil? */
export function callProtege(st: CareerState): void {
  if (st.pendingDecision) return;
  const slot = currentSlot(st);
  const f = slot && !isNational(slot) ? nextUserFixture(st) : undefined;
  const c = protegeCall(st, f ? (f.home === st.player.clubId ? f.away : f.home) : null);
  if (c) { st.pendingDecision = { eventId: c.id, who: c.who, vars: c.vars }; st.dramaCooldown = Math.max(st.dramaCooldown, 1); }
}
/** `next`: rival de la próxima fecha. */
export function protegeCall(st: CareerState, next: string | null): Call | null {
  const { turn } = memoryOf(st);
  const p = st.protege;
  if (!p) {
    if (!ready(st) || dice(st, turn)() > P.chance) return null;
    st.protege = meet(st);
    return call(st, 'juvenil-conoce');
  }
  if (p.pending) { const id = p.pending; delete p.pending; return call(st, id); }
  if (p.state === 'cantera') {
    if (turn < p.nextAt) return null;
    const left = P.daily.filter((id) => !p.seen.includes(id));
    if (!left.length) return null;
    const id = pick(dice(st, 5), left);
    p.seen.push(id);
    p.nextAt = turn + P.every;
    return call(st, id);
  }
  if (p.state !== 'contigo' && p.state !== 'retirado' && next === p.clubId && p.faced !== st.season.year && p.clubId !== st.player.clubId) { p.faced = st.season.year; return call(st, 'juvenil-enfrente'); }
  return null;
}
const NAMES: Partial<Record<Position, string>> = { DC: 'delantero', EI: 'extremo izquierdo', ED: 'extremo derecho', MC: 'mediocentro', MCO: 'mediapunta', MCD: 'pivote', DFC: 'central' };
const call = (st: CareerState, id: string): Call => { const p = st.protege!; return { id, who: p.name, vars: { age: String(p.age), pos: NAMES[p.position] ?? 'futbolista', other: clubOf(st, p.clubId).identity.name } }; };

/** Tu consejo cala: crece y confía, o no. */
export function advise(st: CareerState, by: { grow: number; bond: number }): void {
  const p = st.protege;
  if (!p) return;
  p.advice++;
  p.growth += by.grow;
  p.bond = clamp(p.bond + by.bond, 0, 100);
}
/** Entra en una plantilla en el sitio del más flojo de su puesto. */
function join(st: CareerState, p: Protege, club: Club): void {
  const free = club.squad.filter((q) => q.id !== NEMESIS_ID);
  const same = free.filter((q) => q.position === p.position);
  const out = (same.length ? same : free.filter((q) => q.position !== 'POR')).reduce((a, b) => (b.ovr < a.ovr ? b : a));
  club.squad[club.squad.indexOf(out)] = { id: p.id, name: p.name, look: p.look, birth: { year: st.date.year - p.age, week: 1 }, position: p.position, jersey: out.jersey, ovr: p.ovr, potential: p.potential };
  p.clubId = club.id;
}
/** En verano crece; a los 18 debuta contigo, con tu rival o por su cuenta. */
export function growProtege(st: CareerState): string | null {
  const p = st.protege;
  if (!p || p.state === 'retirado') return null;
  p.age++;
  if (p.state !== 'cantera') {
    const home = st.clubs.find((c) => inLeague(c) && c.squad.some((q) => q.id === p.id));
    const q = home?.squad.find((x) => x.id === p.id);
    if (!home || !q) { p.state = 'retirado'; note(st, `${p.name}, a quien aconsejaste de chaval, cuelga las botas.`); return null; }
    // Lo que aprendió contigo le sigue sirviendo sus primeros años.
    if (p.age <= P.learnsUntil) q.ovr = clamp(Math.round(Math.max(q.ovr, p.ovr) + (p.potential - q.ovr) * P.pro), 50, p.potential);
    p.ovr = q.ovr;
    if (p.state !== 'rival' && home.id !== p.clubId) p.state = home.id === st.player.clubId ? 'contigo' : 'lejos';
    p.clubId = home.id;
    if (p.state === 'contigo' && home.id !== st.player.clubId) p.state = 'lejos';
    if (p.ovr >= P.star && !p.seen.includes('juvenil-figura') && p.bond >= P.loyal) { p.seen.push('juvenil-figura'); p.pending = 'juvenil-figura'; }
    return null;
  }
  p.potential = clamp(p.potential + Math.round(p.growth * P.ceiling), 60, 96);
  p.ovr = clamp(Math.round(p.ovr + P.grow + p.growth * P.perAdvice), 50, p.potential);
  p.growth = 0;
  if (p.age < P.debut) return `🌱 ${p.name}, tu juvenil, cierra el curso con ${p.ovr} de media.`;
  const rival = st.story?.nemesis;
  const mine = clubOf(st, st.player.clubId);
  const loyal = p.bond >= P.loyal;
  const there = rival && !rival.retired && rival.clubId !== mine.id && clubOf(st, rival.clubId).tier !== 5 && !isMinor(clubOf(st, rival.clubId));
  const to = !loyal && rival && there ? clubOf(st, rival.clubId) : loyal && mine.id === p.clubId ? mine : clubOf(st, p.clubId);
  p.state = to === mine ? 'contigo' : !loyal && to.id === rival?.clubId ? 'rival' : 'lejos';
  join(st, p, to);
  p.pending = p.state === 'contigo' ? 'juvenil-debut' : p.state === 'rival' ? 'juvenil-rival' : 'juvenil-lejos';
  const text = p.state === 'contigo' ? `${p.name}, tu juvenil, sube al primer equipo contigo.` : p.state === 'rival' ? `${p.name} no se sintió escuchado y se va al ${to.identity.name}, con tu rival.` : `${p.name}, tu juvenil, debuta con el ${to.identity.name}.`;
  note(st, text);
  return `🌱 ${text}`;
}
