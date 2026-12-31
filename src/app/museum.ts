import { ACHIEVEMENTS, CLUB_RECORDS, FAME, NATION_RECORDS } from '../data/records.ts';
import { BALANCE_CONFIG } from '../config/balance.ts';
import { adapted, clubTotals, fameScore, legacyOf, tally } from '../engine/career/legacy.ts';
import { clubOf } from '../engine/career/world.ts';
import type { CareerState } from '../types/index.ts';
import { clubView } from './views.ts';

export function museumView(st: CareerState) {
  const l = legacyOf(st);
  const p = st.player;
  const now = tally(st);
  const ids = [...new Set([...st.history.map((h) => h.clubId), ...(st.phase === 'retirado' ? [] : [p.clubId])])];
  const steps: readonly number[] = BALANCE_CONFIG.legacy.steps;
  const record = (id: string, mine: number, r: { name: string; goals: number } | undefined, key: string) => r && { name: r.name, goals: adapted(r.goals), mine, broken: l.broken.includes(key), club: clubView(clubOf(st, id)) };
  const nation = `nat-${p.nationality}`;
  return {
    shirts: ids.map((id) => {
      const t = clubTotals(st, id);
      const score = fameScore(st, id);
      const step = l.fame[id] ?? 0;
      const goal = steps[step];
      return { club: clubView(clubOf(st, id)), number: p.jersey, ...t, fame: FAME[step], step, next: clubOf(st, id).tier === 5 || goal === undefined ? null : { name: FAME[step + 1], share: Math.min(100, Math.round(score / goal * 100)) } };
    }),
    records: [...ids.map((id) => record(id, clubTotals(st, id).goals, CLUB_RECORDS[id], `club:${id}`)), record(nation, st.national?.goals ?? 0, NATION_RECORDS[p.nationality], 'seleccion')].filter((r) => r !== undefined),
    done: l.done.length, total: ACHIEVEMENTS.length - (st.lineage ? 0 : 1),
    achievements: ACHIEVEMENTS.filter((a) => a.id !== 'apellido' || st.lineage).map((a) => ({ name: a.name, text: a.text, year: l.done.find((d) => d.id === a.id)?.year ?? null, share: Math.min(100, Math.round((now[a.key] ?? 0) / a.need * 100)) })).sort((a, b) => Number(b.year !== null) - Number(a.year !== null) || b.share - a.share),
    family: st.lineage?.ancestors.map((a) => ({ ...a, club: clubView(clubOf(st, a.clubId)) })) ?? [],
  };
}
/** La comparación que te persigue. */
export function shadowView(st: CareerState) {
  const a = st.lineage?.ancestors.at(-1);
  if (!a) return null;
  const titles = st.honours.filter((h) => !h.type.startsWith('b') && h.type !== 'premio-individual').length;
  return { name: a.name, look: { ...a.look, boots: 0 }, club: clubView(clubOf(st, a.clubId)), jersey: a.jersey, title: a.legacyTitle, rows: [['Goles', st.player.career.goals, a.goals], ['Partidos', st.player.career.appearances, a.appearances], ['Títulos', titles, a.titles], ['Selección', st.player.internationalCaps, a.caps], ['Mejor OVR', st.player.peakOvr, a.peakOvr]] as const };
}
/** Punto de partida de la siguiente generación. */
export function heirDraft(st: CareerState, child: 'hijo' | 'hija') {
  const words = st.player.name.trim().split(/\s+/);
  return { surname: words.length > 1 ? words.slice(1).join(' ') : words[0]!, skin: st.player.appearance.skin, hairColor: st.player.appearance.hairColor, hair: child === 'hija' ? 5 : 1, jersey: st.player.jersey, nationId: st.player.nationality, archetype: st.player.archetype, position: st.player.position, child, parent: st.player.name, legacy: st.retirement?.legacyScore ?? 0 };
}
