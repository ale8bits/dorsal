import { JOURNEY } from '../../config/journey.ts';
import { dreamCalls } from './agent.ts';
import { welcomeNumber } from './number.ts';
import { shuffled } from './schedule.ts';
import { wageFactor } from './life.ts';
import { leaveClub, memoryOf, mentorClub } from './memory.ts';
import { addMoment } from './story.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, ClausePolicy, Club, Contract, Euros, SquadStatus, TransferOffer } from '../../types/index.ts';
import { ACADEMY } from '../../config/academy.ts';
import { academyClubs, academyGap, missing, openAcademy, parentOf } from './academy.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { isProdigy, reachOf, zoneOf } from './homeland.ts';
import { marketValue, payValue, releaseClause, settleClause, weeklyWage } from './market.ts';
import { computeStatus } from './squads.ts';
import { clubOf, draw, emptyStats, inLeague, pushLog, userOvr, isMinor } from './world.ts';

const { market, season: S } = BALANCE_CONFIG;
const J = JOURNEY.agent;

const worth = (st: CareerState) => ({
  ovr: userOvr(st), potential: st.player.potential, age: ageAt(st.player.birth, st.date),
  contractYearsLeft: Math.max(0, st.contract.end.year - st.date.year), form: st.player.form,
});
export const userValue = (st: CareerState): Euros => marketValue(worth(st));

function statusAt(st: CareerState, club: Club): SquadStatus {
  const gap = userOvr(st) - club.ovr;
  return gap >= S.status.estrella ? 'estrella' : gap >= S.status.titular ? 'titular' : gap >= S.status.rotacion ? 'rotacion' : 'suplente';
}

export function draftContract(st: CareerState, club: Club, years: number, policy: ClausePolicy = 'estandar'): Contract {
  const value = userValue(st);
  const tierPay = { 1: 1.35, 2: 1.15, 3: 0.8, 4: 0.7, 5: 0.3 }[club.tier];
  const wage = Math.round(weeklyWage(payValue(worth(st)), policy) * tierPay * wageFactor(st));
  return {
    kind: club.tier === 5 ? 'formativo' : 'profesional', ownerClubId: club.id, playingClubId: club.id,
    start: st.date, end: { year: st.date.year + years, week: 26 }, weeklyWage: club.tier === 5 ? BALANCE_CONFIG.career.youthWage : Math.max(market.wage.min, wage),
    bonuses: club.tier === 5 ? { goal: 0, cleanSheet: 0 } : { goal: Math.round(wage * 0.15), cleanSheet: Math.round(wage * 0.1) },
    clausePolicy: policy, releaseClause: club.tier === 5 ? null : releaseClause(value, policy), promisedStatus: statusAt(st, club),
  };
}

export type Window = 'verano' | 'invierno';

/** Ofertas de una ventana. Con el contrato vencido garantiza dónde jugar. */
export function openMarket(st: CareerState, period: Window): void {
  const rng = draw(st, 'market');
  const age = ageAt(st.player.birth, st.date);
  const ovr = userOvr(st);
  const current = clubOf(st, st.player.clubId);
  const onLoan = st.contract.ownerClubId !== st.contract.playingClubId;
  st.offers = [];
  delete st.table;
  st.mustSign = period === 'verano' && !onLoan && st.contract.end.year <= st.date.year;
  st.phase = 'mercado';
  if (age < 16 || onLoan) return;

  const parent = parentOf(st);
  const youth = current.tier === 5 || parent !== null;
  const reach = reachOf(st, ovr);
  const seen = st.clubs.filter((c) => inLeague(c) && c.id !== current.id && c.tier !== 5 && !isMinor(c) && zoneOf(st, c) <= reach);
  if (current.tier === 5 && period === 'verano') offerAcademy(st, academyClubs(st, seen, age, rng));
  if (parent && missing(st) === 0) offerPromotion(st, parent);
  // En el filial, los demás esperan a que acabe tu contrato. Y del barrio no se sale a un primer equipo sin nivel.
  if (parent && !st.mustSign) return;
  const early = current.tier === 5 && age < 18 && ovr < 64;
  // Quien no quiera cantera tiene un club pequeño donde jugar ya con los mayores.
  if (early && !st.offers.length) return;
  // De juvenil, en casa te esperan aunque te falte un poco más.
  const candidates = seen.filter((c) => c.ovr >= ovr - (age >= 33 ? 14 : 5) && c.ovr <= ovr + (youth && zoneOf(st, c) === 0 ? 12 : age <= 20 ? 9 : 6));
  const heat = clamp(0.35 + st.player.form * 0.35 + st.player.reputation / 160 + (st.mustSign ? 0.5 : 0), 0.1, 1);
  const ask = youth ? undefined : st.journey?.ask;
  const wanted = Math.round((st.mustSign ? 1 : 0) + rng() * market.offersPerWindow.max * heat) + (ask === 'traspaso' ? J.extraOffers : 0);
  const chosen = new Set<Club>();
  for (let i = 0; i < 40 && chosen.size < Math.min(wanted, candidates.length); i++) chosen.add(candidates[Math.floor(rng() * candidates.length)]!);
  // Sin candidatos naturales (nivel muy bajo o muy alto): los más cercanos.
  if ((st.mustSign || ask === 'traspaso') && chosen.size < 2) {
    [...seen].sort((a, b) => Math.abs(a.ovr - ovr) - Math.abs(b.ovr - ovr)).slice(0, 2).forEach((c) => chosen.add(c));
  }
  // Un techo descomunal no se queda en el barrio: puede llamar un grande de cualquier parte.
  if (youth && isProdigy(st) && rng() < BALANCE_CONFIG.scouting.giantChance) {
    const giants = st.clubs.filter((c) => inLeague(c) && !isMinor(c) && c.ovr >= BALANCE_CONFIG.scouting.giant);
    if (giants.length) chosen.add(giants[Math.floor(rng() * giants.length)]!);
  }
  const dream = youth ? null : dreamCalls(st, rng());
  if (dream) chosen.add(dream);
  const value = userValue(st);
  const clause = st.contract.releaseClause;
  if (early) {
    chosen.clear();
    chosen.add([...seen].sort((a, b) => a.ovr - b.ovr)[Math.floor(rng() * 3)]!);
  }
  for (const club of chosen) {
    if (club === parent) continue;
    const years = age >= 33 ? 1 : 2 + Math.floor(rng() * 3);
    const lateBonus = rng() < 0.2;
    const proposed = draftContract(st, club, years);
    if (early) guaranteeMinutes(proposed);
    let type: TransferOffer['type'] = st.mustSign || youth ? 'libre' : 'traspaso';
    let fee = type === 'libre' ? 0 : Math.round(value * (0.85 + rng() * 0.5) * (lateBonus ? market.deadlineDayOfferMultiplier : 1));
    let vetoed = false;
    if (type === 'traspaso' && clause !== null && (fee >= clause || (club.tier <= 2 && clause < value * 2.2 && rng() < 0.35))) { type = 'clausula'; fee = clause; }
    else if (type === 'traspaso') vetoed = (st.player.squadStatus === 'estrella' || st.player.squadStatus === 'capitan') && rng() < 0.6 && st.contract.end.year - st.date.year > 1;
    // Si pediste salir, el club escucha y rebaja; y tu club soñado no se echa atrás por un veto.
    if (ask === 'traspaso' || club === dream) { vetoed = false; if (type === 'traspaso') fee = Math.round(fee * J.feeCut); }
    st.offers.push({ id: `o${st.rngSteps.market}-${club.id}`, fromClubId: club.id, type, fee, proposed, vetoed, deadlineDay: lateBonus, ...(club === dream ? { dream: true as const } : {}) });
  }
  const guide = mentorClub(st);
  if (guide && period === 'verano') {
    st.offers = st.offers.filter((o) => o.fromClubId !== guide.id);
    const proposed = draftContract(st, guide, age >= 33 ? 1 : 3);
    proposed.weeklyWage = Math.round(proposed.weeklyWage * BALANCE_CONFIG.memory.mentor.wage);
    if (proposed.promisedStatus === 'rotacion' || proposed.promisedStatus === 'suplente') proposed.promisedStatus = 'titular';
    st.offers.unshift({ id: `m${st.rngSteps.market}-${guide.id}`, fromClubId: guide.id, type: st.mustSign || youth ? 'libre' : 'traspaso', fee: st.mustSign || youth ? 0 : Math.round(value * 1.1), proposed, vetoed: false, deadlineDay: false, mentor: true });
  }
  const benched = st.player.squadStatus === 'suplente' || st.player.squadStatus === 'juvenil';
  const asked = ask === 'cesion' && !st.mustSign;
  if (st.journey?.ask) delete st.journey.ask;
  if (asked || (benched && age <= 23 && !st.mustSign && !youth && period === 'verano')) {
    const hosts = seen.filter((c) => c.ovr <= ovr + 1 && !st.offers.some((o) => o.fromClubId === c.id)).sort((a, b) => b.ovr - a.ovr).slice(0, 5);
    for (const host of shuffled(rng, hosts).slice(0, asked ? 3 : 1)) st.offers.push({
      id: `l${st.rngSteps.market}-${host.id}`, fromClubId: host.id, type: 'cesion', fee: 0, vetoed: false, deadlineDay: false,
      proposed: { ...st.contract, kind: 'cesion', playingClubId: host.id, promisedStatus: 'titular' },
    });
  }
  const yearsLeft = st.contract.end.year - st.date.year;
  if (!youth && (yearsLeft <= 1) && (st.player.relationships.board > 30) && statusAt(st, current) !== 'suplente') {
    st.offers.unshift({ id: `r${st.rngSteps.market}`, fromClubId: current.id, type: 'renovacion', fee: 0, vetoed: false, deadlineDay: false, proposed: draftContract(st, current, age >= 33 ? 1 : 3) });
  }
  if (current.tier === 5 && st.mustSign && age < 18) st.mustSign = false;
}

/** Contrato de cantera: formativo, corto y con poco sueldo. */
function offerAcademy(st: CareerState, clubs: Club[]): void {
  for (const club of clubs) {
    const gap = academyGap(st, club);
    st.offers.push({
      id: `c${st.rngSteps.market}-${club.id}`, fromClubId: club.id, type: 'cantera', fee: 0, vetoed: false, deadlineDay: false,
      proposed: { ...draftContract(st, club, ACADEMY.years), kind: 'formativo', weeklyWage: ACADEMY.wage, bonuses: { goal: 0, cleanSheet: 0 }, releaseClause: null, promisedStatus: gap >= S.status.titular ? 'titular' : 'rotacion' },
    });
  }
}
function guaranteeMinutes(c: Contract): void {
  c.bet = true;
  if (c.promisedStatus === 'suplente' || c.promisedStatus === 'juvenil') c.promisedStatus = 'rotacion';
}
function offerPromotion(st: CareerState, parent: Club): void {
  const proposed = draftContract(st, parent, 3);
  guaranteeMinutes(proposed);
  st.offers.push({ id: `a${st.rngSteps.market}`, fromClubId: parent.id, type: 'ascenso', fee: 0, vetoed: false, deadlineDay: false, proposed });
}

export type OfferResult = { ok: true } | { ok: false; reason: string };

export function acceptOffer(st: CareerState, offerId: string): OfferResult {
  const offer = st.offers.find((o) => o.id === offerId);
  if (!offer) return { ok: false, reason: 'La oferta ya no está.' };
  if (offer.vetoed) {
    // Tu club se niega: el comprador pone su oferta y tú completas la cláusula.
    const clause = st.contract.releaseClause;
    if (clause === null) return { ok: false, reason: 'Tu contrato no tiene cláusula: el club manda.' };
    const paid = settleClause({ clause, ownFunds: st.player.bank, backing: offer.fee });
    if (!paid.ok) return { ok: false, reason: `Tu club se niega y no te llega para la cláusula: faltan ${paid.shortfall.toLocaleString('es')} €.` };
    st.player.bank -= paid.paidByPlayer;
    st.highestClausePaid = Math.max(st.highestClausePaid, clause);
  } else if (offer.type === 'clausula') st.highestClausePaid = Math.max(st.highestClausePaid, offer.fee);

  const club = offer.type === 'cantera' ? openAcademy(st, clubOf(st, offer.fromClubId)) : clubOf(st, offer.fromClubId);
  st.contract = { ...offer.proposed, start: st.date, ...(offer.type === 'cantera' ? { ownerClubId: club.id, playingClubId: club.id } : {}) };
  if (offer.signing) { st.player.bank += offer.signing; st.careerEarnings += offer.signing; }
  if (offer.type !== 'renovacion') moveTo(st, club.id, offer.type === 'cesion');
  pushLog(st, offer.type === 'ascenso' ? `⬆️ Subes al primer equipo: ${club.identity.name}.` : offer.type === 'cantera' ? `🌱 Entras en la cantera: ${club.identity.name}.` : offer.type === 'renovacion' ? `✍️ Renuevas con ${club.identity.name}.`
    : `✈️ ${offer.type === 'cesion' ? 'Cedido al' : 'Fichas por'} ${club.identity.name}${offer.fee ? ` por ${(offer.fee / 1e6).toFixed(1)} M€` : ''}.`);
  if (offer.type !== 'renovacion') addMoment(st, { type: 'presentacion', clubId: club.id, year: st.date.year });
  st.offers = [];
  delete st.table;
  st.mustSign = false;
  return { ok: true };
}

/** Cierra el tramo de estadísticas en el club actual y te coloca en el nuevo. */
export function moveTo(st: CareerState, clubId: string, loan: boolean): void {
  closeSpell(st);
  const p = st.player;
  const promoted = clubOf(st, p.clubId).parentId === clubId;
  if (!loan && !promoted && p.clubId !== clubId) leaveClub(st, p.clubId, clubId);
  p.clubId = clubId;
  Object.assign(p.relationships, { coach: memoryOf(st).mentor?.clubId === clubId ? BALANCE_CONFIG.memory.mentor.welcome : 55, dressingRoom: 50, fans: 45, board: 55 });
  p.squadStatus = computeStatus(st);
  p.jersey = welcomeNumber(st, clubOf(st, clubId));
  if (st.journey?.dream === clubId) delete st.journey.dream;
  if (!loan) p.reputation = clamp(p.reputation + 3, 0, 100);
}

export function closeSpell(st: CareerState): void {
  const p = st.player;
  if (p.season.appearances > 0) {
    st.history.push({
      year: st.season.year, clubId: p.clubId, loan: st.contract.kind === 'cesion' && st.contract.ownerClubId !== p.clubId,
      from: { year: st.season.year, week: BALANCE_CONFIG.career.seasonStartWeek }, to: st.date, stats: p.season, ovrAtEnd: userOvr(st),
    });
  }
  p.season = emptyStats();
}

/** Una vez por temporada: cambia el tipo de cláusula y con ella el sueldo. */
export function renegotiateClause(st: CareerState, policy: ClausePolicy): OfferResult {
  if (st.season.renegotiated) return { ok: false, reason: 'Ya negociaste la cláusula esta temporada.' };
  if (st.contract.kind !== 'profesional') return { ok: false, reason: 'Solo con contrato profesional en tu propio club.' };
  if (policy === 'rebajada' && st.player.relationships.board < 40) return { ok: false, reason: 'La directiva no se fía de ti: no acepta rebajarla.' };
  const value = userValue(st);
  const factor = market.clause.wageFactor;
  st.contract.weeklyWage = Math.round(st.contract.weeklyWage * factor[policy] / factor[st.contract.clausePolicy]);
  st.contract.clausePolicy = policy;
  delete st.contract.lowClause;
  st.contract.releaseClause = releaseClause(value, policy);
  st.season.renegotiated = true;
  st.player.relationships.board = clamp(st.player.relationships.board + (policy === 'blindada' ? 6 : policy === 'rebajada' ? -6 : 0), 0, 100);
  return { ok: true };
}
