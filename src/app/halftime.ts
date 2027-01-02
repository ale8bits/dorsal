import { FLOP_BACK, FLOP_OUT } from '../data/teamtalk.ts';
import { landsWell } from '../engine/match/halftime.ts';
import { HALFTIME_OPTIONS, HALFTIME_OUT, HALFTIME_TEAM, HALFTIME_YOU, type HalftimeForm, type HalftimeOption, type HalftimeScore } from '../data/halftime.ts';
import { HALFTIME_FOUND, HALFTIME_GAIN } from '../config/halftime.ts';
import { FOUND } from '../data/halftime-more.ts';
import { ROLE_OF } from '../config/roles.ts';
import { HALFTIME_ROLE } from '../data/roles.ts';
import { guards } from '../engine/career/roles.ts';
import { lookOf } from '../engine/career/squads.ts';
import { clubOf } from '../engine/career/world.ts';
import { rival } from '../engine/match/geometry.ts';
import type { AttributeKey, CareerState, HalftimeId, KitColors, Look, MatchState, Position, Side } from '../types/index.ts';
import { ATTRIBUTE_NAMES, matchVisuals } from './views.ts';

export type LockerShot = 'entrada' | 'dt' | 'pizarra' | 'tu' | 'grito';
export interface LockerBeat { shot: LockerShot; who: 'dt' | 'tu' | 'equipo'; name: string; text: string; mood: 'calma' | 'bien' | 'mal'; /** Lo que ha cambiado lo que dijiste, y si fue para bien. */ tags?: string; good?: boolean }
type Dressed = { look: Look; jersey: number; keeper: boolean };
/** Una charla de descanso, hable quien hable. `say` aplica la respuesta; `after` cuenta cómo cayó. */
export interface LockerScript {
  intro: LockerBeat[]; options: { label: string; sub: string; fresh: boolean }[]; fresh: string | null; exit: string; say(n: number): void; after(n: number): LockerBeat[];
  set: { kit: KitColors; keeper: KitColors; crest: string; score: string; me: Dressed; coach: Look; coachSuit: string; mates: Dressed[]; dots: { x: number; y: number; me: boolean }[] };
}

/** ¿Toca charla? Solo en tu carrera, contigo en el campo y en un partido de verdad. */
export const halftimeDue = (st: CareerState | null, m: MatchState): st is CareerState =>
  st !== null && st.phase === 'semana' && m.phase === 'descanso' && !m.humans && !m.said && m.pitch.boundary === 'lineas' && m.controlledPlayerId === m.userId && m.userId !== null;

/** Quien defiende oye otras cosas y promete otras. */
export const halftimeRole = (position: Position) => { const role = ROLE_OF[position]; return role === 'POR' ? HALFTIME_ROLE.POR : guards(role) ? HALFTIME_ROLE.DEF : null; };

/** «Equipo: Pase +3, Ritmo −2». */
export const gainsText = (who: string, list: Partial<Record<AttributeKey, number>> | undefined): string => (list ? `${who}: ${(Object.entries(list) as [AttributeKey, number][]).map(([k, v]) => `${ATTRIBUTE_NAMES[k]} ${v > 0 ? '+' : '−'}${Math.abs(v)}`).join(', ')}` : '');
const gains = (id: HalftimeId): string => { const g = HALFTIME_GAIN[id]; return [gainsText('Tú', g?.me), gainsText('Equipo', g?.team)].filter(Boolean).join(' · '); };
/** Una frase de las que se descubren, dicha de una forma u otra. La clave es la que se recuerda. */
const found = (key: string): HalftimeOption => { const [id, n] = key.split(':') as [HalftimeId, string]; const [label, say, back] = FOUND[id]![Number(n)]!; return { id, label, sub: gains(id), say, back, mood: 'bien' }; };
/** La siguiente que nunca te ha salido y, entre las que sí, una para hoy. */
export function sayings(st: CareerState, position: Position, seed: number): { fresh: string | null; known: string | null } {
  const role = ROLE_OF[position];
  const ids = HALFTIME_FOUND[role === 'POR' ? 'POR' : guards(role) ? 'DEF' : 'ATA'];
  const heard = new Set(st.heard ?? []);
  const all = [0, 1].flatMap((n) => ids.map((id) => `${id}:${n}`));
  const known = all.filter((k) => heard.has(k));
  const fresh = all.find((k) => !heard.has(k)) ?? null;
  const other = known.filter((k) => k.split(':')[0] !== fresh?.split(':')[0]);
  return { fresh, known: other.length ? other[(seed >>> 5) % other.length]! : null };
}

/** Lo que se oye en el vestuario según cómo va el partido y cómo vas tú. */
export function halftimeView(st: CareerState, m: MatchState, tell: (id: HalftimeId, fresh: string | null) => void): LockerScript {
  const me = m.players.find((p) => p.id === m.userId)!;
  const [mine, theirs] = [m.teams[me.side].goals, m.teams[rival(me.side)].goals];
  const lead = mine - theirs;
  const pick = <T>(list: readonly T[], salt: number): T => list[((m.seed >>> 4) + salt * 7) % list.length]!;
  const situation: HalftimeScore = lead > 2 ? 'golea' : lead > 0 ? 'gana' : lead < -1 ? 'hundido' : lead < 0 ? 'pierde' : mine ? 'empata' : 'empata0';
  const form: HalftimeForm = me.goals + me.assists > 0 ? 'gol' : me.rating >= 6.6 ? 'bien' : me.rating >= 5.8 ? 'normal' : 'mal';
  const own = halftimeRole(me.position);
  const club = clubOf(st, m.teams[me.side].clubId);
  const other = clubOf(st, m.teams[rival(me.side)].clubId).identity.name;
  const fill = (t: string) => t.replaceAll('{score}', `${mine} a ${theirs}`).replaceAll('{rival}', other).replaceAll('{me}', st.player.name.split(' ')[0]!);
  const dt = { who: 'dt' as const, name: club.coachName };
  const mood = lead < 0 ? 'mal' as const : lead > 0 ? 'bien' as const : 'calma' as const;
  const ids: HalftimeId[] = form === 'mal' ? ['aceptar', 'contestar', 'promesa'] : [lead < 0 ? 'atacar' : lead > 0 ? 'cerrar' : pick(['atacar', 'animar'] as const, 1), lead < 0 ? 'animar' : me.position === 'POR' ? 'animar' : 'balon', me.energy < 60 ? 'calma' : lead > 2 ? 'calma' : 'promesa'];
  // Siempre hay una que no habías visto; y las que ya descubriste vuelven a salir.
  const { fresh, known } = sayings(st, me.position, m.seed);
  const extra = (key: string | null, isNew: boolean) => { if (!key) return []; const x = found(key); return [{ ...x, say: fill(x.say), back: fill(x.back), fresh: isNew }]; };
  const usual = [...new Set(ids)].slice(0, known && form !== 'mal' ? 2 : 3).map((id) => { const x = pick<HalftimeOption>(HALFTIME_OPTIONS[id]!, 2); const mine_ = id === 'promesa' && own ? { ...x, ...own.promise } : x; return { ...mine_, say: fill(mine_.say), back: fill(mine_.back), fresh: false }; });
  const options = [...usual, ...(form !== 'mal' ? extra(known, false) : []), ...extra(fresh, true)];
  const visuals = matchVisuals(st, m);
  const short = (side: Side) => clubOf(st, m.teams[side].clubId).identity.shortName;
  return {
    intro: [
      { shot: 'entrada', ...dt, text: fill(pick(HALFTIME_TEAM[situation], 0)), mood },
      { shot: form === 'mal' ? 'dt' : 'pizarra', ...dt, text: fill(pick(own?.[form] ?? HALFTIME_YOU[form], 3)), mood: form === 'mal' ? 'mal' : mood },
    ] as LockerBeat[],
    options, fresh, exit: 'Volver al campo',
    say: (n) => tell(options[n]!.id, fresh),
    after: (n): LockerBeat[] => { const o = options[n]!; const ok = landsWell(m, o.id); return [
      { shot: 'tu', who: 'tu', name: st.player.name, text: o.say, mood: o.mood === 'mal' ? 'mal' : 'bien' },
      { shot: 'dt', ...dt, text: ok ? o.back : fill(pick(FLOP_BACK, 6)), mood: ok ? o.mood : 'mal', good: ok, tags: ok ? gains(o.id) || o.sub : 'No ha caído bien: sale al revés.' },
      ok ? { shot: 'grito', who: 'equipo', name: 'El vestuario', text: pick(HALFTIME_OUT, 5), mood: 'bien' } : { shot: 'entrada', who: 'equipo', name: 'El vestuario', text: pick(FLOP_OUT, 5), mood: 'mal' },
    ]; },
    set: {
      kit: visuals.kits[me.side], keeper: visuals.keepers[me.side], crest: club.identity.shortName, score: `${short('local')} ${m.teams.local.goals} – ${m.teams.visitante.goals} ${short('visitante')}`,
      me: { look: me.look, jersey: me.jersey, keeper: me.position === 'POR' }, coach: lookOf(club.coachName), coachSuit: '#232b3d',
      mates: m.players.filter((p) => p.side === me.side && p !== me).map((p) => ({ look: p.look, jersey: p.jersey, keeper: p.position === 'POR' })),
      dots: m.players.filter((p) => p.side === me.side).map((p) => ({ x: p.slot.x, y: p.slot.y, me: p === me })),
    },
  };
}
