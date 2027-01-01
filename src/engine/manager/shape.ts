import { characterOf } from '../career/character.ts';
import { TEAM } from '../../config/team.ts';
import type { CareerState, ChatTone, Club, KnockId, MatchState, SheetEvent, Side } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { dt, myClub, note, pct } from './core.ts';
import { freshShape, levelOfStaff, shapeOf } from './lineup.ts';

const S = TEAM.shape;
/** Todos los de tu plantilla tienen ficha, y nadie más. */
export function syncShape(st: CareerState): void {
  const m = dt(st);
  const club = myClub(st);
  m.shape = Object.fromEntries((club?.squad ?? []).map((q) => [q.id, m.shape[q.id] ?? freshShape()]));
}
export interface Played { minutes: Map<string, number>; ratings: Map<string, number>; hurt: Set<string> }
/** Quién jugó y cuánto, en un partido de verdad. */
export function playedLive(match: MatchState, side: Side): Played {
  const all = [...match.players, ...match.teams[side].replaced].filter((p) => p.side === side);
  const left = new Map(match.events.filter((e) => e.type === 'cambio' && e.side === side).map((e) => [e.outId, e.minute]));
  return {
    minutes: new Map(all.map((p) => [p.id, clamp((left.get(p.id) ?? 90) - (p.enteredAt ?? 0), 1, 90)])), ratings: new Map(all.map((p) => [p.id, p.rating])),
    hurt: new Set(match.events.filter((e) => e.side === side && (e.type === 'lesion' || (e.type === 'cambio' && e.hurt))).map((e) => (e.type === 'cambio' ? e.outId! : e.playerId!)).filter(Boolean)),
  };
}
/** Lo mismo, sacado de la ficha de uno simulado. */
export function playedSim(club: Club, starters: readonly string[], sheet: readonly SheetEvent[], side: Side, sign: number, rng: Rng): Played {
  const idOf = (name: string | undefined) => club.squad.find((q) => q.name === name)?.id;
  const minutes = new Map(starters.map((id) => [id, 90]));
  const ratings = new Map<string, number>();
  for (const e of sheet) {
    if (e.side !== side || e.type !== 'cambio') continue;
    const [on, off] = [idOf(e.who), idOf(e.other)];
    if (off && minutes.has(off)) minutes.set(off, Math.max(1, e.minute - (90 - minutes.get(off)!)));
    if (on) minutes.set(on, 90 - e.minute);
  }
  for (const id of minutes.keys()) {
    const name = club.squad.find((q) => q.id === id)?.name;
    const did = sheet.reduce((n, e) => n + (e.side === side && e.type === 'gol' ? (e.who === name ? 0.9 : e.other === name ? 0.5 : 0) : 0), 0);
    ratings.set(id, clamp(S.usual + sign * 0.45 + did + (rng() - 0.5) * 1.3, 3, 10));
  }
  return { minutes, ratings, hurt: new Set() };
}
function injure(st: CareerState, id: string, name: string, rng: Rng): void {
  const m = dt(st);
  const list = Object.entries(TEAM.knocks) as [KnockId, readonly [number, number, number]][];
  let r = rng() * list.reduce((n, [, [w]]) => n + w, 0);
  const [what, [, lo, hi]] = list.find(([, [w]]) => (r -= w) <= 0) ?? list[0]!;
  const left = Math.max(1, Math.round((lo + rng() * (hi - lo)) * (1 - levelOfStaff(m, 'medico') * TEAM.staff.heal)));
  m.shape[id]!.out = { left, what };
  note(st, 'lesion', { who: name, what, n: String(left) });
}
/** Tras cada fecha: cansancio, forma, ánimo, tarjetas, lesiones y lo que se recuperan. `played` es `null` si no jugaste. */
export function turnShape(st: CareerState, played: Played | null, sheet: readonly SheetEvent[], side: Side, sign: number, weeks: number, rng: Rng): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return;
  syncShape(st);
  const W = TEAM.work[m.plan.work];
  const press = m.plan.dials.press;
  const [body, medicSafe] = [levelOfStaff(m, 'fisico'), 1 - levelOfStaff(m, 'fisico') * TEAM.staff.safe];
  const top = new Set([...club.squad].sort((a, b) => b.ovr - a.ovr).slice(0, 13).map((q) => q.id));
  for (const q of club.squad) {
    const s = m.shape[q.id]!;
    const age = ageAt(q.birth, st.date);
    const mins = played?.minutes.get(q.id) ?? 0;
    const missing = !fitNow(s);
    if (played) {
      if (s.ban) { s.ban--; if (s.ban <= 0) delete s.ban; }
      if (mins > 0) {
        const rating = played.ratings.get(q.id) ?? S.usual;
        s.energy = Math.max(S.floor, s.energy - mins / 90 * S.match * S.press[press] * (q.position === 'POR' ? 0.4 : 1) * (1 + Math.max(0, age - S.old.from) * S.old.by));
        s.form = clamp(s.form * S.formKeep + (rating - S.usual) * S.formRate, -1, 1);
        s.idle = 0; s.apps++; s.ratings += rating;
        s.morale = pct(s.morale + sign * S.mood.win + S.mood.starter);
        if (s.promise !== undefined && mins >= 30) delete s.promise;
        const risk = S.injury.chance * (1 + Math.max(0, S.tired.from - s.energy) * S.injury.tired) * S.injury.press[press] * W.injury * medicSafe;
        if (!s.out && (played.hurt.has(q.id) || rng() < risk)) injure(st, q.id, q.name, rng);
      } else if (!missing) {
        s.idle++;
        s.form *= 0.92;
        s.morale = pct(s.morale + sign * S.mood.win * 0.5 - (top.has(q.id) ? Math.min(S.mood.benchMax, S.mood.bench + s.idle * S.mood.idle) : 0.2));
        if (s.promise !== undefined && --s.promise <= 0) { delete s.promise; s.morale = pct(s.morale + S.mood.broken); note(st, 'promesa-rota', { who: q.name }); }
      }
      for (const e of sheet) {
        if (e.side !== side) continue;
        if (e.type === 'gol') { if (e.who === q.name) s.goals++; if (e.other === q.name) s.assists++; }
        if (e.who === q.name && e.type === 'amarilla' && ++s.yellows >= S.yellows) { s.yellows = 0; s.ban = 1; note(st, 'sancion', { who: q.name, n: '1' }); }
        if (e.who === q.name && e.type === 'roja') { s.ban = S.reds[0] + Math.floor(rng() * (S.reds[1] - S.reds[0] + 1)); note(st, 'sancion', { who: q.name, n: String(s.ban) }); }
      }
    }
    if (s.out && !(played && mins > 0)) { s.out.left--; if (s.out.left <= 0) { delete s.out; s.energy = Math.max(s.energy, 70); note(st, 'alta', { who: q.name }); } }
    s.energy = pct(s.energy + weeks * (S.week + body * TEAM.staff.rest + W.rest));
    s.form = clamp(s.form + W.form, -1, 1);
    const calm = s.morale > S.upset;
    s.morale = pct(s.morale + (S.mood.home - s.morale) * S.mood.drift);
    if (calm && s.morale <= S.upset) note(st, 'molesto', { who: q.name });
    if (age <= TEAM.grow.until && mins > 0 && q.ovr < q.potential && rng() < TEAM.grow.chance * W.grow * weeks) { q.ovr++; note(st, 'crece', { who: q.name, n: String(q.ovr) }); }
  }
  m.talks = 0;
}
const fitNow = (s: { out?: unknown; ban?: number }): boolean => !s.out && !s.ban;

/** Una charla a solas. Lo que funciona depende de cómo está. */
export function chat(st: CareerState, id: string, tone: ChatTone): OfferResult {
  const m = dt(st);
  const q = myClub(st)?.squad.find((x) => x.id === id);
  if (!q) return { ok: false, reason: 'Ese jugador no está en tu plantilla.' };
  if (!(tone in TEAM.chats.good)) return { ok: false, reason: 'Esa charla no existe.' };
  if (m.talks >= TEAM.chats.perWeek) return { ok: false, reason: 'Esta semana ya no te da tiempo a más charlas.' };
  const s = (m.shape[id] ??= shapeOf(m, id));
  if (tone === 'prometer' && s.promise !== undefined) return { ok: false, reason: 'Ya le prometiste minutos. Primero cumple.' };
  const works = tone === 'animar' ? s.morale < 60 || s.form < -0.2 : tone === 'exigir' ? s.morale >= 60 && s.idle <= 1 : true;
  // A quien lidera le gusta que le exijan; a quien va por libre, no; y a la figura, que la mimen.
  const { traits } = characterOf(q, st.date);
  const ear = tone === 'exigir' ? (traits.lider - traits.rebelde) / 100 * 3 : tone === 'animar' ? (traits.humilde - 50) / 100 * 3 : (traits.estrella - 50) / 100 * 3;
  s.morale = pct(s.morale + TEAM.chats[works ? 'good' : 'bad'][tone] + ear);
  if (tone === 'exigir' && works) s.form = clamp(s.form + 0.25, -1, 1);
  if (tone === 'prometer') s.promise = TEAM.chats.promise;
  m.talks++;
  note(st, works ? 'charla' : 'charla-mal', { who: q.name });
  return { ok: true };
}
/** Curso nuevo: descansados, con los números a cero. */
export function resetShape(st: CareerState): void {
  const m = dt(st);
  for (const id of Object.keys(m.shape)) { const s = m.shape[id]!; m.shape[id] = { ...freshShape(), morale: pct((s.morale + S.mood.home) / 2), form: s.form * 0.3, ...(s.out && s.out.left > 8 ? { out: { ...s.out, left: s.out.left - 8 } } : {}) }; }
}
