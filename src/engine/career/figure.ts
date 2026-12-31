import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, Club, Figure, Position, Rival } from '../../types/index.ts';
import { lineOf } from '../match/formations.ts';
import type { Rng } from '../core/rng.ts';
import { ageAt } from '../core/calendar.ts';
import { memoryOf } from './memory.ts';
import { nationalOf } from './national.ts';
import { lookOf } from './squads.ts';
import { adoptRival } from './story.ts';
import { clubOf, inLeague, isMinor } from './world.ts';

const pro = (c: Club): boolean => inLeague(c) && c.tier !== 5 && !isMinor(c);

/** Le pone a la carrera lo que ese futbolista ya es: carácter, relaciones, vitrina, números y quien le marcó. */
export function embody(st: CareerState, f: Figure, rng: Rng): void {
  const p = st.player;
  Object.assign(p, { charisma: f.charisma, physicalCare: f.care, internationalCaps: f.caps });
  Object.assign(p.relationships, f.relations, { coach: Math.round((f.relations.dressingRoom + f.relations.board) / 2), innerCircle: 85 });
  Object.assign(nationalOf(st), { caps: f.caps, goals: f.scored });
  if (f.caps) nationalOf(st).standing = Math.max(nationalOf(st).standing, Math.min(95, 55 + f.caps / 3));
  const { appearances, goals, assists } = f.stats;
  p.career = { ...p.career, appearances, goals, assists, minutes: appearances * 80 };
  for (const h of f.honours) {
    // Un club que no está en esta partida no puede poner su nombre en la copa.
    const club = h.clubId === null ? undefined : st.clubs.find((c) => c.id === h.clubId);
    const league = h.type === 'liga' || h.type === 'bota-de-oro';
    const lost = h.clubId !== null && !club;
    st.honours.push({ ...h, clubId: club?.id ?? null, competitionId: league ? h.competitionId ?? club?.competitionId ?? null : lost && h.type === 'copa' ? null : h.competitionId });
  }
  st.honours.sort((a, b) => a.year - b.year);
  // Quien le hizo jugador vuelve a tener banquillo; el tuyo no se toca.
  const bench = st.clubs.find((c) => c.coachName === f.mentor) ?? pickBench(st, rng);
  if (bench && bench.id !== p.clubId) bench.coachName = f.mentor;
  if (bench) memoryOf(st).mentor = { name: f.mentor, clubId: bench.id };
}
function pickBench(st: CareerState, rng: Rng): Club | undefined {
  const own = clubOf(st, st.player.clubId);
  const near = st.clubs.filter((c) => pro(c) && c.id !== own.id && c.tier >= 2 && Math.abs(c.ovr - own.ovr) <= 8);
  return near[Math.floor(rng() * near.length)];
}

/** Rival y amigo de verdad para quien ya existe: el rival, el de su quinta que más se le parece en otro equipo; el amigo, un compañero. */
export function company(st: CareerState, rival: Rival | null): void {
  const p = st.player;
  const own = clubOf(st, p.clubId);
  const age = ageAt(p.birth, st.date);
  if (!rival) {
    const attack: Position[] = ['DC', 'EI', 'ED', 'MCO', 'MC'];
    const best = st.clubs.filter((c) => pro(c) && c.id !== own.id).flatMap((c) => c.squad.map((q) => ({ q, c })))
      .filter(({ q }) => attack.includes(q.position))
      .map((x) => ({ ...x, cost: Math.abs(x.q.ovr - p.peakOvr) + Math.abs(ageAt(x.q.birth, st.date) - age) * 0.8 + (x.c.competitionId === own.competitionId ? 0 : 3) + (x.q.position === p.position || lineOf(p.position) !== 'ATA' ? 0 : 2) }))
      .sort((a, b) => a.cost - b.cost)[0];
    if (best) adoptRival(st, { name: best.q.name, position: best.q.position, look: best.q.look ?? lookOf(best.q.id), titles: 0, golden: 0, goals: 0, assists: 0 }, false);
  } else adoptRival(st, rival, rival.young === true);
  const pal = [...own.squad].filter((q) => q.id !== 'nemesis').sort((a, b) => Math.abs(ageAt(a.birth, st.date) - age) - Math.abs(ageAt(b.birth, st.date) - age) || b.ovr - a.ovr)[0];
  if (pal) memoryOf(st).friend = { id: pal.id, name: pal.name, look: pal.look ?? lookOf(pal.id), clubId: own.id, bond: BALANCE_CONFIG.memory.friend.start, faced: 0 };
}
