import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { Ancestor, Catalog, CareerState } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { streamRng } from '../core/rng.ts';
import { attributesForOverall } from './rating.ts';
import { ageClubs } from './season.ts';
import { memoryOf } from './memory.ts';
import { releaseNemesis } from './story.ts';
import { createCareer, type CareerOptions, isMinor } from './world.ts';

const H = BALANCE_CONFIG.heir;
export function ancestorOf(st: CareerState): Ancestor {
  const p = st.player;
  const r = st.retirement!;
  const count = (types: string[]) => st.honours.filter((h) => types.includes(h.type)).length;
  const spell = [...r.clubs].sort((a, b) => b.stats.appearances - a.stats.appearances)[0];
  return {
    name: p.name, look: { ...p.appearance }, position: p.position, jersey: p.jersey, clubId: spell?.clubId ?? p.clubId, from: r.clubs[0]?.from.year ?? st.date.year, to: r.retiredAt.year,
    goals: r.totals.goals, assists: r.totals.assists, appearances: r.totals.appearances, titles: count(['liga', 'copa', 'continental', 'libertadores', 'europa-league', 'conference', 'mundial-clubes', 'seleccion']), golden: count(['balon-de-oro']), caps: r.internationalCaps, peakOvr: r.peakOvr, legacyScore: r.legacyScore, legacyTitle: r.legacyTitle,
  };
}

/** Otra carrera en el mismo mundo, unos años después. Hereda algo de talento y todas las miradas. */
export function createHeir(prev: CareerState, catalog: Catalog, options: CareerOptions, child: 'hijo' | 'hija'): CareerState {
  const parent = ancestorOf(prev);
  const old = structuredClone(prev);
  // El rival de tu padre también se jubila: la nueva quinta trae al suyo.
  releaseNemesis(old, streamRng(options.seed, 'drama', 1));
  const year = Math.max(prev.date.year + 1, prev.player.birth.year + H.bornAt + BALANCE_CONFIG.career.startAge);
  for (let y = prev.date.year; y < year; y++) { old.date = { year: y + 1, week: 30 }; ageClubs(old); }
  const st = createCareer(catalog, options, { year, clubs: old.clubs });
  const p = st.player;
  const gift = parent.legacyScore / 100;
  p.potential = Math.round(clamp(p.potential + gift * H.potential, 60, 97));
  const level = p.peakOvr + Math.round(gift * H.start);
  p.attributes = attributesForOverall(p.archetype, level);
  p.peakOvr = level;
  p.reputation = Math.round(5 + gift * H.fame);
  p.bank = Math.round(clamp(prev.player.bank * H.inheritance, 200, H.maxMoney));
  Object.assign(p.relationships, { press: clamp(40 + gift * 25, 0, 100), fans: clamp(40 + gift * 20, 0, 100), dressingRoom: Math.round(50 - gift * 12) });
  st.lineage = { child, ancestors: [...(prev.lineage?.ancestors ?? []), parent] };
  // Quien te crió se sienta en un banquillo profesional: tu primer mentor.
  const bench = st.clubs.find((c) => c.id === parent.clubId && c.tier !== 5 && !isMinor(c)) ?? st.clubs.find((c) => c.tier === 4 && !isMinor(c))!;
  bench.coachName = parent.name;
  memoryOf(st).mentor = { name: parent.name, clubId: bench.id };
  return st;
}
