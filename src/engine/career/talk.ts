import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, DramaEffects, SquadPlayer, Talk, TalkKind, Temper } from '../../types/index.ts';
import { characterOf, TEMPER_OF, topTrait } from './character.ts';
import { applyEffects } from './drama.ts';
import { guards, roleOf } from './roles.ts';
import { leanByTone } from './persona.ts';
import { befriend, memoryOf, pledge } from './memory.ts';
import { matchStory } from './matchstory.ts';
import { clubOf, draw, pick } from './world.ts';
import { shuffled } from './schedule.ts';

const T = BALANCE_CONFIG.talks;
const TEMPERS: readonly Temper[] = ['exigente', 'cercano', 'estratega', 'orgulloso'];

/** Conversación en curso. Vive en la sesión: si recargas a medias, no gastas el hueco. */
export interface Conversation {
  kind: TalkKind;
  rounds: { talk: Talk; who: string; temper: Temper; order: number[] }[];
  step: number;
  /** Respuesta dada en la ronda actual, a la espera de "Seguir". */
  answer: { option: number; fit: -1 | 0 | 1; effects: DramaEffects; pledged: boolean } | null;
}

const temperOf = (name: string): Temper => TEMPERS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TEMPERS.length]!;

/** Apunta lo que ya salió; solo lo reciente. */
export function remember(st: CareerState, ids: string[]): void { st.asked = [...(st.asked ?? []).filter((x) => !ids.includes(x)), ...ids].slice(-T.memory); }
/** A los conocidos se les habla según cómo son. */
function temperFor(q: SquadPlayer, st: CareerState): Temper { const c = characterOf(q, st.date); return c.known ? TEMPER_OF[topTrait(c)] : temperOf(q.name); }

/** Tu último partido, contado: qué clase de preguntas tocan y lo que hay que rellenar en ellas. */
function lately(st: CareerState): { tags: Set<string>; vars: Record<string, string> } {
  const r = st.lastReport;
  if (!r?.sheet) return { tags: new Set(), vars: {} };
  const home = r.home === st.player.clubId;
  if (!home && r.away !== st.player.clubId) return { tags: new Set(), vars: {} };
  const side = home ? 'local' as const : 'visitante' as const;
  const told = matchStory(r.sheet, r.score, side, r.penalties ? r.penalties === st.player.clubId : null);
  const [mine, theirs] = home ? r.score : [r.score[1], r.score[0]];
  const tags = new Set<string>(told.id ? [told.id] : []);
  if (told.id && told.key?.side === side && told.key.who === st.player.name) tags.add('mio');
  if (guards(roleOf(st)) && r.minutes > 0) {
    if (theirs === 0) tags.add('atras-cero');
    else if (told.key && told.key.side !== side && told.minute >= 86) tags.add('atras-tarde');
    else if (mine > theirs) tags.add('atras-gana');
    else if (mine < theirs && theirs >= 2) tags.add('atras-pierde');
  }
  return { tags, vars: { rival: clubOf(st, home ? r.away : r.home).identity.name, score: r.score.join('-'), when: told.when } };
}
const STORIES = 2;
/** Qué charlas encajan con lo que acaba de pasarte. */
function fits(st: CareerState, t: Talk): boolean {
  const r = st.lastReport;
  if (!t.when) return true;
  if (!r) return false;
  const mine = r.home === st.player.clubId ? 0 : 1;
  const diff = r.score[mine]! - r.score[1 - mine]!;
  switch (t.when) {
    case 'victoria': return diff > 0;
    case 'derrota': return diff < 0;
    case 'gol': return r.goals > 0;
    case 'poco': return r.minutes < 45;
    case 'portero': return roleOf(st) === 'POR';
    case 'encajado': return roleOf(st) === 'POR' && r.minutes > 0 && r.score[1 - mine]! > 0;
    case 'defensa': return guards(roleOf(st)) && roleOf(st) !== 'POR';
    case 'cero': return guards(roleOf(st)) && r.minutes > 0 && r.score[1 - mine] === 0;
  }
}

export function startTalk(st: CareerState, kind: TalkKind, talks: readonly Talk[]): Conversation {
  const rng = draw(st, 'drama');
  const club = clubOf(st, st.player.clubId);
  const last = kind === 'prensa' ? lately(st) : { tags: new Set<string>(), vars: {} as Record<string, string> };
  const bag = talks.filter((t) => t.kind === kind && (t.after ? last.tags.has(t.after) : fits(st, t)));
  // Lo que viene a cuento sale antes que lo genérico.
  // Y antes que nada, lo que nunca te han preguntado; si ya salió todo, lo más antiguo.
  const order = (t: Talk) => { const at = st.asked?.lastIndexOf(t.id) ?? -1; return at >= 0 ? at : t.when ? -2 : -1; };
  const sorted = shuffled(rng, bag).sort((a, b) => order(a) - order(b));
  // Del último partido, dos; el resto, de lo demás.
  const fresh = sorted.filter((t) => t.after).slice(0, STORIES);
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (_, k: string) => last.vars[k] ?? '');
  const chosen = [...fresh, ...sorted.filter((t) => !t.after)].slice(0, T.rounds[kind]).map((t) => (t.after ? { ...t, text: fill(t.text), options: t.options.map((o) => ({ ...o, label: fill(o.label) })) } : t));
  remember(st, chosen.map((t) => t.id));
  // Tu amigo siempre se sienta contigo.
  const pal = memoryOf(st).friend?.id;
  const mates = shuffled(rng, club.squad).sort((a, b) => Number(b.id === pal) - Number(a.id === pal));
  return {
    kind, step: 0, answer: null,
    rounds: shuffled(rng, chosen).map((talk, i) => {
      const mate = kind === 'vestuario' ? mates[i]! : null;
      const who = kind === 'hablar-dt' ? club.coachName : mate ? mate.name : talk.who ?? pick(rng, T.reporters);
      return { talk, who, temper: mate ? temperFor(mate, st) : temperOf(who), order: shuffled(rng, talk.options.map((_, k) => k)) };
    }),
  };
}

/** Elige una respuesta. El mismo tono cae distinto según con quién hables. */
export function answerTalk(st: CareerState, c: Conversation, option: number): boolean {
  const round = c.rounds[c.step];
  const o = round?.talk.options[option];
  if (!round || !o || c.answer) return false;
  let fit: -1 | 0 | 1 = 0;
  let effects: DramaEffects;
  if (c.kind === 'hablar-dt' || c.kind === 'vestuario') {
    fit = T.fit[round.temper][o.tone];
    const by = T.gain[c.kind][fit + 1]!;
    effects = { [c.kind === 'hablar-dt' ? 'coach' : 'dressingRoom']: by, ...(fit !== 0 ? { morale: fit * 2 } : {}) };
  } else effects = { ...(c.kind === 'prensa' ? T.press[o.tone] : {}), ...o.effects };
  applyEffects(st, effects);
  if (c.kind === 'vestuario' && fit === 1) befriend(st, round.who);
  // Lo que se dice con ambición se apunta. El DT solo lo toma como promesa si le gustó.
  const pledged = o.tone === 'ambicioso' && (c.kind === 'prensa' || (c.kind === 'hablar-dt' && fit === 1)) && pledge(st, c.kind === 'prensa' ? 'prensa' : 'dt', round.who);
  leanByTone(st, o.tone);
  c.answer = { option, fit, effects, pledged };
  return true;
}
/** Pasa a la siguiente pregunta; false cuando ya no quedan. */
export function nextTalk(c: Conversation): boolean {
  if (!c.answer) return true;
  c.answer = null;
  c.step++;
  return c.step < c.rounds.length;
}
