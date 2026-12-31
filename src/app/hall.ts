import { SHOP } from '../data/shop.ts';
import { ITEMS, lifeOf } from '../engine/career/life.ts';
import { clubOf } from '../engine/career/world.ts';
import type { CareerState, Hall, Piece, TitleId } from '../types/index.ts';
import { bootColor } from './life.ts';
import { museumView } from './museum.ts';
import { titleOf } from './titles.ts';
import { honoursView, kitOf } from './views.ts';

const TEAM = ['liga', 'copa', 'continental', 'libertadores', 'europa-league', 'conference', 'mundial-clubes', 'seleccion'];
/** Omit normal junta la unión; este la respeta. */
type Bare = Piece extends infer P ? (P extends Piece ? Omit<P, 'x'> : never) : never;
const years = (list: number[]): string => (list.length > 4 ? `${list.slice(0, 3).join(', ')}… y ${list.length - 3} más` : list.join(', '));
const times = (n: number, one: string, many: string): string => `${n.toLocaleString('es')} ${n === 1 ? one : many}`;

/** Coloca lo que has ganado a lo largo de un pasillo: copas, premios, camisetas, botas, récords y estatuas. */
export function hallView(st: CareerState): Hall {
  const p = st.player;
  const m = museumView(st);
  const named = honoursView(st);
  const cups = new Map<string, { trophy: TitleId; name: string; club: string; tone: string; years: number[] }>();
  const awards = new Map<string, { award: 'oro' | 'bota' | 'premio'; years: number[] }>();
  st.honours.forEach((h, i) => {
    const { name, club } = named[i]!;
    if (TEAM.includes(h.type)) {
      const nation = h.type === 'seleccion' || !h.clubId || h.clubId.startsWith('nat-');
      const key = `${h.type}|${name}`;
      const cup = cups.get(key) ?? { trophy: h.type === 'seleccion' && h.competitionId !== 'continental' ? 'mundial' as const : titleOf(st, { clubId: h.clubId ?? p.clubId, ...(h.competitionId ? { competitionId: h.competitionId } : {}) }), name, club, tone: nation ? '#f2b632' : clubOf(st, h.clubId!).identity.primaryColor, years: [] };
      cup.years.push(h.year);
      cups.set(key, cup);
    } else {
      const a = awards.get(name) ?? { award: h.type === 'balon-de-oro' ? 'oro' as const : h.type === 'bota-de-oro' ? 'bota' as const : 'premio' as const, years: [] };
      a.years.push(h.year);
      awards.set(name, a);
    }
  });
  const out: Hall = { pieces: [], rooms: [], length: 0, me: { look: { skin: p.appearance.skin, hair: p.appearance.hair, hairColor: p.appearance.hairColor }, kit: kitOf(m.shirts.at(-1)!.club), jersey: p.jersey, keeper: p.position === 'POR' }, tone: m.shirts.at(-1)!.club.primary };
  let x = 6;
  const room = (name: string, list: Bare[], gap: number): void => {
    if (!list.length) return;
    out.rooms.push({ from: x - 2.5, name });
    for (const piece of list) { out.pieces.push({ ...piece, x } as Piece); x += gap; }
    x += 2.5;
  };
  room('Tus títulos', cups.size ? [...cups.values()].map((c): Bare => ({ kind: 'copa', trophy: c.trophy, count: c.years.length, tone: c.tone, title: c.years.length > 1 ? `${c.name} ×${c.years.length}` : c.name, text: [c.club, years(c.years)].filter(Boolean).join(' · ') }))
    : [{ kind: 'vacio', title: 'La vitrina espera', text: 'Aquí irá tu primera copa.' }], 4.4);
  room('Premios', [...awards].map(([name, a]): Bare => ({ kind: 'premio', award: a.award, count: a.years.length, title: name, text: years(a.years) })), 4);
  room('Tus camisetas', m.shirts.map((s): Bare => ({ kind: 'camiseta', kit: kitOf(s.club), number: s.number, title: s.club.name, text: `${times(s.appearances, 'partido', 'partidos')} · ${times(s.goals, 'gol', 'goles')} · ${times(s.titles, 'título', 'títulos')}` })), 4);
  const boots = lifeOf(st).owned.filter((id) => ITEMS[id]?.kind === 'botas');
  room('Tus botas', boots.map((id): Bare => ({ kind: 'botas', color: SHOP[id]!.color ?? '#f4f4ee', title: `Botas ${SHOP[id]!.name}`, text: SHOP[id]!.color === bootColor(st) ? 'Las que llevas puestas' : SHOP[id]!.text })), 3.4);
  const c = p.career;
  const best = [...st.history].sort((a, b) => b.stats.goals - a.stats.goals)[0];
  const marks: Bare[] = [{ kind: 'record', big: String(c.goals), title: times(c.goals, 'gol en tu carrera', 'goles en tu carrera'), text: `En ${times(c.appearances, 'partido', 'partidos')}` }, { kind: 'record', big: String(c.assists), title: times(c.assists, 'asistencia', 'asistencias'), text: 'Goles que regalaste' }];
  if (best && best.stats.goals > 0) marks.push({ kind: 'record', big: String(best.stats.goals), title: 'Tu mejor curso goleador', text: `${best.year}/${String((best.year + 1) % 100).padStart(2, '0')} · ${clubOf(st, best.clubId).identity.name}` });
  for (const r of m.records) if (r.broken) marks.push({ kind: 'record', big: String(r.mine), title: `Récord de goles: ${r.club.name}`, text: `Superaste a ${r.name}` });
  room('Tus números', marks, 4);
  room('Estatuas', m.shirts.filter((s) => s.step === 4).map((s): Bare => ({ kind: 'estatua', kit: kitOf(s.club), number: s.number, look: out.me.look, keeper: out.me.keeper, title: `Leyenda del ${s.club.name}`, text: 'Tu estatua, la misma que hay a la puerta del estadio' })), 5);
  room('La familia', m.family.map((a): Bare => ({ kind: 'retrato', kit: kitOf(a.club), look: a.look, number: a.jersey, title: a.name, text: `${a.from}–${a.to} · ${times(a.goals, 'gol', 'goles')}` })), 4);
  out.length = x + 2;
  return out;
}
