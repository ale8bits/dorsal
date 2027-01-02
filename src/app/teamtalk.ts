import { surname } from '../config/names.ts';
import { SPEECH, SPEECH_RULES } from '../config/teamtalk.ts';
import { AIDE_NOTES, AIDE_OPENS, CAPTAIN_SAYS, SPEECHES, TALK_OUT } from '../data/teamtalk.ts';
import { clubOf } from '../engine/career/world.ts';
import { rival } from '../engine/match/geometry.ts';
import { highest, lowest, speechOdds, teamTalk } from '../engine/match/teamtalk.ts';
import type { CareerState, MatchState, Side, SpeechId } from '../types/index.ts';
import { gainsText, type LockerBeat, type LockerScript } from './halftime.ts';
import { voicesOf } from './scenes-dt.ts';
import { matchVisuals } from './views.ts';

const IDS = Object.keys(SPEECHES) as SpeechId[];
export const sideOf = (st: CareerState, m: MatchState): Side => (m.teams.local.clubId === st.manager!.clubId ? 'local' : 'visitante');
const risk = (odds: number): string => (odds >= 0.66 ? 'Suele funcionar' : odds >= 0.48 ? 'Puede salir mal' : 'Muy arriesgado');
/** Las cuatro charlas que se te ocurren hoy: siempre una segura, una arriesgada y la de quien peor está si hace falta. */
export function speechesFor(st: CareerState, m: MatchState, side: Side): { id: SpeechId; odds: number }[] {
  const recent = st.manager!.spoke ?? [];
  const all = IDS.map((id) => ({ id, odds: speechOdds(m, side, id, recent) })).sort((a, b) => b.odds - a.odds);
  const turn = (m.seed >>> 6) % 3;
  const need = lowest(m, side).rating < 5.9 ? all.filter((x) => x.id === 'confianza') : [];
  const list = [...new Set([...need, all[turn % 2]!, all[2 + turn]!, all[all.length - 1 - turn]!, ...all])].slice(0, 4);
  return IDS.flatMap((id) => list.filter((x) => x.id === id));
}
/** Lo que más llama la atención de la primera parte. */
function notesFor(m: MatchState, side: Side): string[] {
  const [mine, theirs] = [m.teams[side].stats, m.teams[rival(side)].stats];
  const whole = mine.possessionSeconds + theirs.possessionSeconds;
  const ball = whole ? Math.round(mine.possessionSeconds / whole * 100) : 50;
  const men = m.players.filter((p) => p.side === side && !p.sentOff);
  const say = (id: keyof typeof AIDE_NOTES, v: { who?: string; n?: number } = {}) => AIDE_NOTES[id].replace('{who}', v.who ?? '').replace('{n}', String(v.n ?? ''));
  const weak = lowest(m, side), best = highest(m, side);
  const booked = men.find((p) => p.yellow), tired = [...men].filter((p) => p.position !== 'POR').sort((a, b) => a.energy - b.energy)[0];
  return [
    ...(mine.shotsOnTarget === 0 ? [say('sinTiro')] : []), ...(theirs.shots >= 6 ? [say('nosTiran', { n: theirs.shots })] : []), ...(ball < 42 ? [say('pocaBola', { n: ball })] : ball > 60 ? [say('dominio', { n: ball })] : []),
    ...(tired && tired.energy < 62 ? [say('cansado', { who: tired.name })] : []), ...(booked ? [say('amarilla', { who: booked.name })] : []), ...(weak.rating < 5.9 ? [say('perdido', { who: weak.name })] : []), say('figura', { who: best.name }),
  ];
}
/** La charla del entrenador: te cuentan cómo está el vestuario, hablas tú y se ve cómo cae. */
export function speechView(st: CareerState, m: MatchState): LockerScript {
  const side = sideOf(st, m);
  const club = clubOf(st, m.teams[side].clubId);
  const voices = voicesOf(st, club);
  const [mine, theirs] = [m.teams[side].goals, m.teams[rival(side)].goals];
  const at = 1 - Math.sign(mine - theirs);
  const pick = <T>(list: readonly T[], salt: number): T => list[((m.seed >>> 4) + salt * 7) % list.length]!;
  const men = m.players.filter((p) => p.side === side && !p.sentOff);
  const capi = men.find((p) => p.name === voices.capi?.name) ?? [...men].sort((a, b) => b.skill.positioning - a.skill.positioning)[0]!;
  const one = lowest(m, side).name;
  const fill = (t: string) => t.replaceAll('{score}', `${mine} a ${theirs}`).replaceAll('{one}', one);
  const mood = at === 0 ? 'bien' as const : at === 2 ? 'mal' as const : 'calma' as const;
  const list = speechesFor(st, m, side);
  const seen = notesFor(m, side);
  const visuals = matchVisuals(st, m);
  const aide = voices.ayudante!.name;
  const short = (s: Side) => clubOf(st, m.teams[s].clubId).identity.shortName;
  return {
    exit: 'Sin charla', fresh: null,
    intro: [
      { shot: 'entrada', who: 'equipo', name: aide, text: `${fill(pick(AIDE_OPENS[at]!, 0))} ${seen[(m.seed >>> 9) % Math.min(2, seen.length)]}`, mood },
      { shot: 'tu', who: 'equipo', name: capi.name, text: pick(CAPTAIN_SAYS[at]!, 1), mood },
    ],
    options: list.map(({ id, odds }) => ({ label: fill(SPEECHES[id].label).replace(one, surname(one)), sub: `${SPEECHES[id].aim} · ${risk(odds)}`, fresh: false })),
    say: (n) => {
      const { id } = list[n]!;
      teamTalk(m, side, id, st.manager!.spoke);
      st.manager!.spoke = [id, ...(st.manager!.spoke ?? [])].slice(0, SPEECH_RULES.recent);
    },
    after: (n): LockerBeat[] => {
      const { id } = list[n]!;
      const s = SPEECHES[id];
      const good = m.speech?.good === true;
      const loud = id === 'bronca' || id === 'reto';
      return [
        { shot: id === 'pizarra' ? 'pizarra' : 'dt', who: 'tu', name: st.manager!.name, text: fill(pick(s.say[at]!, 2)), mood: loud ? 'mal' : id === 'aplauso' ? 'bien' : 'calma' },
        { shot: 'tu', who: 'equipo', name: 'El vestuario', text: fill(pick(good ? s.good : s.bad, 3)), mood: good ? 'bien' : 'mal', tags: speechTags(m), good },
        { shot: good ? 'grito' : 'entrada', who: 'equipo', name: 'El vestuario', text: pick(good ? TALK_OUT.good : TALK_OUT.bad, 5), mood: good ? 'bien' : 'mal' },
      ];
    },
    set: {
      kit: visuals.kits[side], keeper: visuals.keepers[side], crest: club.identity.shortName, score: `${short('local')} ${m.teams.local.goals} – ${m.teams.visitante.goals} ${short('visitante')}`,
      me: { look: capi.look, jersey: capi.jersey, keeper: capi.position === 'POR' }, coach: voices.yo!.look!, coachSuit: '#232b3d',
      mates: men.filter((p) => p !== capi).map((p) => ({ look: p.look, jersey: p.jersey, keeper: p.position === 'POR' })),
      dots: men.map((p) => ({ x: p.slot.x, y: p.slot.y, me: false })),
    },
  };
}
/** Lo que ha cambiado la charla, en una línea. */
export function speechTags(m: MatchState): string {
  if (!m.speech) return '';
  const { id, good, who } = m.speech;
  const e = good ? SPEECH[id].good : SPEECH[id].bad;
  const name = surname(m.players.find((p) => p.id === who)?.name ?? '');
  return [gainsText('Equipo', e.team), e.energy ? `Energía ${e.energy > 0 ? '+' : '−'}${Math.abs(e.energy)}` : '', who ? gainsText(name, e.one) : ''].filter(Boolean).join(' · ');
}
