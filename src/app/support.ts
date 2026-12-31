import { legacyOf } from '../engine/career/legacy.ts';
import { currentSlot, fixturesOf } from '../engine/career/schedule.ts';
import { isDerby } from '../engine/career/story.ts';
import { clubOf } from '../engine/career/world.ts';
import type { CareerState, MatchState, Support } from '../types/index.ts';

const surname = (name: string): string => name.trim().split(/\s+/).at(-1)!.toUpperCase();
/** Lo que lleva la grada: telas con tu nombre según lo que te quiera, y fiesta grande en derbis y finales. */
export function supportOf(st: CareerState, m: MatchState): Support {
  const { player: p } = st;
  const slot = currentSlot(st);
  const career = m.userId !== null && m.userId === p.id;
  const [home, away] = [m.teams.local.clubId, m.teams.visitante.clubId];
  const alone = career && slot !== undefined && slot.kind !== 'L' && fixturesOf(st, slot).filter((f) => f.competitionId === m.competitionId && !f.group).length === 1;
  const big = isDerby(home, away) || alone;
  const all = [...m.players, ...m.teams.local.bench, ...m.teams.local.replaced];
  const mine = career && all.some((x) => x.id === p.id && x.side === 'local');
  const club = clubOf(st, home);
  const banners: string[] = [];
  if (mine) {
    const { fans } = p.relationships;
    const [name, n] = [surname(p.name), p.jersey];
    const fame = legacyOf(st).fame[home] ?? 0;
    const known = p.career.appearances >= 5;
    if (club.tier === 5) { if (known) banners.push(`¡VAMOS ${name}!`); }
    else if (known && fans < 28) banners.push('MENOS FOTOS, MÁS FÚTBOL');
    else if (known) {
      if (fans >= 55) banners.push(`${name} ${n}`);
      if (fans >= 70 || fame >= 1) banners.push(`EL ${n} ES NUESTRO`);
      if (fans >= 85 || fame >= 2) banners.push(fame >= 3 ? `${name} ETERNO` : `ORGULLO DE ${club.identity.shortName.toUpperCase()}`);
      if (p.squadStatus === 'capitan') banners.push('NUESTRO CAPITÁN');
    }
  }
  const grand = club.tier <= 3 && m.pitch.boundary === 'lineas';
  return { banners, mosaic: big && grand ? club.identity.shortName.toUpperCase().slice(0, 5) : null, flares: big && club.tier < 5 };
}
