import { namesAnywhere } from '../career/locals.ts';
import { MANAGER } from '../../config/manager.ts';
import { TRADE } from '../../config/trade.ts';
import type { CareerState, Club, Euros, SquadPlayer, TradeState } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { clubOf, makeSquadPlayer, pick } from '../career/world.ts';
import { lineOf } from '../match/formations.ts';
import { benches, dt, myClub, note } from './core.ts';
import { fairWage, ledger, valueOf } from './finance.ts';

const P = TRADE.price;
export const newTrade = (): TradeState => ({ bids: [], buyers: [], listed: {}, shut: {}, free: [], loans: [], watch: [], seen: [], missions: [], reports: [], sold: 0, spent: 0, rest: 0 });

/** ¿Se puede fichar? Las fechas que quedan de ventana, o las que faltan para la próxima. */
export function windowOf(st: CareerState, cursor = st.season.cursor): { open: boolean; left: number; which: 'verano' | 'invierno' } {
  const { slots } = st.season;
  const winter = slots.findIndex((s) => s.kind === 'I');
  if (cursor < TRADE.open.summer) return { open: true, left: TRADE.open.summer - cursor, which: 'verano' };
  if (winter >= 0 && cursor <= winter) return { open: false, left: winter - cursor + 1, which: 'invierno' };
  if (winter >= 0 && cursor <= winter + TRADE.open.winter) return { open: true, left: winter + TRADE.open.winter - cursor + 1, which: 'invierno' };
  return { open: false, left: Math.max(1, slots.length - cursor), which: 'verano' };
}
/** Cuándo cambia de club quien firma hoy: nadie se mueve con la liga en marcha, solo antes de empezar, en el mercado de invierno o al acabar el curso. */
export function gateOf(st: CareerState): 'hoy' | 'invierno' | 'verano' {
  const { slots, cursor } = st.season;
  const winter = slots.findIndex((s) => s.kind === 'I');
  const w = windowOf(st);
  return cursor === 0 || (w.open && w.which === 'invierno') ? 'hoy' : winter >= cursor ? 'invierno' : 'verano';
}
/** Algo estable de un jugador este curso, 0 a 1: su contrato y lo caro que se pone su club no bailan de una semana a otra. */
export function steady(st: CareerState, id: string, salt: string): number {
  let h = st.seed ^ st.season.year;
  for (const c of id + salt) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
export const untilOf = (st: CareerState, q: SquadPlayer): number => dt(st).deals[q.id]?.until ?? st.season.year + 1 + Math.floor(steady(st, q.id, 'fin') * 4);
/** Cómo está el mercado para un jugador hoy: el curso, su momento (sube y baja cada pocas fechas) y su puesto. */
export function heatOf(st: CareerState, q: SquadPlayer): number {
  const H = TRADE.heat;
  const at = dt(st).clock / H.every;
  const [a, b] = [steady(st, `${Math.floor(at)}·${q.id}`, 'm'), steady(st, `${Math.floor(at) + 1}·${q.id}`, 'm')];
  const k = at - Math.floor(at);
  return (1 + (steady(st, 'mercado', 'curso') - 0.5) * 2 * H.year) * (1 + (a + (b - a) * k - 0.5) * 2 * H.player) * H.line[lineOf(q.position)];
}
/** Hacia dónde va su precio. */
export function trendOf(st: CareerState, q: SquadPlayer): -1 | 0 | 1 {
  const at = Math.floor(dt(st).clock / TRADE.heat.every);
  const d = steady(st, `${at + 1}·${q.id}`, 'm') - steady(st, `${at}·${q.id}`, 'm');
  return d > 0.22 ? 1 : d < -0.22 ? -1 : 0;
}
/** Lo que se paga hoy por él. */
export const quoteOf = (st: CareerState, q: SquadPlayer): Euros => Math.round(valueOf(st, q, untilOf(st, q)) * heatOf(st, q));
export const rankIn = (club: Club, q: SquadPlayer): number => club.squad.filter((x) => x.ovr > q.ovr).length;
/** Lo mínimo por lo que su club lo deja salir. */
export function priceOf(st: CareerState, club: Club, q: SquadPlayer): Euros {
  const rank = rankIn(club, q);
  const role = rank < 2 ? P.star[0] : rank < 5 ? P.star[1] : rank < 11 ? P.starter : rank < 15 ? 1 : P.spare;
  const near = myClub(st)?.competitionId === club.competitionId ? P.rival : 1;
  const [poor, rich] = TRADE.heat.club;
  return Math.round(quoteOf(st, q) * (poor + (rich - poor) * clamp(club.reputation, 0, 100) / 100) * P.base * role * near * (1 + (steady(st, q.id, 'precio') - 0.5) * 2 * P.noise));
}
export interface Lead { q: SquadPlayer; club: Club | null }
/** Encuentra a cualquiera que juegue en otro club o esté libre. */
export function findPlayer(st: CareerState, id: string): Lead | null {
  const free = dt(st).trade.free.find((q) => q.id === id);
  if (free) return { q: free, club: null };
  for (const club of benches(st)) { if (club.id === dt(st).clubId) continue; const q = club.squad.find((x) => x.id === id); if (q) return { q, club }; }
  return null;
}
/** Cuánto le apetece venir contigo. Más de cero, encantado. */
export function interestOf(st: CareerState, { q, club }: Lead): number {
  const mine = myClub(st)!;
  const I = TRADE.interest;
  const from = club ? club.reputation : clamp((q.ovr - 56) * 2.5, 0, 100) - 8;
  return (mine.reputation - from) * I.step + (dt(st).fame - 50) * I.fame + (rankIn(mine, q) < 9 ? I.starter : 0) - Math.max(0, q.ovr - mine.ovr - I.above) * I.gap;
}
/** Sueldo con el que firmaría. */
export function wageFor(st: CareerState, lead: Lead): Euros {
  const W = TRADE.wage;
  return Math.round(fairWage(st, lead.q) * (W.floor + clamp(-interestOf(st, lead) * W.prestige, 0, W.maxPrestige)));
}

const mean = (club: Club): number => { const best = club.squad.map((q) => q.ovr).sort((a, b) => b - a).slice(0, 13); return best.reduce((a, b) => a + b, 0) / Math.max(1, best.length); };
/** Cambia una plantilla y ajusta el nivel del club a lo que queda. */
export function reshapeSquad(st: CareerState, club: Club, change: () => void): void {
  const before = mean(club);
  change();
  const own = club.id === dt(st).clubId;
  const delta = mean(club) - before + (own ? dt(st).trade.rest : 0);
  const whole = Math.round(delta);
  club.ovr = clamp(club.ovr + whole, 50, 97);
  if (own) dt(st).trade.rest = delta - whole;
}
export function freeJersey(club: Club, want: number): number {
  const used = new Set(club.squad.map((q) => q.jersey));
  if (want > 0 && !used.has(want)) return want;
  let n = 2;
  while (used.has(n)) n++;
  return n;
}
export const newFace = (st: CareerState, id: string, position: SquadPlayer['position'], ovr: number, age: number, jersey: number, rng: Rng): SquadPlayer => makeSquadPlayer(id, position, ovr, age, st.date.year, jersey, namesAnywhere(rng), rng);

/** Sale de un club de la máquina, que se busca un recambio parecido. */
export function pluck(st: CareerState, club: Club, id: string, rng: Rng): SquadPlayer {
  const at = club.squad.findIndex((q) => q.id === id);
  const q = club.squad[at]!;
  reshapeSquad(st, club, () => { club.squad[at] = newFace(st, `${club.id}-f${dt(st).clock}-${at}-${q.jersey}`, q.position, Math.min(q.ovr, club.baseOvr) - rng() * 5, 20 + Math.floor(rng() * 8), q.jersey, rng); });
  return q;
}
/** Llega a un club de la máquina; quien menos juega en su puesto se queda sin sitio. */
export function plant(st: CareerState, club: Club, q: SquadPlayer): void {
  const same = club.squad.filter((x) => x.position === q.position);
  const out = (same.length > 1 ? same : club.squad.filter((x) => x.position !== 'POR')).reduce((a, b) => (b.ovr < a.ovr ? b : a));
  reshapeSquad(st, club, () => { club.squad = club.squad.filter((x) => x !== out); club.squad.push({ ...q, jersey: freeJersey(club, q.jersey) }); });
  toFree(st, out);
}
export function toFree(st: CareerState, q: SquadPlayer): void {
  if (ageAt(q.birth, st.date) > 36) return;
  const { trade } = dt(st);
  trade.free = [q, ...trade.free.filter((x) => x.id !== q.id)].sort((a, b) => b.ovr - a.ovr).slice(0, TRADE.world.free);
}
/** Gente sin equipo: siempre hay de dónde tirar aunque el mercado esté cerrado. */
export function stockFree(st: CareerState, rng: Rng): void {
  const { trade, clock } = dt(st);
  trade.free = trade.free.filter((q) => ageAt(q.birth, st.date) <= 35);
  const spots: readonly SquadPlayer['position'][] = ['POR', 'DFC', 'LI', 'LD', 'MCD', 'MC', 'MCO', 'EI', 'ED', 'DC'];
  for (let i = trade.free.length; i < TRADE.world.stock; i++) trade.free.push(newFace(st, `libre-${st.date.year}-${clock}-${i}`, spots[i % spots.length]!, 60 + rng() * 14, 23 + Math.floor(rng() * 11), 0, rng));
  trade.free.sort((a, b) => b.ovr - a.ovr);
}
/** Entra en tu plantilla con su contrato. */
export function join(st: CareerState, q: SquadPlayer, deal: { wage: Euros; until: number; loan?: { from: string; option: Euros } }): void {
  const m = dt(st);
  const club = myClub(st)!;
  const { id, name, birth, position, ovr, potential, look } = q;
  reshapeSquad(st, club, () => { club.squad.push({ id, name, birth, position, ovr, potential, ...(look ? { look } : {}), jersey: freeJersey(club, q.jersey) }); });
  m.deals[q.id] = deal;
}
/** Se marcha de tu plantilla. */
export function part(st: CareerState, id: string): SquadPlayer {
  const m = dt(st);
  const club = myClub(st)!;
  const q = club.squad.find((x) => x.id === id)!;
  reshapeSquad(st, club, () => { club.squad = club.squad.filter((x) => x.id !== id); });
  delete m.deals[id]; delete m.trade.listed[id]; delete m.shape[id];
  m.picks = m.picks.filter((x) => x !== id);
  m.trade.buyers = m.trade.buyers.filter((b) => b.playerId !== id);
  return q;
}
/** Los que se marchan en el mercado de invierno. */
export const leavingSoon = (st: CareerState): string[] => (dt(st).trade.going ?? []).filter((g) => g.at === 'invierno').map((g) => g.playerId);
/** Por qué no puede irse nadie más, o `null`. */
export function stuck(st: CareerState, id: string): string | null {
  const club = myClub(st);
  const q = club?.squad.find((x) => x.id === id);
  if (!club || !q) return 'Ese jugador no está en tu plantilla.';
  if (dt(st).deals[id]?.loan) return 'Está cedido: no es tuyo.';
  if (dt(st).trade.going?.some((g) => g.playerId === id)) return 'Ya tiene otro club: se va con el próximo mercado.';
  if (club.squad.length - leavingSoon(st).length <= MANAGER.squad.min) return `La plantilla no puede bajar de ${MANAGER.squad.min} jugadores.`;
  return q.position === 'POR' && club.squad.filter((x) => x.position === 'POR' && !leavingSoon(st).includes(x.id)).length <= MANAGER.squad.keepers ? 'Necesitas dos porteros.' : null;
}
/** Los cedidos vuelven a su casa: al acabar el curso o si cambias de club. */
export function endLoans(st: CareerState, rng: Rng): string[] {
  const m = dt(st);
  const club = myClub(st);
  if (!club) return [];
  const back: string[] = [];
  for (const [id, d] of Object.entries(m.deals)) if (d.loan && club.squad.some((q) => q.id === id)) { const q = part(st, id); plant(st, clubOf(st, d.loan.from), q); back.push(q.name); }
  const [lo, hi] = TRADE.loan.grow;
  for (const l of m.trade.loans) {
    const young = ageAt(l.player.birth, st.date) <= TRADE.loan.until;
    const q = { ...l.player, ovr: young ? Math.min(l.player.potential, l.player.ovr + lo + Math.floor(rng() * (hi - lo + 1))) : l.player.ovr };
    const host = clubOf(st, l.clubId);
    // Con opción de compra, se lo quedan si les ha servido y el precio no se les ha ido.
    if (l.option && q.ovr >= host.ovr - 5 && quoteOf(st, q) > l.option * 0.85 && rng() < 0.75) { m.money.transfers += l.option; ledger(st, { ventas: l.option }); m.trade.sold += l.option; plant(st, host, q); note(st, 'opcion-si', { who: q.name, club: host.identity.name, fee: String(l.option) }); continue; }
    join(st, q, { wage: l.wage, until: l.until });
  }
  m.trade.loans = [];
  return back;
}
