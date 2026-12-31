import { BARGAIN as B } from '../../config/bargain.ts';
import type { AskId, BargainTable, CareerState, Club, Contract, Counter, ExitKind, SquadStatus, StatLine, Terms, TransferOffer } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { journeyOf } from './aims.ts';
import { acceptOffer, draftContract, userValue, type OfferResult } from './contracts.ts';
import { reachOf, zoneOf } from './homeland.ts';
import { lifeOf } from './life.ts';
import { ownerOf, spareNumber } from './number.ts';
import { shuffled } from './schedule.ts';
import { clubOf, draw, inLeague, isMinor, pushLog, userOvr } from './world.ts';

const UP: Partial<Record<SquadStatus, SquadStatus>> = { juvenil: 'rotacion', suplente: 'rotacion', rotacion: 'titular', titular: 'estrella' };
const RANK: SquadStatus[] = ['juvenil', 'suplente', 'rotacion', 'titular', 'estrella', 'capitan'];
const EXITS: AskId[] = ['traspaso', 'cesion', 'opcion'];
export const ASKS: AskId[] = ['sueldo', 'prima', 'gol', 'titulo', 'papel', 'dorsal', 'anos', 'clausula', 'traspaso', 'cesion', 'opcion'];
const no = (reason: string): OfferResult => ({ ok: false, reason });
const ageOf = (st: CareerState): number => ageAt(st.player.birth, st.date);
const isBack = (st: CareerState): boolean => ['POR', 'DFC', 'LI', 'LD'].includes(st.player.position);
export const dealable = (o: TransferOffer): boolean => !['cantera', 'ascenso', 'cesion'].includes(o.type);

export interface Reason { id: 'curso' | 'metas' | 'titulos' | 'rivales' | 'directiva' | 'fama' | 'nivel' | 'minutos' | 'promesa' | 'agente'; by: number }
/** Con qué llegas a la mesa: tu curso, tus títulos, quién más te quiere y cómo te llevas con la directiva. */
export function reasonsFor(st: CareerState, club: Club): Reason[] {
  const P = B.power;
  const own = club.id === st.player.clubId;
  const last = st.lastReview;
  const out: Reason[] = [];
  if (last?.stats.averageRating) out.push({ id: 'curso', by: (last.stats.averageRating - P.normal) * P.rating });
  if (last && last.stats.minutes < 900) out.push({ id: 'minutos', by: P.minutes });
  const met = st.journey?.metAims;
  if (met && met.year === last?.year) out.push({ id: 'metas', by: met.n * P.aim });
  out.push({ id: 'titulos', by: Math.min(3, last?.honours.length ?? 0) * P.title });
  out.push({ id: 'rivales', by: Math.min(4, st.offers.filter((o) => o.fromClubId !== club.id && dealable(o)).length) * P.rival });
  if (own) out.push({ id: 'directiva', by: (st.player.relationships.board - 50) * P.board });
  out.push({ id: 'nivel', by: clamp((userOvr(st) - club.ovr) * P.gap, -20, 20) }, { id: 'fama', by: (st.player.reputation - 30) * P.fame });
  if (own && st.contract.broken) out.push({ id: 'promesa', by: P.broken });
  if (lifeOf(st).staff.includes('representante')) out.push({ id: 'agente', by: P.agent });
  return out.map((r) => ({ ...r, by: Math.round(r.by) })).filter((r) => r.by !== 0);
}
export const powerFor = (st: CareerState, club: Club): number => clamp(B.power.base + reasonsFor(st, club).reduce((n, r) => n + r.by, 0), 5, 95);

const windowKey = (st: CareerState): number => st.date.year * 100 + st.date.week;
/** Por qué tu club no se sienta ahora; null si puede. */
export function ownTableBlocked(st: CareerState): string | null {
  const club = clubOf(st, st.player.clubId);
  if (st.phase !== 'mercado' || club.tier === 5 || isMinor(club) || st.contract.kind !== 'profesional' || st.contract.ownerClubId !== club.id) return 'Ahora no hay contrato que negociar.';
  if (st.journey?.tabled === windowKey(st)) return 'Ya os sentasteis en este mercado.';
  const renewal = st.offers.some((o) => o.type === 'renovacion');
  if (st.mustSign && !renewal) return 'Tu contrato acabó y el club no te ofrece otro.';
  if (!renewal && powerFor(st, club) < B.sit) return 'Tras este curso, la directiva no quiere sentarse. Demuéstralo en el campo.';
  return null;
}

function termsOf(st: CareerState, c: Contract, signing = 0): Terms {
  return { wage: c.weeklyWage, signing, goal: isBack(st) ? c.bonuses.cleanSheet : c.bonuses.goal, title: c.titleBonus ?? 0, years: Math.max(1, c.end.year - st.date.year), clause: c.releaseClause, status: c.promisedStatus };
}
/** Abre la mesa con tu club (`null`) o con quien te hizo la oferta. */
export function openTable(st: CareerState, offerId: string | null, mode: 'agente' | 'tu'): OfferResult {
  if (st.phase !== 'mercado' || st.table) return no('Ahora no se puede negociar.');
  const offer = offerId === null ? st.offers.find((o) => o.type === 'renovacion') : st.offers.find((o) => o.id === offerId);
  if (offerId !== null && (!offer || !dealable(offer))) return no('Estas condiciones no se negocian.');
  if (offer?.talked) return no('Ya hablasteis: es su última palabra.');
  const club = clubOf(st, offer?.fromClubId ?? st.player.clubId);
  const own = club.id === st.player.clubId;
  if (own) { const why = ownTableBlocked(st); if (why) return no(why); journeyOf(st).tabled = windowKey(st); }
  const start = offer ? termsOf(st, offer.proposed, offer.signing) : termsOf(st, st.contract);
  const draft = draftContract(st, club, 1).weeklyWage;
  const power = powerFor(st, club);
  const t: BargainTable = { clubId: club.id, offerId: offer?.id ?? null, mode, patience: B.patience, power, start, terms: { ...start }, maxWage: Math.round(Math.max(start.wage * B.cap.wage, draft * B.cap.draft)), wins: [], lines: [{ who: 'club', key: power >= 65 ? 'hola-bien' : power >= B.cut ? 'hola' : 'hola-mal' }] };
  st.table = t;
  if (offer) offer.talked = true;
  if (mode === 'agente') agentDeal(st, t);
  else if (own && power < B.cut && start.wage > B.cut_.wage * draft) {
    t.counter = { ask: 'rebaja', key: 'rebaja', terms: { ...start, wage: Math.round(start.wage * B.cut_.wage), years: Math.min(maxYears(st), start.years + B.cut_.years) } };
    t.lines.push({ who: 'club', key: 'rebaja', terms: t.counter.terms });
  }
  return { ok: true };
}
/** Tu agente va solo: mejora segura, sin tensar la cuerda. */
function agentDeal(st: CareerState, t: BargainTable): void {
  const A = B.agent;
  t.terms.wage = Math.min(t.maxWage, Math.round(t.start.wage * (A.wage + t.power / 100 * A.perPower)));
  if (t.power >= A.power) t.terms.signing += Math.round(t.start.wage * A.signing);
  if (t.offerId === null) t.terms.years = Math.min(maxYears(st), t.start.years + 1);
  t.last = true;
  t.lines.push({ who: 'agente', key: 'agente', terms: { ...t.terms } });
}
const maxYears = (st: CareerState): number => (ageOf(st) >= 33 ? B.cap.veteranYears : B.cap.years);

/** Por qué no tiene sentido pedir eso; null si se puede. */
export function askBlockedAt(st: CareerState, t: BargainTable, ask: AskId): string | null {
  const club = clubOf(st, t.clubId);
  const own = t.clubId === st.player.clubId;
  const k = t.terms;
  const C = B.cap;
  switch (ask) {
    case 'sueldo': return k.wage >= t.maxWage ? 'Han llegado a su tope.' : null;
    case 'prima': return k.signing >= k.wage * C.signing ? 'No hay más prima.' : null;
    case 'gol': return k.goal >= k.wage * C.goal ? 'No hay más prima.' : null;
    case 'titulo': return k.title >= k.wage * C.title ? 'No hay más prima.' : null;
    case 'papel': return !UP[k.status] ? 'Ya es el papel más alto.' : userOvr(st) < club.ovr - (k.status === 'titular' ? 1 : 6) ? 'Ese papel aún hay que ganárselo.' : null;
    case 'dorsal': return k.jersey === 10 || (own && st.player.jersey === 10) ? 'El 10 ya es tuyo.' : st.player.position === 'POR' ? 'El 10 no es para un portero.' : null;
    case 'anos': return k.years >= maxYears(st) ? 'No firman más años.' : null;
    case 'clausula': return k.clause === null || k.clause <= userValue(st) * C.clause ? 'No la bajan más.' : null;
    default:
      if (!own) return 'Eso se habla con tu club.';
      if (st.mustSign) return 'Tu contrato acabó: ya eres libre.';
      return ask !== 'traspaso' && ageOf(st) > B.loan.maxAge ? `Las cesiones son hasta los ${B.loan.maxAge} años.` : null;
  }
}
function grant(st: CareerState, t: BargainTable, ask: AskId): Terms {
  const k = { ...t.terms };
  const G = B.gain;
  if (ask === 'sueldo') k.wage = Math.min(t.maxWage, Math.round(k.wage * G.wage));
  else if (ask === 'prima') k.signing += Math.round(k.wage * G.signing);
  else if (ask === 'gol') k.goal = Math.round(Math.max(k.goal * G.goal, k.wage * G.goalFloor));
  else if (ask === 'titulo') k.title += Math.round(k.wage * G.title);
  else if (ask === 'papel') k.status = UP[k.status] ?? k.status;
  else if (ask === 'dorsal') k.jersey = 10;
  else if (ask === 'anos') k.years++;
  else if (ask === 'clausula' && k.clause !== null) k.clause = Math.round(Math.max(k.clause * G.clause, userValue(st) * B.cap.clause));
  return k;
}
/** «Sí, pero…»: lo que pides con un precio, o algo parecido a lo que pides. */
function counterFor(st: CareerState, t: BargainTable, ask: AskId, roll: number): Counter {
  const terms = grant(st, t, ask);
  const C = B.cost;
  const loan = askBlockedAt(st, t, 'cesion') === null;
  if (ask === 'traspaso' && loan) return { ask, key: 'mejor-opcion', terms: t.terms, exit: 'opcion' };
  if (ask === 'opcion') return { ask, key: 'solo-cesion', terms: t.terms, exit: 'cesion' };
  if (EXITS.includes(ask)) return { ask, key: 'quedate', terms: { ...t.terms, wage: Math.min(t.maxWage, Math.round(t.terms.wage * B.gain.wage)), status: askBlockedAt(st, t, 'papel') ? t.terms.status : UP[t.terms.status]! } };
  const years = Math.min(maxYears(st), terms.years + C.years);
  if (ask === 'sueldo' && roll < 0.6 && years > terms.years) return { ask, key: 'mas-anos', terms: { ...terms, years } };
  if (ask === 'sueldo' && terms.clause !== null) return { ask, key: 'mas-clausula', terms: { ...terms, clause: Math.round(terms.clause * C.clause) } };
  if (ask === 'dorsal' && years > terms.years && roll < 0.5) return { ask, key: 'mas-anos', terms: { ...terms, years } };
  if (ask === 'sueldo') return { ask, key: 'menos-prima', terms: { ...terms, goal: Math.round(terms.goal * 0.5) } };
  const big = ask === 'papel' || ask === 'clausula';
  return { ask, key: 'menos-sueldo', terms: { ...terms, wage: Math.round(terms.wage * (big ? C.wage : C.small)) } };
}
export function chanceOf(t: BargainTable, ask: AskId): number {
  const C = B.chance;
  return clamp(C.base[ask] + (t.power - 50) / 100 * C.power - t.wins.length * C.perWin - t.wins.filter((w) => w === ask).length * C.again, C.min, C.max);
}

/** Pones algo sobre la mesa. El club acepta, se niega o propone un cambio. */
export function askFor(st: CareerState, ask: AskId): OfferResult {
  const t = st.table;
  if (!t || t.last || t.counter) return no('Primero responde a lo que te proponen.');
  const why = askBlockedAt(st, t, ask);
  if (why) return no(why);
  t.lines.push({ who: 'tu', key: 'pido', ask });
  const rng = draw(st, 'market');
  const roll = rng();
  const yes = chanceOf(t, ask);
  if (roll < yes) {
    t.wins.push(ask);
    if (EXITS.includes(ask)) { leaveBy(st, ask as ExitKind); return { ok: true }; }
    t.terms = grant(st, t, ask);
    t.lines.push({ who: 'club', key: 'si', ask });
    const rivals = st.offers.filter((o) => o.fromClubId !== t.clubId && dealable(o));
    const rival = rivals[Math.floor(rng() * rivals.length)];
    if (rival && rng() < B.rivalRaise) { rival.proposed.weeklyWage = Math.round(rival.proposed.weeklyWage * B.rivalWage); t.lines.push({ who: 'agente', key: 'puja', rival: rival.fromClubId }); }
  } else if (roll < yes + (1 - yes) * B.chance.counter) {
    t.counter = counterFor(st, t, ask, rng());
    t.lines.push({ who: 'club', key: t.counter.key, ask, terms: t.counter.terms });
  } else loseTemper(st, t, 'no', rng());
  return { ok: true };
}
/** Una negativa gasta paciencia. Sin paciencia dejan su última oferta; un club de fuera a veces se marcha. */
function loseTemper(st: CareerState, t: BargainTable, key: string, roll: number): void {
  t.patience--;
  if (t.patience > 0) { t.lines.push({ who: 'club', key }); return; }
  const own = t.clubId === st.player.clubId;
  if (own) st.player.relationships.board = clamp(st.player.relationships.board + B.promise.board, 0, 100);
  if (!own && roll < B.walkAway && st.offers.length > 1) {
    st.offers = st.offers.filter((o) => o.id !== t.offerId);
    delete st.table;
    pushLog(st, `🚪 ${clubOf(st, t.clubId).identity.name} se levanta de la mesa y retira su oferta.`);
    return;
  }
  t.last = true;
  t.lines.push({ who: 'club', key: 'ultima' });
}
/** Respondes a la contraoferta. Decir que no también cansa. */
export function answerCounter(st: CareerState, yes: boolean, late = false): OfferResult {
  const t = st.table;
  const c = t?.counter;
  if (!t || !c) return no('No hay nada que responder.');
  delete t.counter;
  t.lines.push({ who: 'tu', key: yes ? 'acepto' : late ? 'callado' : 'rechazo' });
  if (yes) {
    if (c.exit) { leaveBy(st, c.exit); return { ok: true }; }
    t.terms = c.terms;
    if (c.ask !== 'rebaja') t.wins.push(c.ask);
    t.lines.push({ who: 'club', key: 'trato' });
  } else loseTemper(st, t, 'vale', draw(st, 'market')());
  return { ok: true };
}

/** Firmas lo pactado. */
export function signTable(st: CareerState): OfferResult {
  const t = st.table;
  if (!t || t.counter) return no('Primero responde a lo que te proponen.');
  const club = clubOf(st, t.clubId);
  let offer = st.offers.find((o) => o.id === t.offerId);
  if (!offer) {
    if (t.offerId !== null) return no('La oferta ya no está.');
    offer = { id: 'mesa', fromClubId: club.id, type: 'renovacion', fee: 0, vetoed: false, deadlineDay: false, proposed: { ...st.contract } };
    st.offers.push(offer);
  }
  const k = t.terms;
  const c = offer.proposed;
  applyTerms(st, offer, k, t.start);
  const done = acceptOffer(st, offer.id);
  if (!done.ok) { offer.proposed = c; return done; }
  delete st.contract.broken;
  if (k.jersey) wear(st, k.jersey);
  delete st.table;
  return done;
}
function applyTerms(st: CareerState, offer: TransferOffer, k: Terms, start: Terms): void {
  const c = offer.proposed;
  const { titleBonus: _t, ...rest } = c;
  offer.proposed = {
    ...rest, weeklyWage: k.wage, end: { year: st.date.year + k.years, week: 26 }, releaseClause: k.clause, promisedStatus: k.status,
    bonuses: isBack(st) ? { ...c.bonuses, cleanSheet: k.goal } : { ...c.bonuses, goal: k.goal }, ...(k.title ? { titleBonus: k.title } : {}),
    ...(RANK.indexOf(k.status) > RANK.indexOf(start.status) ? { promise: true as const } : {}), ...(k.clause !== null && start.clause !== null && k.clause < start.clause ? { lowClause: true as const } : {}),
  };
  if (k.signing) offer.signing = k.signing;
}
function wear(st: CareerState, n: number): void {
  const club = clubOf(st, st.player.clubId);
  const owner = ownerOf(club, n);
  if (owner) owner.jersey = spareNumber(club, n * 3 + owner.ovr);
  st.player.jersey = n;
  pushLog(st, `🔟 El 10 del ${club.identity.name} es tuyo${owner ? `, y ${owner.name} cambia de número` : ''}.`);
}
/** Te levantas sin firmar: sigue en pie la oferta que había. */
export function leaveTable(st: CareerState): void {
  const t = st.table;
  if (!t) return;
  const offer = st.offers.find((o) => o.id === t.offerId);
  if (offer) applyTerms(st, offer, t.terms, t.start);
  delete st.table;
}

/** Tu club te deja salir: llegan los interesados y ya no hay veto. */
function leaveBy(st: CareerState, exit: ExitKind): void {
  const rng = draw(st, 'market');
  const ovr = userOvr(st);
  const own = st.player.clubId;
  const reach = reachOf(st, ovr);
  const free = st.clubs.filter((c) => inLeague(c) && c.id !== own && c.tier !== 5 && !isMinor(c) && zoneOf(st, c) <= reach && !st.offers.some((o) => o.fromClubId === c.id));
  const near = (gap: number) => [...free].filter((c) => c.ovr <= ovr + gap).sort((a, b) => Math.abs(a.ovr - ovr) - Math.abs(b.ovr - ovr)).slice(0, 8);
  const value = userValue(st);
  if (exit === 'traspaso') {
    for (const o of st.offers) o.vetoed = false;
    for (const c of shuffled(rng, near(5)).slice(0, B.sale.clubs)) st.offers.push({ id: `v${st.rngSteps.market}-${c.id}`, fromClubId: c.id, type: 'traspaso', fee: Math.round(value * B.sale.fee), vetoed: false, deadlineDay: false, proposed: draftContract(st, c, ageOf(st) >= 33 ? 1 : 3) });
  } else {
    const price = Math.round(value * B.loan.option);
    for (const c of shuffled(rng, near(1)).slice(0, B.loan.hosts)) st.offers.push({
      id: `p${st.rngSteps.market}-${c.id}`, fromClubId: c.id, type: 'cesion', fee: 0, vetoed: false, deadlineDay: false,
      proposed: { ...st.contract, kind: 'cesion', playingClubId: c.id, promisedStatus: 'titular', ...(exit === 'opcion' ? { buyOption: price } : {}) },
    });
  }
  delete st.table;
  pushLog(st, exit === 'traspaso' ? '🤝 El club acepta venderte: elige destino.' : exit === 'opcion' ? '🤝 El club acepta cederte con opción de compra: elige destino.' : '🤝 El club acepta cederte: elige destino.');
}

/** Fin de la cesión: si convenciste, el club que te tuvo paga la opción. Se decide en el mercado de verano. */
export function settleOption(st: CareerState, hostId: string, stats: StatLine, share: number): string | null {
  const price = st.contract.buyOption;
  delete st.contract.buyOption;
  if (!price) return null;
  const name = clubOf(st, hostId).identity.name;
  if ((stats.averageRating ?? 0) < B.loan.rating || share < B.loan.share) return `El ${name} no ejecuta la opción de compra.`;
  journeyOf(st).option = { clubId: hostId, fee: price };
  return `El ${name} ejecuta la opción de compra: tú decides si firmas.`;
}
export function offerOption(st: CareerState): void {
  const o = st.journey?.option;
  if (!o) return;
  delete st.journey!.option;
  if (st.phase !== 'mercado') return;
  st.offers = st.offers.filter((x) => x.fromClubId !== o.clubId);
  st.offers.unshift({ id: `k${st.rngSteps.market}-${o.clubId}`, fromClubId: o.clubId, type: st.mustSign ? 'libre' : 'traspaso', fee: st.mustSign ? 0 : o.fee, vetoed: false, deadlineDay: false, option: true, proposed: draftContract(st, clubOf(st, o.clubId), ageOf(st) >= 33 ? 1 : 4) });
}

/** Fin de curso: ¿cumplieron el papel que firmaron? Una lesión larga no cuenta como falta suya. */
export function checkPromise(st: CareerState, stats: StatLine, share: number, hurt: boolean): string | null {
  const c = st.contract;
  if (!c.promise || (c.promisedStatus !== 'titular' && c.promisedStatus !== 'estrella') || hurt || c.start.year >= st.season.year + 1) return null;
  if (share >= B.promise[c.promisedStatus] || stats.appearances === 0 && st.season.teamMatches === 0) return null;
  c.broken = true;
  return 'El club te prometió un sitio y no cumplió: puedes reclamarlo en el mercado.';
}
/** Reclamas la promesa rota: dinero, o la puerta más barata. */
export function claimPromise(st: CareerState, how: 'dinero' | 'salida'): OfferResult {
  const c = st.contract;
  if (!c.broken || st.phase !== 'mercado') return no('No hay nada que reclamar.');
  delete c.broken;
  delete c.promise;
  if (how === 'dinero') {
    const money = Math.round(c.weeklyWage * B.promise.wages);
    st.player.bank += money;
    st.careerEarnings += money;
    pushLog(st, `⚖️ El club te compensa con ${money.toLocaleString('es')} € por no cumplir.`);
  } else {
    if (c.releaseClause !== null) { c.releaseClause = Math.round(c.releaseClause * B.promise.clause); c.lowClause = true; }
    for (const o of st.offers) o.vetoed = false;
    pushLog(st, '⚖️ El club no cumplió: tu cláusula baja a la mitad y no puede vetar tu salida.');
  }
  return { ok: true };
}
