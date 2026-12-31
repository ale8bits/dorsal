import { MOOD, PLOT, PLOTS, PREP, TWISTS, type Prep } from '../../config/plots.ts';
import { ROLE_OF, ROLES } from '../../config/roles.ts';
import type { AttributeKey, Focus, MatchPlayer, MatchState, Plot, RoleId, Side, TwistId, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { streamRng } from '../core/rng.ts';
import { byId, dirOf, isKeeper, rival } from './geometry.ts';
import { minuteOf } from './kicks.ts';

const squad = (m: MatchState, side: Side): MatchPlayer[] => [...m.players.filter((p) => p.side === side), ...m.teams[side].bench];
function shift(p: MatchPlayer | undefined, by: number | Partial<Record<AttributeKey, number>>, times = 1): void {
  if (!p) return;
  const skill = { ...p.skill };
  for (const key of Object.keys(skill) as AttributeKey[]) skill[key] = clamp(skill[key] + (typeof by === 'number' ? by : by[key] ?? 0) * times, 10, 99);
  p.skill = skill;
}
const userIn = (m: MatchState): MatchPlayer | undefined => [...m.players, ...m.teams.local.bench, ...m.teams.visitante.bench].find((p) => p.id === m.userId);

/** Lleva al campo de qué va el partido, lo que preparaste en la semana y cómo estás de ánimo. */
export function applyPlot(m: MatchState, plot: Plot, morale: number, as?: RoleId): void {
  const me = userIn(m);
  if (!me) return;
  const role = as ?? ROLE_OF[me.position];
  const street = m.pitch.boundary === 'muros';
  const { mods } = PLOTS[plot.id];
  const other = rival(me.side);
  const theirs = squad(m, other);
  const ours = squad(m, me.side).filter((p) => p.id !== me.id);
  if (mods.rivals) for (const p of theirs) shift(p, mods.rivals);
  if (mods.mates) for (const p of ours) shift(p, mods.mates);
  if (mods.keeper) for (const p of theirs) if (isKeeper(p)) shift(p, { goalkeeping: mods.keeper });
  const star = theirs.find((p) => p.id === plot.who?.id);
  if (mods.rookie) shift(star, -mods.rookie);
  if (mods.star) shift(star, { finishing: mods.star, dribbling: mods.star, pace: mods.star / 2, vision: mods.star / 2 });
  if (!street) {
    if (mods.mentality) m.teams[other].mentality = mods.mentality;
    if (mods.style) m.teams[other].style = mods.style;
    if (mods.own) m.teams[me.side].mentality = mods.own;
    if (mods.surface) m.pitch.surface = mods.surface;
    if (mods.strict && m.referee) m.referee.style = 'estricto';
  }
  if (mods.spicy) m.spicy = true;
  m.userTrust = clamp(m.userTrust + (mods.trust ?? 0), 0, 100);
  me.energy = clamp(me.energy + (mods.energy ?? 0), 25, 100);
  shift(me, morale < MOOD.low ? MOOD.down : morale > MOOD.high ? MOOD.up : 0);

  for (const id of plot.prep) {
    const x: Prep = id in PREP ? PREP[id as keyof typeof PREP] : ROLES[role].train[id as Focus].prep;
    const times = plot.fits.includes(id) ? PLOT.fit : 1;
    if (x.skills) shift(me, x.skills, times);
    if (x.all) shift(me, x.all * times);
    if (x.energy) me.energy = clamp(me.energy + x.energy * times, 0, 100);
    if (x.trust) m.userTrust = clamp(m.userTrust + x.trust * times, 0, 100);
    if (x.mates) for (const p of ours) shift(p, x.mates * times);
    if (x.crowd) for (const p of theirs) shift(p, { passing: -x.crowd * times, finishing: -x.crowd * times });
    if (x.perk && !m.perks?.includes(x.perk)) m.perks = [...(m.perks ?? []), x.perk];
    if (x.coach && m.coach) { m.coach.trust = clamp(m.coach.trust + x.coach * times, 0, 100); m.coach.restAt = null; }
  }
  const rng = streamRng(m.seed, 'drama', 77);
  const [from, to] = PLOT.twist;
  m.plot = {
    id: plot.id, ...(mods.marker && plot.who ? { marker: plot.who.id } : {}), ...(star && !isKeeper(star) && !mods.marker && !mods.rookie ? { star: star.id } : {}),
    twistAt: rng() < PLOT.twistChance ? Math.round(from + rng() * (to - from)) : null,
  };
}

/** A mitad de la segunda parte el partido cambia: quien pierde se vuelca, quien gana se encierra, o pasa algo. */
export function stepPlot(m: MatchState): void {
  const x = m.plot;
  if (!x || x.twist || x.twistAt === null || m.tick % 30 || minuteOf(m) < x.twistAt) return;
  const me = byId(m, m.userId);
  if (!me) return;
  const other = rival(me.side);
  const lead = m.teams[me.side].goals - m.teams[other].goals;
  const pickOne = <T>(list: readonly T[]): T => list[(m.seed >>> 5) % list.length]!;
  const street = m.pitch.boundary === 'muros';
  const calm: readonly TwistId[] = ['portero-tocado', 'arenga', 'sin-piernas', ...(x.star ? ['despierta' as const] : [])];
  const id: TwistId = !street && lead > 0 ? pickOne<TwistId>(['asedio', 'asedio', x.star ? 'despierta' : 'asedio']) : !street && lead < 0 ? pickOne<TwistId>(['encierro', 'arenga', 'portero-tocado']) : pickOne(calm);
  const t = TWISTS[id];
  const theirs = squad(m, other);
  const keeper = m.players.find((p) => p.side === other && isKeeper(p));
  if (t.mentality) m.teams[other].mentality = t.mentality;
  if (t.keeper) shift(keeper, { goalkeeping: t.keeper });
  if (t.mates) for (const p of squad(m, me.side)) shift(p, t.mates);
  if (t.trust) m.userTrust = clamp(m.userTrust + t.trust, 0, 100);
  if (t.pace) for (const p of theirs) if (m.players.includes(p)) shift(p, { pace: t.pace });
  if (t.star) shift(m.players.find((p) => p.id === x.star), { finishing: t.star, dribbling: t.star, pace: t.star });
  const who = id === 'portero-tocado' ? keeper : id === 'despierta' ? m.players.find((p) => p.id === x.star) : undefined;
  x.twist = { id, minute: minuteOf(m), who: who?.name ?? '' };
}

/** Quien te marca va pegado a ti, por el lado de su portería, y no te suelta ni cuando atacan los suyos; null si no es su turno. */
export function shadowOf(s: MatchState, p: MatchPlayer, attacking: boolean): Vec2 | null {
  if (s.plot?.marker !== p.id) return null;
  const user = byId(s, s.userId);
  if (!user || user.side === p.side || isKeeper(user)) return null;
  const back = -dirOf(p.side);
  const { length: L } = s.pitch;
  // Hasta tu campo no te persigue.
  if (user.pos.x * back < -L * 0.22) return null;
  return { x: clamp(user.pos.x + user.vel.x * 0.25 + back * (attacking ? 4 : 1.4), -L / 2 + 3, L / 2 - 3), y: user.pos.y + user.vel.y * 0.25 };
}
