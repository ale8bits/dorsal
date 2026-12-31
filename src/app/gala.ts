import { AWARDS, CARPET, HOME, HOME_END, HOST, LOST, RIVAL, SPEECH, type Reply } from '../data/gala.ts';
import { clubOf } from '../engine/career/world.ts';
import type { Award, AwardId, CareerState, Look, Nominee } from '../types/index.ts';
import { clubView } from './views.ts';

/** Una cara en escena: `suit` es el color del traje. */
export interface Cast { look: Look; suit: string; me: boolean }
export type Shot = 'alfombra' | 'casa' | 'sala' | 'pantalla' | 'premio' | 'butaca';
export interface Beat {
  shot: Shot; who: string; text: string;
  award?: AwardId; title?: string;
  /** Pantalla: los nominados, o los nombres del once. */
  faces?: { name: string; club: string; note: string; cast: Cast }[]; names?: string[];
  /** Premio: quién sube. */
  winner?: Cast; cheer?: 'aplauso' | 'ovacion';
  replies?: readonly Reply[];
  /** Aquí empieza el Balón de Oro. */
  peak?: true;
}

const SUITS = ['#1b2433', '#3a1f2b', '#20362f', '#2b2b30', '#43331f', '#1f2f4a'];
const fill = (text: string, v: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
const pickBy = <T>(list: readonly T[], n: number): T => list[Math.abs(n) % list.length]!;

/** El guion de la noche, de la alfombra al último aplauso. Null si no hay gala entera (guardados antiguos). */
export function galaScript(st: CareerState): Beat[] | null {
  const m = st.story?.moments[0];
  if (m?.type !== 'gala' || !m.gala) return null;
  const { awards, eleven, invited } = m.gala;
  const p = st.player;
  const club = (id: string) => clubOf(st, id).identity.name;
  const base = { me: p.name, club: club(p.clubId), year: String(m.year), rival: st.story!.nemesis.name };
  const { skin, hair, hairColor } = p.appearance;
  const mine: Cast = { look: { skin, hair, hairColor }, suit: SUITS[0]!, me: true };
  const cast = (n: Nominee): Cast => (n.me ? mine : { look: n.look, suit: SUITS[(n.name.length + n.jersey) % SUITS.length]!, me: false });
  const note = (a: Award, n: Nominee): string => (a.id === 'club' || a.id === 'entrenador' ? '' : a.id === 'yashin' ? `${n.sheets} a cero` : a.id === 'bota-de-oro' ? `${n.goals} goles` : `${n.goals} G · ${n.assists} A`);
  const nominated = awards.some((a) => a.nominees.some((n) => n.me));
  const beats: Beat[] = [];
  const say = (shot: Shot, who: string, text: string, extra: Partial<Beat> = {}, v: Record<string, string> = {}) => { beats.push({ shot, who, text: fill(text, { ...base, ...v }), ...extra }); };

  if (invited) say('alfombra', 'Prensa', pickBy(nominated ? CARPET.nominado : CARPET.invitado, m.year), { replies: CARPET.replies, winner: mine });
  else { const [who, text] = pickBy(HOME, m.year); say('casa', who, text, { winner: mine }); }
  say('sala', HOST.name, pickBy(HOST.open, m.year), { cheer: 'aplauso' });
  for (const a of awards) {
    const top = a.id === 'balon-de-oro';
    const t = AWARDS[a.id];
    const first = a.nominees[0]!;
    // Se leen por orden alfabético: el orden no destripa quién gana.
    const read = [...a.nominees].sort((x, y) => x.name.localeCompare(y.name));
    const v = { award: t.name, a: read[0]!.name, b: read[1]!.name, c: read[2]!.name, winner: first.name, n: String(first.goals) };
    const faces = read.map((n) => ({ name: n.name, club: a.id === 'club' ? '' : club(n.clubId), note: note(a, n), cast: cast(n) }));
    if (top) say('pantalla', HOST.name, HOST.eleven, { title: 'Once del Año', names: eleven.map((e) => `${e.position} · ${e.name}`), cheer: 'aplauso' });
    say('pantalla', HOST.name, t.intro, { award: a.id, title: t.name, faces, ...(top ? { peak: true as const } : {}) }, v);
    if (top) {
      const last = [a.nominees[0]!, a.nominees[1]!].sort((x, y) => x.name.localeCompare(y.name));
      say('butaca', HOST.name, HOST.drum, { faces: last.map((n) => ({ name: n.name, club: club(n.clubId), note: '', cast: cast(n) })), award: a.id }, { a: last[0]!.name, b: last[1]!.name });
    }
    say('sala', HOST.name, HOST.envelope, { award: a.id, title: t.name }, v);
    const rival = !first.me && first.name === base.rival;
    const winner = cast(first);
    const stage = { award: a.id, title: first.name, winner };
    if (first.me && top) say('premio', p.name, 'La sala en pie. El micrófono espera.', { ...stage, cheer: 'ovacion', replies: SPEECH });
    else say('premio', a.id === 'club' ? `Capitán de ${first.name}` : first.name, rival && top ? RIVAL.line : t.won, { ...stage, cheer: top ? 'ovacion' : 'aplauso', ...(rival && top && invited ? { replies: RIVAL.replies } : {}) }, v);
    if (!first.me && a.nominees.some((n) => n.me) && !(rival && top)) say(invited ? 'butaca' : 'casa', p.name, pickBy(LOST, m.year + a.id.length), { winner: mine, faces: a.nominees.filter((n) => n.me).map((n) => ({ name: n.name, club: '', note: '', cast: mine })) });
  }
  if (invited) say('sala', HOST.name, HOST.close, { cheer: 'aplauso' });
  else say('casa', p.name, pickBy(HOME_END, m.year), { winner: mine });
  return beats;
}
/** Colores del club para el confeti. */
export const galaColors = (st: CareerState): [string, string] => { const c = clubView(clubOf(st, st.player.clubId)); return [c.primary, c.secondary]; };
