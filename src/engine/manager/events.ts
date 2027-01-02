import { isNation } from './nation.ts';
import { EVENTS, PRESS, type Effect, type Need, type Option } from '../../config/press.ts';
import type { CareerState, EventId, Fixture, LetterId, Mail, PressState, SquadPlayer } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import { isDerby } from '../career/story.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { pick } from '../career/world.ts';
import { dice, dt, myClub, pct } from './core.ts';
import { book } from './finance.ts';
import { pickEleven, shapeOf, takersOf } from './lineup.ts';
import { post } from './social.ts';
import { interestOf, rankIn } from './trade.ts';

export const newPress = (): PressState => ({ inbox: [], press: null, vow: null, feed: [], world: [], seen: {}, leaders: {} });

/** Aplica lo que cambia una decisión. Lo del club, al club; lo del vestuario, a cada uno. */
export function applyEffect(st: CareerState, e: Effect, who: readonly string[] = []): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return;
  m.board = pct(m.board + (e.board ?? 0)); m.fans = pct(m.fans + (e.fans ?? 0)); m.fame = pct(m.fame + (e.fame ?? 0));
  if (e.cash) book(st, { imprevistos: m.money.scale * e.cash });
  if (e.pot) m.money.transfers = Math.max(0, Math.round(m.money.transfers + m.money.scale * e.pot));
  if (e.known) { const f = m.plan.formation; m.plan.known[f] = clamp((m.plan.known[f] ?? 35) + e.known, 0, 100); }
  for (const q of club.squad) { const s = shapeOf(m, q.id); s.morale = pct(s.morale + (e.team ?? 0)); s.energy = clamp(s.energy + (e.legs ?? 0), 10, 100); }
  const [first, second] = who.filter((id) => club.squad.some((q) => q.id === id));
  if (first) {
    const s = shapeOf(m, first);
    s.morale = pct(s.morale + (e.who ?? 0)); s.energy = clamp(s.energy + (e.rest ?? 0), 10, 100);
    const off = e.hurt ?? e.leave;
    if (off && !s.out) s.out = { left: off, what: e.hurt ? 'muscular' : 'permiso' };
    if (e.promise) s.promise = 3;
    const he = club.squad.find((q) => q.id === first)!;
    if (e.grow) he.ovr = Math.max(he.ovr, Math.min(he.potential, he.ovr + e.grow));
    const deal = m.deals[first];
    if (e.raise && deal) { const more = Math.round(deal.wage * e.raise); deal.wage += more; m.money.room = Math.max(0, m.money.room - more); }
  }
  if (second) { const s = shapeOf(m, second); s.morale = pct(s.morale + (e.other ?? 0)); }
  if (e.ill) for (const id of [first, second]) if (id && !shapeOf(m, id).out) shapeOf(m, id).out = { left: e.ill, what: 'enfermo' };
  if (e.post) post(st, e.post, { who: club.squad.find((q) => q.id === first)?.name ?? m.name }, dice(st));
}
/** Quién protagoniza un imprevisto; `null` si ahora no hay nadie que encaje. */
function cast(st: CareerState, need: Need | undefined, rng: Rng): SquadPlayer[] | null {
  if (!need) return [];
  const m = dt(st);
  const club = myClub(st)!;
  if (need === 'libre') { const q = m.trade.free.slice(0, 8).filter((x) => interestOf(st, { q: x, club: null }) > -10); return q.length ? [pick(rng, q)] : null; }
  const well = club.squad.filter((q) => !shapeOf(m, q.id).out);
  const eleven = pickEleven(m, club);
  const old = (q: SquadPlayer) => ageAt(q.birth, st.date);
  if (need === 'dos') { const a = pick(rng, well); return [a, pick(rng, well.filter((q) => q !== a))]; }
  if (need === 'capitan') return well.filter((q) => q.id === takersOf(m, eleven).captain);
  const list = well.filter((q) => (need === 'estrella' ? rankIn(club, q) < 4 && !m.deals[q.id]?.loan : need === 'titular' ? eleven.includes(q) : need === 'joven' ? old(q) <= 21 : need === 'suplente' ? !eleven.includes(q) : need === 'veterano' ? old(q) >= 32 : shapeOf(m, q.id).energy < 72 && eleven.includes(q)));
  return list.length ? [pick(rng, list)] : null;
}
function fits(st: CareerState, id: EventId, next: Fixture | undefined): boolean {
  const m = dt(st);
  const { when } = EVENTS[id];
  if (m.clock - (m.press.seen[id] ?? -99) < PRESS.again) return false;
  if (when === 'grada-mal') return m.fans < 42;
  if (when === 'grada-bien') return m.fans > 70;
  if (when === 'derrota') return m.form[0] === -1;
  if (when === 'racha') return m.form.slice(0, 3).every((r) => r > 0) && m.form.length >= 3;
  return when !== 'derbi' || (next !== undefined && isDerby(next.home, next.away));
}
function deliver(st: CareerState, mail: Omit<Mail, 'key' | 'date' | 'read'>): void {
  const { press, clock } = dt(st);
  press.inbox = [{ ...mail, key: `${clock}-${mail.id}`, date: { ...st.date }, read: false }, ...press.inbox].slice(0, PRESS.inbox);
}
export const letter = (st: CareerState, id: LetterId, vars: Record<string, string> = {}): void => deliver(st, { id, vars, who: [] });
export const waiting = (st: CareerState): Mail[] => dt(st).press.inbox.filter((x) => x.left !== undefined && x.choice === undefined);

/** Un imprevisto, si toca y hay con quién. Nunca dos esperando respuesta. */
/** Los que también le pasan a una selección: nada de dinero, contratos ni cantera. */
const NATION_EVENTS: readonly EventId[] = ['fiesta', 'pelea', 'virus', 'filtracion', 'familia', 'redes', 'leyenda', 'concentracion', 'pique', 'riesgo', 'capitan', 'puertas'];
export function maybeEvent(st: CareerState, next: Fixture | undefined, rng: Rng, force?: EventId): boolean {
  const m = dt(st);
  if (!m.clubId || m.rush || (!force && (waiting(st).length > 0 || rng() > PRESS.event))) return false;
  const bag = force ? [force] : (Object.keys(EVENTS) as EventId[]).filter((id) => fits(st, id, next) && (!isNation(st) || NATION_EVENTS.includes(id))).flatMap((id) => Array<EventId>(EVENTS[id].weight).fill(id));
  for (let i = 0; i < 6 && bag.length; i++) {
    const id = pick(rng, bag);
    const who = cast(st, EVENTS[id].need, rng);
    if (!who || (EVENTS[id].need && !who.length)) continue;
    m.press.seen[id] = m.clock;
    deliver(st, { id, who: who.map((q) => q.id), vars: { ...(who[0] ? { who: who[0].name } : {}), ...(who[1] ? { other: who[1].name } : {}) }, left: PRESS.wait });
    return true;
  }
  return false;
}
/** Tu respuesta. Las que tienen riesgo se resuelven al momento. */
export function answerMail(st: CareerState, key: string, n: number, rng: Rng): OfferResult {
  const mail = dt(st).press.inbox.find((x) => x.key === key);
  if (!mail || mail.left === undefined || mail.choice !== undefined) return { ok: false, reason: 'Ese asunto ya está cerrado.' };
  const id = mail.id as EventId;
  const option: Option | undefined = EVENTS[id].options[n];
  if (!option) return { ok: false, reason: 'Esa respuesta no existe.' };
  const cost = -Math.min(0, option.pot ?? 0) * dt(st).money.scale;
  if (cost > dt(st).money.transfers) return { ok: false, reason: 'No te alcanza el presupuesto de fichajes.' };
  mail.choice = n; mail.read = true;
  applyEffect(st, option, mail.who);
  if (option.odds !== undefined) { const ok = rng() < option.odds; mail.luck = ok ? 'bien' : 'mal'; applyEffect(st, (ok ? option.good : option.bad) ?? {}, mail.who); }
  if (id === 'agente' && n === 0) { const { trade } = dt(st); trade.watch = [mail.who[0]!, ...trade.watch.filter((x) => x !== mail.who[0])]; trade.seen = [mail.who[0]!, ...trade.seen]; }
  return { ok: true };
}
export function readMail(st: CareerState, key: string): void { const mail = dt(st).press.inbox.find((x) => x.key === key); if (mail) mail.read = true; }
/** Lo que no contestas a tiempo se decide solo, y no es lo mejor. */
export function expireMail(st: CareerState, rng: Rng): void {
  if (dt(st).rush) return;
  for (const mail of waiting(st)) { mail.left!--; if (mail.left! <= 0) { answerMail(st, mail.key, EVENTS[mail.id as EventId].quiet, rng); if (mail.choice === undefined) mail.choice = EVENTS[mail.id as EventId].quiet; } }
}
