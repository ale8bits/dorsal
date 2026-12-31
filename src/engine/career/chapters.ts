import { JOURNEY } from '../../config/journey.ts';
import type { CareerState } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { journeyOf } from './aims.ts';
import { givePoints } from './skills.ts';
import { sumStats } from './stats.ts';
import { addMoment } from './story.ts';
import { clubOf, isMinor, pushLog, userOvr } from './world.ts';

const C = JOURNEY.chapters;
const PRO = ['liga', 'copa', 'continental', 'libertadores', 'europa-league', 'conference', 'mundial-clubes'];
const BIG = ['continental', 'libertadores', 'mundial-clubes', 'seleccion'];

/** Partidos, goles y pases con los mayores: ni barrio ni filial. */
function pro(st: CareerState) {
  const senior = (id: string) => { const c = st.clubs.find((x) => x.id === id); return c !== undefined && c.tier !== 5 && !isMinor(c); };
  return sumStats([...st.history.filter((h) => senior(h.clubId)).map((h) => h.stats), ...(senior(st.player.clubId) ? [st.player.season] : [])]);
}
const titles = (st: CareerState): number => st.honours.filter((h) => PRO.includes(h.type) && h.clubId !== null && st.clubs.some((c) => c.id === h.clubId && c.tier !== 5 && !isMinor(c))).length;

export function chapterFor(st: CareerState): number {
  const p = st.player;
  if (ageAt(p.birth, st.date) >= C.age) return 5;
  if (p.peakOvr >= C.ovr || p.internationalCaps >= C.caps || st.honours.some((h) => BIG.includes(h.type))) return 4;
  if (pro(st).appearances >= C.games) return 3;
  return clubOf(st, p.clubId).tier === 5 && !st.history.some((h) => st.clubs.find((c) => c.id === h.clubId)?.tier !== 5) ? 1 : 2;
}

/** Tres hitos por capítulo: valor actual y lo que hace falta. */
export function milestones(st: CareerState, chapter: number): { id: string; value: number; need: number }[] {
  const p = st.player;
  const s = pro(st);
  const m = (id: string, value: number, need: number) => ({ id, value: Math.min(value, need), need });
  switch (chapter) {
    case 1: return [m('partidos-barrio', p.career.appearances, 10), m('participaciones', p.career.goals + p.career.assists + p.career.cleanSheets, 6), m('dt', Math.round(p.relationships.coach), 60)];
    case 2: return [m('debut', s.appearances, 1), m('minutos', s.appearances, 15), m('primeras', s.goals + s.assists + s.cleanSheets, 5)];
    case 3: return [m('partidos', s.appearances, 80), m('nivel', userOvr(st), 80), m('titulo', titles(st), 1)];
    case 4: return [m('nivel', userOvr(st), 88), m('seleccion', p.internationalCaps, 20), m('grande', st.honours.filter((h) => BIG.includes(h.type)).length, 1)];
    default: return [m('partidos', s.appearances, 300), m('cuerpo', Math.round(p.physicalCare), 60), m('vitrina', titles(st), 6)];
  }
}

/** Mira si pasas página y si ya cumpliste los hitos. En partidas antiguas entra en silencio. */
export function turnChapter(st: CareerState): void {
  const j = journeyOf(st);
  const now = Math.max(chapterFor(st), j.chapter ?? 1);
  if (j.chapter === undefined) j.chapter = now;
  else if (now > j.chapter) {
    j.chapter = now;
    addMoment(st, { type: 'capitulo', clubId: st.player.clubId, year: st.date.year, chapter: now });
    pushLog(st, `📖 Empieza el capítulo ${now} de tu carrera.`);
  }
  if (!(j.cleared ??= []).includes(now) && milestones(st, now).every((x) => x.value >= x.need)) {
    j.cleared.push(now);
    givePoints(st, 1);
    pushLog(st, `📖 Los tres hitos del capítulo ${now}, cumplidos: ganas un punto de jugada.`);
  }
}
