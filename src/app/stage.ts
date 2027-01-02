import type { Actor, CareerState, Club, Cue, KitColors, Look, Role, SceneBeat, Script, SetId, SheetEvent, SquadPlayer, Tag, Ticker, Wear, MatchReport } from '../types/index.ts';
import { lookOf } from '../engine/career/squads.ts';
import { clubOf } from '../engine/career/world.ts';
import { RETOLD } from '../data/retold.ts';
import { clubView, kitOf } from './views.ts';

/** Una voz del reparto: cómo se llama en pantalla y qué cara tiene. Sin cara, solo se oye. */
export interface Voice { name: string; look?: Look; wear?: Wear; color?: string; /** Futbolista: de corto donde toca. */ jersey?: number; keeper?: boolean; note?: string }
export type Voices = Record<string, Voice>;
/** Una escena lista para verse. `big`: de las que marcan una carrera. `must`: no se puede saltar sin contestar. */
export interface Scene {
  beats: SceneBeat[]; big: boolean; must?: true;
  /** Qué pasa al contestar: más escena, o una orden del juego. */
  reply?(id: string): SceneBeat[] | { run: string };
  /** Tocas una casilla del papel: el mismo plano, con los números cambiados. */
  tune?(id: string): SceneBeat;
  done?(): void;
}

export const fill = (text: string, v: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? '');
export const pickBy = <T>(list: readonly T[], n: number): T => list[Math.abs(Math.round(n)) % list.length]!;
export const lower = (t: string): string => t.replace(/^./, (c) => c.toLowerCase());
export const seedOf = (id: string): number => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** En estos sitios un futbolista va de corto. */
const SHORTS: readonly SetId[] = ['vestuario', 'campo', 'estadio'];
const COATS = ['#6b5a44', '#7a3b3b', '#3f5c4b', '#51466f', '#8a6d3b', '#2f5d62'];

/** Las caras que un club tiene siempre: las mismas en la mesa de negociación, en el palco y en la calle. */
export function clubVoices(club: Club, captain?: string): Voices {
  const n = seedOf(club.id);
  const best = [...club.squad].filter((q) => q.id !== 'user').sort((a, b) => b.ovr - a.ovr);
  const capi = best.find((q) => q.id === captain) ?? best.find((q) => q.position !== 'POR') ?? best[0];
  // Nadie hace dos papeles en la misma escena.
  const young = best.filter((q) => q !== capi).sort((a, b) => b.birth.year - a.birth.year);
  const others = best.filter((q) => q !== capi && q !== young[0]);
  const { primaryColor } = club.identity;
  return {
    presi: { name: `Presidente del ${club.identity.name}`, look: { skin: (n >>> 7) % 3, hair: 0, hairColor: 0 }, wear: 'traje' },
    director: { name: 'Director deportivo', look: { skin: n % 4, hair: 1 + (n >>> 3) % 2, hairColor: (n >>> 5) % 4 }, wear: 'traje', color: '#3a3f55' },
    ...(capi ? { capi: squadVoice(capi) } : {}), ...(young[0] ? { joven: squadVoice(young[0]) } : {}), ...(others[0] ? { j1: squadVoice(others[0]) } : {}), ...(others[1] ? { j2: squadVoice(others[1]) } : {}),
    médico: { name: 'Médico del club', look: { skin: (n >>> 2) % 5, hair: 2, hairColor: (n >>> 4) % 5 }, wear: 'bata' },
    hincha: { name: 'Hincha', look: { skin: (n >>> 6) % 6, hair: (n >>> 8) % 7, hairColor: (n >>> 9) % 5 }, wear: 'calle', color: primaryColor },
    agente: { name: 'Tu agente', look: { skin: 2, hair: 5, hairColor: 1 }, wear: 'traje', color: '#5a2f4a' },
    llamada: { name: 'Al teléfono' }, radio: { name: 'Radio Grada' },
  };
}
export const squadVoice = (q: Pick<SquadPlayer, 'id' | 'name' | 'jersey' | 'position' | 'look'>): Voice => ({ name: q.name, look: q.look ?? lookOf(q.id), jersey: q.jersey, keeper: q.position === 'POR', color: pickBy(COATS, seedOf(q.id)) });

/** Convierte un guion en planos: recuerda el sitio, quién está y qué lleva cada uno. */
export class Stage {
  private readonly voices: Voices;
  private readonly vars: Record<string, string>;
  private readonly now: { kit: KitColors; crest: string };
  private readonly past: { kit: KitColors; crest: string };
  private at: SetId = 'casa';
  private cast: readonly string[] = [];
  private mood: { night?: boolean; rain?: boolean; confetti?: boolean } = {};
  private holds: NonNullable<Cue['holds']> = {};
  private old = false;
  private lines = 0;
  constructor(club: Club, voices: Voices, vars: Record<string, string> = {}, before: Club = club) {
    const look = (c: Club) => { const v = clubView(c); return { kit: kitOf(v), crest: v.short }; };
    this.voices = voices; this.vars = vars; this.now = look(club); this.past = look(before);
  }
  /** Cuántas veces has visto cada escena desde que abriste el juego. */
  private static readonly seen = new Map<string, number>();
  /** Una escena repetida es la misma, pero no se dice igual. */
  private retell(script: Script): Script {
    const out = [...script];
    script.forEach((c, i) => {
      const others = RETOLD.get(c.say);
      if (!others) return;
      const from = Stage.seen.get(c.say) ?? seedOf(`${c.say}${this.vars.year ?? ''}${this.vars.me ?? ''}`);
      Stage.seen.set(c.say, from + 1);
      others[(from % (others.length + 1)) - 1]?.forEach((say, k) => { if (say) out[i + k] = { ...out[i + k]!, say }; });
    });
    return out;
  }
  /** Un texto suelto, con los nombres puestos. */
  say(text: string): string { return fill(text, this.vars); }
  play(script: Script, more: Record<string, string> = {}): SceneBeat[] { return this.retell(script).map((c) => this.beat(c, { ...this.vars, ...more })); }
  private beat(c: Cue, v: Record<string, string>): SceneBeat {
    if (c.at) { this.at = c.at; this.mood = {}; this.holds = {}; this.old = c.before === true; this.lines = 0; }
    if (c.with) this.cast = c.with;
    if (c.holds) this.holds = c.holds;
    for (const k of ['night', 'rain', 'confetti'] as const) if (c[k] !== undefined) this.mood[k] = c[k];
    const voice = c.by ? this.voices[c.by] : undefined;
    const seen = c.by !== undefined && this.cast.includes(c.by) && voice?.look !== undefined;
    const shot = c.shot ?? (seen && this.lines > 0 ? 'cerca' : 'medio');
    this.lines++;
    const note = c.note ?? voice?.note;
    return {
      set: this.at, shot, who: voice?.name ?? '', ...(seen ? { speaker: c.by! } : {}), text: fill(c.say, v), ...(note ? { note } : {}), cast: this.cast.flatMap((id) => this.role(id, c)),
      ...(this.old ? this.past : this.now), ...(c.title ? { title: fill(c.title, v) } : {}), ...this.mood, ...(c.sound ? { sound: c.sound } : {}), ...(c.ask ? { replies: [...c.ask] } : {}),
    };
  }
  private role(id: string, c: Cue): Role[] {
    const v = this.voices[id];
    if (!v?.look) return [];
    const player = v.jersey !== undefined;
    const wear: Wear = v.wear ?? (player && SHORTS.includes(this.at) ? 'corto' : this.at === 'bus' || this.at === 'pasillo' ? 'chandal' : 'calle');
    const actor: Actor = { id, look: v.look, wear, ...(v.color && wear !== 'corto' && wear !== 'chandal' ? { color: v.color } : {}), ...(player ? { jersey: v.jersey!, keeper: v.keeper === true } : {}) };
    const [pose, holds] = [c.pose?.[id], this.holds[id]];
    return [{ actor, ...(pose ? { pose } : {}), ...(c.enter?.includes(id) ? { enter: true as const } : {}), ...(holds ? { holds } : {}) }];
  }
}

/** Marcador que corre: goles y tarjetas de un partido ya jugado. */
export function tickerOf(st: CareerState, r: MatchReport, mine: string, me?: string): Ticker {
  const name = (id: string) => clubOf(st, id).identity.name;
  const side = r.home === mine ? 'local' : 'visitante';
  const sheet: SheetEvent[] = r.sheet ?? [];
  const goals = sheet.filter((e) => e.type === 'gol').map((e) => ({ minute: e.minute, side: (e.side === 'local' ? 0 : 1) as 0 | 1, who: e.who, mine: me !== undefined ? e.me === true || e.who === me : e.side === side }));
  // Guardados sin ficha de goles: se reparten para que el marcador llegue a donde debe.
  if (goals.length !== r.score[0] + r.score[1]) {
    goals.length = 0;
    r.score.forEach((n, i) => { for (let k = 0; k < n; k++) goals.push({ minute: Math.round(90 * (k + 1) / (n + 1)) + i * 3, side: i as 0 | 1, who: name(i ? r.away : r.home), mine: (i ? r.away : r.home) === mine }); });
  }
  goals.sort((a, b) => a.minute - b.minute);
  const last = Math.max(90, ...sheet.map((e) => e.minute));
  return { home: name(r.home), away: name(r.away), end: last > 105 ? 120 : last > 95 ? 95 : 90, goals, other: sheet.filter((e) => e.type === 'roja' || e.type === 'amarilla' && e.me).map((e) => ({ minute: e.minute, text: `${e.type === 'roja' ? 'Roja' : 'Amarilla'} a ${e.who}` })) };
}
/** Cómo fue el partido desde tu lado: goles tuyos menos suyos y si te eliminaron. */
export function marginOf(r: MatchReport, mine: string): number {
  const d = (r.score[0] - r.score[1]) * (r.home === mine ? 1 : -1);
  return d || (r.penalties ? (r.penalties === mine ? 0.5 : -0.5) : 0);
}
export const moodOf = (d: number): 'gana' | 'golea' | 'empata' | 'pierde' | 'cae' => (d >= 3 ? 'golea' : d > 0 ? 'gana' : d === 0 ? 'empata' : d > -3 ? 'pierde' : 'cae');
export const plus = (name: string, v: number): Tag[] => (Math.abs(v) < 0.5 ? [] : [{ text: `${name} ${v > 0 ? '+' : '−'}${Math.abs(Math.round(v))}`, good: v > 0 }]);
