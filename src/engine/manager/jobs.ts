import { MANAGER } from '../../config/manager.ts';
import type { CareerState, Club } from '../../types/index.ts';
import type { OfferResult } from '../career/contracts.ts';
import type { Rng } from '../core/rng.ts';
import { clubOf, isNationId } from '../career/world.ts';
import { callUp, nationFit } from './nation.ts';
import { emptyAcademy, openAcademy } from './academy.ts';
import { benches, dt, imprint, myClub, nameOf, note, pct } from './core.ts';
import { moneyFor, signSquad } from './finance.ts';
import { openGoals, trackGoals } from './goals.ts';
import { schoolOf, vacate } from './market.ts';
import { syncShape } from './shape.ts';
import { openStaff } from './staff.ts';
import { letter } from './events.ts';
import { newPlan } from './tactics.ts';
import { endLoans, newTrade } from './trade.ts';

const J = MANAGER.jobs;
export type FitReason = 'fama' | 'fama-corta' | 'estilo' | 'estilo-no' | 'pais' | 'directiva' | 'directiva-mal' | 'titulos';

/** Lo que piensa de ti la directiva de un club, 0–100, y por qué. */
export function fitOf(st: CareerState, club: Club): { score: number; reasons: FitReason[] } {
  const m = dt(st);
  const reasons: FitReason[] = [];
  if (isNationId(club.id)) return { score: nationFit(st, club), reasons: [m.fame >= club.reputation - 6 ? 'fama' : 'fama-corta', ...(club.id.slice(4) === m.nation ? ['pais' as const] : [])] };
  const gap = m.fame - club.reputation;
  // Que te sobre prestigio ayuda poco; que te falte pesa mucho.
  let score = J.base + (gap < 0 ? gap * J.fame : gap * J.over);
  if (gap < -6) reasons.push('fama-corta'); else reasons.push('fama');
  const school = schoolOf(club);
  if (school === m.style) { score += J.style; reasons.push('estilo'); }
  else { const shut = MANAGER.market.open[school] ?? J.style / 2; if (shut) { score -= shut * 0.6; reasons.push('estilo-no'); } }
  if (club.identity.country.toLowerCase() === m.nation) { score += J.nation; reasons.push('pais'); }
  const titles = m.stints.reduce((n, s) => n + s.titles, 0);
  if (titles) { score += Math.min(3, titles) * J.title; reasons.push('titulos'); }
  if (m.clubId) { score += (m.board - 50) * J.board; reasons.push(m.board >= 50 ? 'directiva' : 'directiva-mal'); }
  return { score: Math.round(pct(score)), reasons };
}

/** Firma por un club: cuentas, contratos, objetivos y tu forma de jugar. */
export function takeJob(st: CareerState, clubId: string, rng: Rng): void {
  const m = dt(st);
  const club = clubOf(st, clubId);
  const country = isNationId(clubId);
  const old = myClub(st);
  if (old) { endLoans(st, rng); endStint(st, 'otro-club'); if (!isNationId(old.id)) vacate(st, old, rng); }
  // Quien estaba queda libre, o se va si era el interino.
  m.coaches = m.coaches.filter((c) => !(c.clubId === clubId && c.interim));
  for (const c of m.coaches) if (c.clubId === clubId) Object.assign(c, { clubId: null, security: 50, since: m.clock });
  m.openings = m.openings.filter((o) => o.clubId !== clubId);
  Object.assign(m, {
    clubId, phase: 'despacho', board: MANAGER.board.start, fans: Math.round(pct(MANAGER.board.fansStart + (club.now?.mood ?? 0) * MANAGER.board.fansNow)), ultimatum: null, offers: [], applied: [], picks: [], deals: {}, form: [], homeRun: 0, swing: null,
    money: country ? { balance: 0, transfers: 0, room: 0, scale: 0, season: {}, sheets: [] } : moneyFor(st, club),
  });
  m.stints.push({ clubId, from: { ...st.date }, to: null, played: 0, won: 0, drawn: 0, lost: 0, titles: 0, level: club.ovr });
  // De selección no hay liga propia: se sigue mirando la de tu último club.
  if (!country) st.player.clubId = clubId;
  imprint(club, { name: m.name, style: m.style });
  m.plan = newPlan(m.style);
  m.shape = {};
  if (country) { callUp(st, club); Object.assign(m, { staff: [], hire: [] }); } else signSquad(st, club);
  syncShape(st);
  if (!country) openStaff(st, club, rng);
  m.trade = { ...newTrade(), free: m.trade.free };
  if (country) m.academy = emptyAcademy(); else openAcademy(st, club, rng);
  openGoals(st);
  trackGoals(st);
  Object.assign(m.press, { press: null, vow: null, inbox: [], feed: [] });
  letter(st, 'bienvenida', { club: club.identity.name });
  note(st, 'fichado', { who: m.name, club: club.identity.name, style: m.style });
}
export function endStint(st: CareerState, why: 'despedido' | 'dimision' | 'otro-club'): void {
  const last = dt(st).stints.at(-1);
  if (last && !last.to) Object.assign(last, { to: { ...st.date }, why });
}
/** Deja el club sin banquillo y a ti sin equipo. */
export function leaveClub(st: CareerState, why: 'despedido' | 'dimision', rng: Rng): void {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return;
  endLoans(st, rng);
  m.trade = { ...newTrade(), free: m.trade.free };
  m.academy = emptyAcademy();
  Object.assign(m.press, { press: null, vow: null, inbox: [] });
  endStint(st, why);
  note(st, why === 'despedido' ? 'despedido' : 'dimites', { club: club.identity.name });
  if (why === 'despedido') m.fame = Math.max(MANAGER.fameMoves.floor, m.fame + MANAGER.fameMoves.sacked);
  Object.assign(m, { clubId: null, ultimatum: null, goals: [], deals: {}, picks: [], shape: {}, staff: [], hire: [], form: [], homeRun: 0, applied: [], offers: [], swing: null, phase: why === 'despedido' ? 'despido' : 'despacho' });
  if (!isNationId(club.id)) vacate(st, club, rng);
  rescue(st, rng, club.reputation);
}
export function resign(st: CareerState, rng: Rng): OfferResult {
  if (!dt(st).clubId) return { ok: false, reason: 'No diriges ningún club.' };
  leaveClub(st, 'dimision', rng);
  return { ok: true };
}

const offer = (st: CareerState, clubId: string): void => {
  const m = dt(st);
  if (clubId === m.clubId || m.offers.some((o) => o.clubId === clubId)) return;
  m.offers.push({ clubId, left: J.offerLasts });
  note(st, 'oferta', { club: nameOf(st, clubId) });
};
/** Sin equipo: clubes modestos que cambian de entrenador y se acuerdan de ti. `below`: menos que el club del que vienes. */
export function rescue(st: CareerState, rng: Rng, below = 101, count: number = J.rescue): void {
  const m = dt(st);
  if (m.clubId || m.offers.length) return;
  const cap = Math.min(below - 1, Math.max(m.fame, 18) + J.rescueGap[0]);
  const last = m.stints.at(-1)?.clubId;
  const all = benches(st).filter((c) => c.id !== last).sort((a, b) => a.reputation - b.reputation);
  const near = all.filter((c) => c.reputation <= cap && c.reputation >= cap - J.rescueGap[1]);
  const pool = near.length >= J.rescue ? near : all.slice(0, 12);
  const weak = (c: Club) => m.coaches.find((x) => x.clubId === c.id)?.security ?? 50;
  // Mejor donde ya se tambalea el que está, y alguno de tu país.
  const ranked = pool.map((c) => ({ c, v: weak(c) - (c.identity.country.toLowerCase() === m.nation ? 25 : 0) - (m.openings.some((o) => o.clubId === c.id) ? 40 : 0) + rng() * 20 })).sort((a, b) => a.v - b.v);
  // De ligas distintas, si se puede: tres despidos el mismo día en la misma liga no se los cree nadie.
  const first = ranked.filter((x, i) => ranked.findIndex((y) => y.c.competitionId === x.c.competitionId) === i);
  for (const { c } of [...new Set([...first, ...ranked])].slice(0, count)) {
    if (!m.openings.some((o) => o.clubId === c.id)) { const was = c.coachName; vacate(st, c, rng); note(st, 'dt-fuera', { who: was, club: c.identity.name }); }
    offer(st, c.id);
  }
  // Te esperan: mientras dure la oferta no firman a otro.
  for (const o of m.openings) if (m.offers.some((x) => x.clubId === o.clubId)) o.left = J.offerLasts + 1;
}
export function apply(st: CareerState, clubId: string): OfferResult {
  const m = dt(st);
  if (!m.openings.some((o) => o.clubId === clubId)) return { ok: false, reason: 'Ese banquillo ya no está libre.' };
  if (m.applied.includes(clubId)) return { ok: false, reason: 'Ya enviaste tu candidatura.' };
  if (m.applied.length >= J.applications) return { ok: false, reason: `Solo puedes tener ${J.applications} candidaturas a la vez.` };
  m.applied.push(clubId);
  note(st, 'solicitud', { club: nameOf(st, clubId) });
  return { ok: true };
}
/** Aceptar no mueve el calendario: quien llama abre curso o avanza. */
export function accept(st: CareerState, clubId: string, rng: Rng): OfferResult {
  if (!dt(st).offers.some((o) => o.clubId === clubId)) return { ok: false, reason: 'Esa oferta ya no está sobre la mesa.' };
  takeJob(st, clubId, rng);
  return { ok: true };
}
export function decline(st: CareerState, clubId: string): void { const m = dt(st); m.offers = m.offers.filter((o) => o.clubId !== clubId); }

/** Tras cada fecha, antes de que los clubes decidan: respuestas a tus candidaturas y llamadas por sorpresa. */
export function turnJobs(st: CareerState, rng: Rng): void {
  const m = dt(st);
  if (!m.rush) for (const o of m.offers) o.left--;
  m.offers = m.offers.filter((o) => o.left > 0);
  for (const id of m.applied) {
    if (!m.openings.some((o) => o.clubId === id)) continue;
    const club = clubOf(st, id);
    if (fitOf(st, club).score >= J.hire) offer(st, id); else note(st, 'solicitud-no', { club: club.identity.name });
  }
  m.applied = [];
  const mine = myClub(st);
  for (const o of m.openings) {
    const club = clubOf(st, o.clubId);
    // El último club que dejaste no te llama por sorpresa.
    if (!mine && o.clubId === m.stints.at(-1)?.clubId) continue;
    // Con trabajo, solo llaman clubes mejores que el tuyo.
    if ((!mine || club.reputation > mine.reputation + 3) && fitOf(st, club).score >= J.call && rng() < J.callChance) offer(st, o.clubId);
  }
  for (const o of m.openings) if (m.offers.some((x) => x.clubId === o.clubId)) o.left = Math.max(o.left, 2);
  rescue(st, rng, 101, 1);
}
