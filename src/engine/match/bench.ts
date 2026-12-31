import { BALANCE_CONFIG } from '../../config/balance.ts';
import { COACHING as H } from '../../config/coaching.ts';
import type { HookReason, MatchState } from '../../types/index.ts';
import { lineOf } from './formations.ts';
import { isKeeper } from './geometry.ts';
import { minuteOf } from './kicks.ts';
import { substitute } from './setup.ts';
import { applyOrders } from './touchline.ts';

const M = BALANCE_CONFIG.match;

/** Cambios de la IA. Solo con el juego parado: así se ven entrar y salir. */
export function aiSubstitutions(s: MatchState): void {
  const minute = minuteOf(s);
  applyOrders(s);
  hookUser(s, minute);
  for (const p of s.players.filter((o) => o.hurt && !o.sentOff && o.id !== s.userId)) {
    // Primero, quien se ha lesionado: si no hay nadie de su línea, entra cualquiera menos el portero.
    const bench = s.teams[p.side].bench.filter((b) => b.id !== s.userId && isKeeper(b) === isKeeper(p));
    const sub = bench.find((b) => lineOf(b.position) === lineOf(p.position)) ?? bench[0];
    p.hurt = false;
    if (sub && substitute(s, p.side, p.id, sub.id, minute)) s.events.at(-1)!.hurt = true;
  }
  for (const side of ['local', 'visitante'] as const) {
    const t = s.teams[side];
    if (t.manual) continue;
    const used = M.substitutions - t.substitutionsLeft;
    const due = M.aiSubMinutes[used];
    if (due === undefined || minute < due || s.pitch.boundary === 'muros') continue;
    const tired = s.players.filter((p) => p.side === side && !isKeeper(p) && !p.sentOff && p.id !== s.userId && p.id !== s.ballOwnerId)
      .sort((a, b) => a.energy - b.energy);
    for (const out of tired) {
      const sub = t.bench.find((b) => b.id !== s.userId && lineOf(b.position) === lineOf(out.position));
      if (sub) { substitute(s, side, out.id, sub.id, minute); break; }
    }
  }
}

/** Lo que ve el DT en ti ahora mismo; null si estás bien. */
function complaint(s: MatchState, minute: number): HookReason | null {
  const me = s.players.find((p) => p.id === s.userId)!;
  if (minute >= H.rating.from && me.rating < H.rating.limit - (s.coach!.trust / 100) * H.rating.trust) return 'nota';
  return minute >= H.tired.from && me.energy < H.tired.energy ? 'cansancio' : null;
}

/** El DT te cambia. Por nota o cansancio avisa antes y, si lo arreglas, sigues. */
function hookUser(s: MatchState, minute: number): void {
  const me = s.players.find((p) => p.id === s.userId);
  if (!s.coach || !me || me.sentOff || me.enteredAt !== 0 || isKeeper(me)) return;
  const R = H.rest;
  const lead = s.teams[me.side].goals - s.teams[me.side === 'local' ? 'visitante' : 'local'].goals;
  let why: HookReason | null = s.coach.restAt !== null && minute >= s.coach.restAt && lead >= 0 && me.rating < R.great ? 'rotacion' : null;
  if (s.coach.farewell !== undefined) { if (minute < s.coach.farewell) return; why = 'despedida'; }
  if (!why) {
    const now = complaint(s, minute);
    if (!now) { delete s.coach.warned; return; }
    if (s.coach.warned?.why !== now) { s.coach.warned = { why: now, at: minute }; return; }
    if (minute < s.coach.warned.at + H.notice) return;
    why = now;
  }
  const bench = s.teams[me.side].bench.filter((b) => !isKeeper(b));
  const sub = bench.find((b) => lineOf(b.position) === lineOf(me.position)) ?? bench[0];
  if (sub && substitute(s, me.side, me.id, sub.id, minute)) s.events.at(-1)!.why = why;
}

export function removeSentOff(s: MatchState): void {
  const i = s.players.findIndex((p) => p.sentOff);
  if (i < 0) return;
  const [p] = s.players.splice(i, 1);
  s.teams[p!.side].replaced.push(p!);
  if (s.ballOwnerId === p!.id) s.ballOwnerId = null;
  if (s.controlledPlayerId === p!.id) s.controlledPlayerId = null;
  if (s.secondPlayerId === p!.id) s.secondPlayerId = null;
}
