import { plainLook } from '../engine/core/look.ts';
import { LIFT, PARTY, TITLES, type Place } from '../data/titles.ts';
import type { Reply } from '../data/gala.ts';
import { lookOf } from '../engine/career/squads.ts';
import { standings } from '../engine/career/schedule.ts';
import { clubOf } from '../engine/career/world.ts';
import type { CareerState, KitColors, Look, Moment, TitleId } from '../types/index.ts';
import { competitionName } from './labels.ts';
import { clubView, kitOf } from './views.ts';

export interface Mate { look: Look; jersey: number; keeper: boolean; me: boolean }
export interface TitleBeat {
  shot: Place; who: string; text: string;
  title: TitleId; heading: string; kit: KitColors; crest: string; team: Mate[];
  /** Quién tiene el trofeo: nadie todavía, el capitán o tú. */
  holder: 'nadie' | 'capitan' | 'yo';
  cheer?: 'aplauso' | 'ovacion'; replies?: readonly Reply[]; peak?: true;
}

const TEAM_TITLES = ['liga', 'copa', 'continental', 'libertadores', 'europa-league', 'conference', 'mundial-clubes', 'seleccion'];
const fill = (text: string, v: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');

/** Qué celebración toca: juveniles, filiales y el ascenso tienen la suya. */
export function titleOf(st: CareerState, m: Pick<Moment, 'clubId' | 'competitionId'>): TitleId {
  const id = m.competitionId ?? '';
  const youth = !m.clubId.startsWith('nat-') && clubOf(st, m.clubId).tier === 5;
  if (!m.clubId.startsWith('nat-') && clubOf(st, m.clubId).parentId && (id === 'copa' || id.startsWith('filial-'))) return 'filial';
  if (id === 'copa') return youth ? 'copa-juvenil' : 'copa';
  if (id === 'juvenil' || id === 'segunda' || id === 'europa' || id === 'libertadores' || id === 'uel' || id === 'uecl' || id === 'clubes' || id === 'mundial' || id === 'continental') return id;
  return 'liga';
}

/** Guion de la celebración. Null si el momento no es un título. */
export function titleScript(st: CareerState): TitleBeat[] | null {
  const m = st.story?.moments[0];
  if (m?.type !== 'campeon' || !m.competitionId) return null;
  const p = st.player;
  const club = clubOf(st, m.clubId);
  const title = titleOf(st, m);
  const scene = TITLES[title];
  const street = title === 'juvenil' || title === 'copa-juvenil';
  const me: Mate = { look: plainLook(p.appearance), jersey: p.jersey, keeper: p.position === 'POR', me: true };
  const best = [...club.squad].filter((q) => q.id !== p.id).sort((a, b) => b.ovr - a.ovr);
  const mine = p.squadStatus === 'capitan' && !m.clubId.startsWith('nat-');
  const captain = best.find((q) => q.position !== 'POR') ?? best[0]!;
  const others = [captain, ...best.filter((q) => q !== captain).slice(0, 7)];
  const team = [me, ...others.map((q): Mate => ({ look: q.look ?? lookOf(q.id), jersey: q.jersey === p.jersey ? 40 + q.jersey : q.jersey, keeper: q.position === 'POR', me: false }))];
  // La final, si la hubo: rival y marcador desde tu lado.
  const final = st.season.fixtures.filter((f) => f.competitionId === m.competitionId && f.group === undefined && f.score && (f.home === m.clubId || f.away === m.clubId)).sort((a, b) => b.round - a.round)[0];
  const home = final?.home === m.clubId;
  const score = final?.score ? (home ? final.score : [final.score[1], final.score[0]]).join('–') + (final.penalties ? ' y penaltis' : '') : 'Victoria';
  const parent = club.parentId ? clubOf(st, club.parentId) : club;
  const v = {
    parent: parent.identity.name, boss: parent.coachName,
    me: p.name, club: club.identity.name, competition: competitionName(st, m.competitionId, m.clubId.startsWith('nat-') ? null : m.clubId, m.year - 1), year: String(m.year), captain: mine ? p.name : captain.name, coach: club.coachName,
    rival: final ? clubOf(st, home ? final.away : final.home).identity.name : 'un gran rival', score, n: '',
  };
  const base = { title, heading: '', kit: kitOf(clubView(club)), crest: club.identity.name, team };
  const beats: TitleBeat[] = [];
  const say = (shot: Place, who: string, text: string, holder: TitleBeat['holder'], extra: Partial<TitleBeat> = {}) => { beats.push({ ...base, shot, who: fill(who, v), text: fill(text, v), holder, ...extra }); };
  const pitch: Place = street ? 'barrio' : title === 'filial' ? 'campo' : 'cesped';
  const points = standings(st, m.competitionId).find((r) => r.clubId === m.clubId)?.points;
  say(pitch, ...scene.before, 'nadie', { heading: `${v.competition} ${m.year}` });
  if (title === 'liga' && points) beats[0]!.text += ` ${points} puntos.`;
  if (mine) say(pitch, 'El equipo', LIFT.captain, 'nadie');
  else {
    say(pitch, 'Locutor', scene.shout, 'capitan', { heading: '¡Campeones!', cheer: 'ovacion' });
    say(pitch, captain.name, p.injury ? LIFT.hurt : LIFT.pass[m.year % 2]!, 'capitan', { heading: '¡Campeones!' });
  }
  say(pitch, mine ? 'Locutor' : p.name, mine ? scene.shout : 'Pesa más de lo que parecía. No la sueltas.', 'yo', { heading: '¡Campeones!', cheer: 'ovacion' });
  const count = st.honours.filter((h) => h.year === m.year && TEAM_TITLES.includes(h.type)).length;
  scene.after.forEach((a, i) => say(a.place, a.who, a.text, 'yo', { heading: '', ...(i === 0 ? { cheer: 'aplauso' as const } : {}) }));
  const last = scene.after.at(-1)!.place;
  if (count > 1) { v.n = String(count); say(last, 'Radio Grada', count === 2 ? LIFT.double : LIFT.many, 'yo'); }
  beats.at(-1)!.replies = PARTY;
  return beats;
}
