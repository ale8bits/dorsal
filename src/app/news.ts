import { TALE } from '../config/tales.ts';
import { clubOf } from '../engine/career/world.ts';
import { dt, myClub } from '../engine/manager/core.ts';
import type { CareerState, MatchReport, News, SquadStatus } from '../types/index.ts';
import { marginOf } from './stage.ts';

/** Algo que ha cambiado, con los nombres que hacen falta para contarlo. */
export interface Item { id: News; /** Visitas a tu semana que le quedan. */ left: number; vars: Record<string, string> }
/** El reloj de las escenas. */
export const clockOf = (st: CareerState): number => st.season.year * 60 + st.season.cursor;
export const RANK: readonly SquadStatus[] = ['juvenil', 'suplente', 'rotacion', 'titular', 'estrella', 'capitan'];
const STAR = [1, 4, 9, 10];
const HONOURS: readonly (readonly [string, string])[] = [
  ['Tu canción', 'Empieza uno en el fondo sur y siguen mil. Es tu canción. Rima fatal.'], ['Cuatro pisos de pared', 'Un mural con tu cara en el barrio. Los ojos te han quedado enormes.'], ['Tu puerta', 'La puerta siete ya no es la puerta siete. Lleva tu nombre y hay cola para entrar por ella.'],
];

/** Lo que se mira antes de cada orden. */
export function snap(st: CareerState) {
  const p = st.player;
  const m = st.manager;
  const clubId = m ? m.clubId : p.clubId;
  const rival = st.story?.nemesis;
  return {
    clubId, tier: clubId ? clubOf(st, clubId).tier : 0, rank: RANK.indexOf(p.squadStatus), jersey: p.jersey, hurt: p.injury !== null, goals: p.career.goals, report: st.lastReport, honours: st.honours.length,
    owner: st.contract.ownerClubId, called: st.national?.called === true, rivalClub: rival?.clubId, rivalGone: rival?.retired === true, fame: st.legacy?.fame[p.clubId] ?? 0, note: m?.notes[0], phase: m?.phase,
  };
}
export type Snap = ReturnType<typeof snap>;

/** Una final perdida: la única eliminatoria de su ronda. */
function lastStep(st: CareerState, r: MatchReport): boolean {
  const all = st.season.fixtures.filter((f) => f.competitionId === r.competitionId && !f.group);
  const f = all.find((x) => x.home === r.home && x.away === r.away && x.score?.join() === r.score.join());
  return f !== undefined && all.filter((x) => x.round === f.round).length === 1 && !all.some((x) => x.round > f.round);
}
const tierNews = (st: CareerState, was: Snap): News[] => {
  if (!was.clubId || was.tier === 5) return [];
  const { tier } = clubOf(st, was.clubId);
  return tier < 4 && was.tier === 4 ? ['asciende'] : tier === 4 && was.tier < 4 ? ['desciende'] : [];
};

export function playerNews(st: CareerState, was: Snap): Item[] {
  const p = st.player;
  const out: [News, Record<string, string>?][] = [];
  const pro = clubOf(st, p.clubId).tier !== 5;
  const same = p.clubId === was.clubId;
  if (same && pro) {
    for (const id of tierNews(st, was)) out.push([id]);
    const rank = RANK.indexOf(p.squadStatus);
    if (rank === 5 && was.rank < 5) out.push(['capitan']);
    else if (rank >= 3 && was.rank < 3) out.push(['titular']);
    else if (rank < 3 && was.rank >= 3) out.push(['suplente']);
    if (p.jersey !== was.jersey && STAR.includes(p.jersey)) out.push(['dorsal']);
    const fame = st.legacy?.fame[p.clubId] ?? 0;
    const honour = fame > was.fame ? HONOURS[fame - 1] : undefined;
    if (honour) out.push(['fama', { honor: honour[0], honortext: honour[1] }]);
  } else if (!same && pro) out.push([was.owner !== was.clubId && p.clubId === was.owner ? 'vuelve-cesion' : 'club']);
  if (was.hurt && !p.injury) out.push(['alta']);
  if (was.called && st.national?.called === false && !p.injury) out.push(['sin-pais']);
  if (st.honours.slice(was.honours).some((h) => h.type === 'seleccion')) out.push(['campeon-pais']);
  const rival = st.story?.nemesis;
  if (rival?.retired && !was.rivalGone) out.push(['rival-adios']);
  else if (rival && !rival.retired && was.rivalClub && rival.clubId !== was.rivalClub) out.push(['rival-club', { rivalclub: `el ${clubOf(st, rival.clubId).identity.name}` }]);
  const games = st.lastReport && st.lastReport !== was.report ? (st.run?.length ? st.run : [st.lastReport]) : [];
  for (const r of pro ? games : []) {
    const country = [r.home, r.away].find((id) => id.startsWith('nat-') && id === `nat-${p.nationality}`);
    const mine = country ?? was.clubId!;
    const d = marginOf(r, mine);
    if (d < 0 && country && !['clasificacion', 'naciones'].includes(r.competitionId) && st.season.fixtures.some((f) => f.competitionId === r.competitionId && !f.group && f.home === r.home && f.away === r.away)) out.push(['cae-pais']);
    else if (d < 0 && lastStep(st, r)) out.push(['sin-final']);
    if (r.minutes === 0) continue;
    if (r.goals >= 3) out.push(['triplete']);
    if (r.rating !== null && r.rating >= 9 && d > 0) out.push(['perfecto']);
    if (r.red) out.push(['roja']);
    if (r.penalties === mine) out.push(['tanda']);
    if (d > -1 && d <= 1 && r.sheet?.some((e) => e.type === 'gol' && e.me && e.who === p.name && e.minute >= 88)) out.push(['gol-tarde']);
  }
  if (was.goals === 0 && p.career.goals > 0 && p.career.appearances >= 40) out.push(['primer-gol-tarde']);
  return out.map(([id, vars = {}]) => ({ id, vars, left: TALE.stale }));
}

export function coachNews(st: CareerState, was: Snap): Item[] {
  const m = dt(st);
  const club = myClub(st);
  if (!club || m.clubId !== was.clubId) return [];
  const out: [News, Record<string, string>?][] = tierNews(st, was).map((id) => [id]);
  const cut = was.note ? m.notes.indexOf(was.note) : m.notes.length;
  const stars = [...club.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 3).map((q) => q.name);
  for (const n of m.notes.slice(0, cut < 0 ? m.notes.length : cut)) {
    if (n.id === 'ultimatum-ok' || n.id === 'pasa') out.push([n.id]);
    else if (n.id === 'hornada' && Number(n.vars.n) > 1) out.push(['hornada', { n: n.vars.n! }]);
    else if (n.id === 'promesa-rota') out.push(['promesa-rota', { vip: n.vars.who!, prometido: n.vars.who! }]);
    else if (n.id === 'trato-roto' || n.id === 'trato-no') out.push(['trato-roto', { fichaje: n.vars.who! }]);
    else if (n.id === 'lesion' && stars.includes(n.vars.who!) && Number(n.vars.n) >= 2) out.push(['estrella-rota', { vip: n.vars.who!, lesionado: n.vars.who! }]);
  }
  const r = st.lastReport;
  if (r && r !== was.report && [r.home, r.away].includes(club.id) && marginOf(r, club.id) < 0 && lastStep(st, r)) out.push(['sin-final']);
  if (m.phase === 'cierre' && was.phase !== 'cierre' && club.tier < 4) {
    const size = st.clubs.filter((c) => c.competitionId === club.competitionId).length;
    const place = (m.review?.position ?? 1);
    if (place > size - 6 && place <= size - 3) out.push(['salvado']);
  }
  return out.map(([id, vars = {}]) => ({ id, vars, left: TALE.stale }));
}
