import { AIM_TEXT, CHAPTERS, MILESTONE_TEXT, TRAIT_TEXT } from '../data/journey.ts';
import { askBlocked, dreamClubs, dreamSteps } from '../engine/career/agent.ts';
import { aimMet, aimPay, aimsLocked, aimValue } from '../engine/career/aims.ts';
import { milestones } from '../engine/career/chapters.ts';
import { ownerOf } from '../engine/career/number.ts';
import { personaOf, TRAITS } from '../engine/career/persona.ts';
import { clubOf } from '../engine/career/world.ts';
import { JOURNEY } from '../config/journey.ts';
import type { CareerState } from '../types/index.ts';
import { euros, STATUS } from './labels.ts';
import { clubView } from './views.ts';

const num = (n: number): string => n.toLocaleString('es', { maximumFractionDigits: 1 });

export function aimsView(st: CareerState) {
  const a = st.journey?.aims;
  if (!a || a.year !== st.season.year) return null;
  const choosing = !aimsLocked(st);
  return {
    choosing, left: JOURNEY.aims.choose - a.chosen.length,
    list: a.options.map((o, i) => {
      const value = aimValue(st, o);
      return {
        index: i, on: a.chosen.includes(i), level: o.level, text: o.id === 'puesto' && o.need === 1 ? 'Acabad primeros en la liga' : AIM_TEXT[o.id].replace('{n}', o.id === 'puesto' ? `${o.need}.º` : num(o.need)), pay: euros(aimPay(st, o.level)),
        now: o.id === 'puesto' ? (st.season.teamMatches ? `${value}.º` : '–') : `${num(value)} / ${num(o.need)}`, done: (o.id !== 'puesto' && o.id !== 'nota') || st.season.teamMatches > 0 ? aimMet(o, value) : false,
      };
    }).filter((o) => choosing || o.on),
  };
}
export function chapterView(st: CareerState) {
  const n = st.journey?.chapter;
  if (!n) return null;
  return { n, name: CHAPTERS[n - 1]!.name, cleared: st.journey!.cleared?.includes(n) === true, list: milestones(st, n).map((m) => ({ text: MILESTONE_TEXT[m.id]!, now: m.need === 1 ? '' : `${num(m.value)} / ${num(m.need)}`, done: m.value >= m.need })) };
}
export function personaView(st: CareerState) {
  const p = personaOf(st);
  return { name: p.trait ? TRAIT_TEXT[p.trait].names[p.rank - 1]! : 'Por definir', text: p.trait ? TRAIT_TEXT[p.trait].text : 'Lo que respondes y decides te va dando un carácter, y cada uno tiene su ventaja.', bars: TRAITS.map((t) => ({ name: TRAIT_TEXT[t].names[1], how: TRAIT_TEXT[t].how, value: Math.round(p.points[t] / Math.max(1, p.total) * 100) })) };
}

const STEP = { nivel: 'Tu nivel', fama: 'Tu fama', papel: 'Ser titular en tu club', zona: 'Que te conozcan en ese país' } as const;
export function agentView(st: CareerState) {
  const j = st.journey ?? {};
  const club = st.clubs.find((c) => c.id === j.dream);
  const steps = dreamSteps(st);
  const [ask, loan] = [askBlocked(st, 'traspaso'), askBlocked(st, 'cesion')];
  return {
    ask: j.ask ?? null, blocked: ask, loanBlocked: loan,
    clubs: dreamClubs(st).map((c) => ({ id: c.id, name: c.identity.name, ovr: Math.round(c.ovr), on: c.id === j.dream })), dream: club ? clubView(club) : null,
    steps: steps.map((s) => ({ text: STEP[s.id], now: s.id === 'nivel' || s.id === 'fama' ? `${s.value} / ${s.need}` : s.id === 'papel' ? STATUS[st.player.squadStatus] : '', done: s.done })),
    ready: steps.length > 0 && steps.every((s) => s.done),
  };
}
export function numberView(st: CareerState) {
  const club = clubOf(st, st.player.clubId);
  // Lo que el 10 es para quien ataca, para quien lleva guantes es el 1.
  const star = st.player.position === 'POR' ? 1 : 10;
  const ten = ownerOf(club, star);
  return { mine: st.player.jersey, star, asked: st.journey?.askedNumber === st.season.year, ten: st.player.jersey === star ? null : ten ? { name: ten.name, ovr: ten.ovr } : 'libre' as const };
}
