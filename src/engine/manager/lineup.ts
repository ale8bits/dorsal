import { TEAM } from '../../config/team.ts';
import type { CareerState, Club, ManagerState, Mentality, PlayStyle, Position, Shape, SheetPlayer, SquadPlayer, TeamSheet, Tweak } from '../../types/index.ts';
import { attributesForOverall } from '../career/rating.ts';
import { archetypeOf, lookOf, misfit } from '../career/squads.ts';
import { clamp } from '../core/math.ts';
import { FORMATIONS } from '../match/formations.ts';

const S = TEAM.shape;
const E = TEAM.edge;
export const freshShape = (): Shape => ({ energy: S.start.energy, morale: S.start.morale, form: 0, yellows: 0, idle: 0, apps: 0, goals: 0, assists: 0, ratings: 0 });
export const levelOfStaff = (m: ManagerState, role: ManagerState['staff'][number]['role']): number => m.staff.find((x) => x.role === role)?.level ?? 0;
export const shapeOf = (m: ManagerState, id: string): Shape => m.shape[id] ?? freshShape();
export const fit = (s: Shape): boolean => !s.out && !s.ban;

/** Nivel de hoy: el suyo, corregido por forma, ánimo y cansancio. */
export function today(m: ManagerState, q: SquadPlayer): number {
  const s = shapeOf(m, q.id);
  return q.ovr + s.form * S.form + (s.morale - S.morale.mid) * S.morale.by - Math.max(0, S.tired.from - s.energy) * S.tired.by + (q.position === 'POR' ? levelOfStaff(m, 'porteros') * TEAM.staff.keeper : 0);
}
/** Los once, puesto a puesto. Sin gente sana suficiente, juega quien haya. */
export function pickEleven(m: ManagerState, club: Club, ideal = false): SquadPlayer[] {
  const slots = FORMATIONS[ideal ? club.formation : m.plan.formation];
  const healthy = club.squad.filter((q) => ideal || fit(shapeOf(m, q.id)));
  const free = healthy.length >= slots.length ? [...healthy] : [...healthy, ...club.squad.filter((q) => !healthy.includes(q)).sort((a, b) => (shapeOf(m, a.id).out?.left ?? 0) - (shapeOf(m, b.id).out?.left ?? 0)).slice(0, slots.length - healthy.length)];
  const out: (SquadPlayer | undefined)[] = slots.map(() => undefined);
  const take = (i: number, q: SquadPlayer) => { out[i] = q; free.splice(free.indexOf(q), 1); };
  if (!ideal && !m.plan.auto) m.plan.eleven.forEach((id, i) => { const q = i < slots.length ? free.find((x) => x.id === id) : undefined; if (q) take(i, q); });
  const worth = (q: SquadPlayer, at: Position) => { const off = misfit(q.position, at); return (ideal ? q.ovr : today(m, q)) - off + (!ideal && m.plan.auto && off <= 4 && m.picks.includes(q.id) ? 60 : 0); };
  slots.forEach((slot, i) => { if (!out[i]) take(i, free.reduce((a, b) => (worth(b, slot.position) > worth(a, slot.position) ? b : a))); });
  return out as SquadPlayer[];
}
export const tweakOf = (m: ManagerState): Tweak => {
  const sum: Tweak = {};
  for (const [id, v] of Object.entries(m.plan.dials) as [keyof typeof TEAM.dials, 0 | 1 | 2][]) for (const [k, n] of Object.entries(TEAM.dials[id][v]) as [keyof Tweak, number][]) sum[k] = (sum[k] ?? 0) + n;
  return sum;
};
/** Quien manda y quien tira: los que elegiste, si están en el campo. */
export function takersOf(m: ManagerState, eleven: readonly SquadPlayer[]): Record<'captain' | 'penalty' | 'freeKick', string> {
  const field = eleven.filter((q) => q.position !== 'POR');
  const best = (score: (q: SquadPlayer) => number) => [...(field.length ? field : eleven)].sort((a, b) => score(b) - score(a))[0]!.id;
  const chosen = (id: string | null) => (id && eleven.some((q) => q.id === id) ? id : null);
  const kick = (q: SquadPlayer) => { const k = attributesForOverall(archetypeOf(q.position), q.ovr); return k.setPieces + k.finishing; };
  const { captain, penalty, freeKick } = m.plan.takers;
  return { captain: chosen(captain) ?? best((q) => q.ovr - q.birth.year * 0.8), penalty: chosen(penalty) ?? best(kick), freeKick: chosen(freeKick) ?? best((q) => attributesForOverall(archetypeOf(q.position), q.ovr).setPieces) };
}
/** La alineación con la que sales al campo. */
export function managerSheet(st: CareerState, club: Club): TeamSheet {
  const m = st.manager!;
  const man = (q: SquadPlayer): SheetPlayer => ({ id: q.id, name: q.name, position: q.position, jersey: q.jersey, energy: Math.round(shapeOf(m, q.id).energy), look: q.look ?? lookOf(q.id), skill: attributesForOverall(archetypeOf(q.position), clamp(today(m, q) + Math.max(0, S.tired.from - shapeOf(m, q.id).energy) * S.tired.by, 40, 99)) });
  const eleven = pickEleven(m, club);
  const rest = club.squad.filter((q) => !eleven.includes(q) && fit(shapeOf(m, q.id))).sort((a, b) => today(m, b) - today(m, a));
  // Un portero siempre se sienta en el banquillo.
  const keeper = rest.find((q) => q.position === 'POR');
  const bench = [...(keeper ? [keeper] : []), ...rest.filter((q) => q.position !== 'POR').slice(0, 7)].slice(0, 8);
  return { style: m.plan.play, clubId: club.id, formation: m.plan.formation, mentality: m.plan.mentality, starters: eleven.map(man), bench: bench.map(man), tweak: tweakOf(m), takers: takersOf(m, eleven), manual: true };
}

/** Quién le come la partida a quién por estilo: 1 a favor, −1 en contra. */
export const clash = (mine: PlayStyle, theirs: PlayStyle): -1 | 0 | 1 => (TEAM.beats[mine].includes(theirs) ? 1 : TEAM.beats[theirs].includes(mine) ? -1 : 0);
export interface Edge { style: number; dials: number; known: number; mentality: number; total: number }
/** Lo que la pizarra suma o resta contra un rival, en puntos de nivel. */
export function edgeOf(m: ManagerState, club: Club, rival: { ovr: number; style: PlayStyle }): Edge {
  const { plan } = m;
  const style = clash(plan.play, rival.style) * E.style;
  let dials = 0;
  for (const [id, want] of Object.entries(TEAM.suits[plan.play]) as [keyof typeof plan.dials, number][]) dials += (1 - Math.abs(plan.dials[id] - want)) * E.dial;
  const known = -(1 - (plan.known[plan.formation] ?? TEAM.known.other) / 100) * E.unknown;
  const gap = club.ovr - rival.ovr;
  const bold: Record<Mentality, number> = { ultraofensiva: 1.4, ofensiva: 1, equilibrada: 0, defensiva: -1, bus: -1.4 };
  // De favorito, a por ellos; de víctima, con cabeza.
  const mentality = Math.abs(gap) < E.gap ? 0 : Math.sign(gap) * bold[plan.mentality] * E.mentality;
  return { style, dials, known, mentality, total: style + dials + known + mentality };
}
/** Nivel de tu once de hoy frente al de siempre. */
export function lineupBoost(m: ManagerState, club: Club): number {
  const slots = FORMATIONS[m.plan.formation];
  const usual = FORMATIONS[club.formation];
  const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
  return mean(pickEleven(m, club).map((q, i) => today(m, q) - misfit(q.position, slots[i]!.position) * 0.6)) - mean(pickEleven(m, club, true).map((q, i) => q.ovr - misfit(q.position, usual[i]!.position) * 0.6));
}
