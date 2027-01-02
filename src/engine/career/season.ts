import { ROOTS } from '../../config/giants.ts';
import { growProtege } from './protege.ts';
import { ARCHIVE, closeAcademy, missing, parentOf } from './academy.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { CareerState, Club, Honour, RetirementSummary, SeasonReview, StatLine } from '../../types/index.ts';
import { ageAt, canRetire, mustRetire } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import { ageOneSeason } from './aging.ts';
import { closeSpell, moveTo, openMarket, userValue } from './contracts.ts';
import { releaseClause } from './market.ts';
import { overall } from './rating.ts';
import { openSeason } from './continental.ts';
import { standings } from './schedule.ts';
import { hasSummerCup, openQualifiers } from './national.ts';
import { givePoints } from './skills.ts';
import { moveMentor } from './memory.ts';
import { computeStatus } from './squads.ts';
import { summerMoves } from './worldnews.ts';
import { holdGala, wonAwards } from './awards.ts';
import { addMoment, closeStorySeason, leagueChampions, NEMESIS_ID, rivalShines, storyOf } from './story.ts';
import { libertadoresSpots } from './libertadores.ts';
import { checkPromise, offerOption, settleOption } from './bargain.ts';
import { sumStats } from './stats.ts';
import { closeAims, journeyOf, openAims } from './aims.ts';
import { namesAt, unused } from './locals.ts';
import { capped, rate, syncNations } from './nations.ts';
import { clubOf, draw, emptyStats, isNationId, seats, makeSquadPlayer, pushLog } from './world.ts';

const B = BALANCE_CONFIG;
const S = B.season;

/** Cierra el curso: premios, evolución, ascensos y plazas europeas. */
export function finishSeason(st: CareerState): void {
  const p = st.player;
  const year = st.season.year;
  const club = clubOf(st, p.clubId);
  const age = year - p.birth.year;
  const coachTrust = p.relationships.coach;
  const notes: string[] = [];
  const honours: Honour[] = [];
  const table = standings(st, club.competitionId);
  const position = table.findIndex((r) => r.clubId === club.id) + 1;
  if (position === 1) honours.push({ type: 'liga', competitionId: club.competitionId, clubId: club.id, year: year + 1 });

  closeSpell(st);
  const stats = sumStats(st.history.filter((h) => h.year === year).map((h) => h.stats));
  const ovrBefore = overall(p.attributes, p.archetype);
  const rng = draw(st, 'career');
  const topScorer = 12 + Math.floor(rng() * 7);
  if (stats.goals >= topScorer) honours.push({ type: 'bota-de-oro', competitionId: club.competitionId, clubId: club.id, year: year + 1 });
  const titles = st.honours.filter((h) => h.year === year + 1).length + honours.length;
  const goldenScore = ovrBefore + stats.goals * 0.12 + stats.assists * 0.1 + stats.cleanSheets * 0.14 + ((stats.averageRating ?? 6) - 6.5) * 3 + titles * 1.6 + (club.tier <= 2 ? 0 : -8);
  const golden = goldenScore > 95.5 + rng() * 5;
  if (golden) honours.push({ type: 'balon-de-oro', competitionId: null, clubId: club.id, year: year + 1 });
  if (position === 1) addMoment(st, { type: 'campeon', clubId: club.id, competitionId: club.competitionId, year: year + 1 });
  const champions = leagueChampions(st);
  const rivalGolden = rivalShines(st, golden);
  const gala = holdGala(st, { stats, score: goldenScore, golden, boot: stats.goals >= topScorer, topScorer, rivalGolden });
  honours.push(...wonAwards(gala).map((award) => ({ type: 'premio-individual' as const, award, competitionId: null, clubId: club.id, year: year + 1 })));
  addMoment(st, { type: 'gala', clubId: club.id, year: year + 1, gala });
  st.honours.push(...honours);
  notes.push(...closeAims(st, stats));
  const won = st.honours.filter((h) => h.year === year + 1 && h.clubId === club.id && h.type !== 'premio-individual' && h.type !== 'balon-de-oro' && h.type !== 'bota-de-oro').length;
  const reward = won * (st.contract.titleBonus ?? 0);
  if (reward) { p.bank += reward; st.careerEarnings += reward; notes.push(`Primas por título: +${reward.toLocaleString('es')} €.`); }
  for (const h of honours) p.reputation = clamp(p.reputation + (h.type === 'balon-de-oro' ? 15 : 5), 0, 100);

  // Tu evolución. Una gran temporada joven eleva el techo.
  const minutesShare = st.season.teamMatches > 0 ? stats.minutes / (st.season.teamMatches * 90) : 0;
  p.attributes = ageOneSeason({ attributes: p.attributes, archetype: p.archetype, potential: p.potential, age, minutesShare, physicalCare: p.physicalCare }, rng);
  if (age <= 26 && (stats.averageRating ?? 0) >= 7.3 && minutesShare > 0.5) {
    p.potential = Math.min(99, p.potential + 1);
    notes.push('Los ojeadores revisan tu techo al alza.');
  }
  const ovrAfter = overall(p.attributes, p.archetype);
  p.peakOvr = Math.max(p.peakOvr, ovrAfter);
  const broken = checkPromise(st, stats, minutesShare, p.injury !== null || p.injuryHistory.some((i) => i.matchdaysMissed >= 6 && (i.startedAt.year === year ? i.startedAt.week >= 26 : i.startedAt.year === year + 1)));
  if (broken) notes.push(broken);
  if (minutesShare < 0.35) notes.push('Pocos minutos: creces menos de lo que podrías.');
  if (age >= B.career.stageStartAge.ocaso) notes.push(p.physicalCare >= 60 ? 'Te cuidas: el cuerpo aguanta mejor el paso del tiempo.' : 'El cuerpo pasa factura. Descansar más frenaría la caída.');

  st.date = { year: year + 1, week: 30 };
  qualifyEurope(st);
  const parent = parentOf(st);
  const need = missing(st);
  if (parent) notes.push(need ? `El primer equipo te sigue: te ${need === 1 ? 'falta 1 punto' : `faltan ${need} puntos`} para subir al ${parent.identity.name}.` : `⬆️ El DT del ${parent.identity.name} te quiere arriba.`);
  notes.push(...promoteAndRelegate(st, club));
  ageClubs(st);
  const kid = growProtege(st);
  if (kid) notes.push(kid);
  closeStorySeason(st, rivalGolden, champions);
  st.lastReview = { year, age, clubId: club.id, position, competitionId: club.competitionId, stats, ovrBefore, ovrAfter, honours: st.honours.filter((h) => h.year === year + 1), notes } satisfies SeasonReview;
  if (st.contract.ownerClubId !== st.contract.playingClubId) {
    const bought = settleOption(st, club.id, stats, minutesShare);
    if (bought) notes.push(bought);
    st.contract.playingClubId = st.contract.ownerClubId;
    st.contract.kind = 'profesional';
    moveTo(st, st.contract.ownerClubId, true);
    notes.push(`Termina la cesión: vuelves al ${clubOf(st, p.clubId).identity.name}.`);
  }
  moveMentor(st, coachTrust, club.id);
  givePoints(st, 1);
  p.energy = 100;
  p.injury = null;
  p.discipline = { yellows: 0, suspended: 0 };
  p.form *= 0.4;
  pushLog(st, `📅 Fin de temporada ${year}/${(year + 1) % 100}: ${position}.º, ${stats.goals} goles, ${stats.assists} asistencias.`);
  st.phase = 'fin-temporada';
}

/** Del resumen al mercado de verano; o al retiro si la edad manda. */
export function closeReview(st: CareerState): void {
  if (mustRetire(ageAt(st.player.birth, st.date))) { sayGoodbye(st, 'edad'); return; }
  openMarket(st, 'verano');
  offerOption(st);
}

export function startSeason(st: CareerState): void {
  if (st.mustSign) throw new Error('Sin contrato no hay temporada');
  st.date = { year: st.date.year, week: B.career.seasonStartWeek };
  st.offers = [];
  st.player.season = emptyStats();
  if (st.contract.releaseClause !== null && !st.contract.lowClause) st.contract.releaseClause = Math.max(st.contract.releaseClause, releaseClause(userValue(st), st.contract.clausePolicy));
  closeAcademy(st);
  st.player.squadStatus = computeStatus(st);
  openSeason(st);
  if (hasSummerCup(st.season.year)) openQualifiers(st);
  storyOf(st);
  openAims(st);
  if (st.history.length) summerMoves(st);
  st.phase = 'semana';
}

export function qualifyEurope(st: CareerState): void {
  Object.assign(st, seats((id) => standings(st, id).map((r) => r.clubId)));
  st.libertadores = libertadoresSpots(st, (id) => standings(st, id).map((r) => r.clubId));
}

export function promoteAndRelegate(st: CareerState, own: Club): string[] {
  const n = S.promoted;
  const notes: string[] = [];
  for (const [low, high] of Object.entries(S.promotions)) {
    // En una partida antigua, las ligas recién llegadas no han jugado este curso.
    if (![low, high].every((id) => st.season.fixtures.some((f) => f.competitionId === id))) continue;
    const up = standings(st, low).slice(0, n).map((r) => clubOf(st, r.clubId));
    const down = standings(st, high).slice(-n).map((r) => clubOf(st, r.clubId));
    const tier = down[0]!.tier;
    up.forEach((c) => { c.competitionId = high; c.tier = tier; c.baseOvr += 4; if (c.root !== undefined) c.root += 2; });
    down.forEach((c) => { c.competitionId = low; c.tier = 4; c.baseOvr -= 3; if (c.root !== undefined) c.root -= 1; });
    if (up.includes(own)) notes.push('⬆️ ¡Ascenso a Primera!');
    if (down.includes(own)) notes.push('⬇️ Descenso a Segunda.');
  }
  return notes;
}

/** Los demás también cumplen años: crecen, declinan y dejan paso a canteranos. */
export function ageClubs(st: CareerState): void {
  const rng = draw(st, 'career');
  const before = capped(st.clubs);
  const taken = new Set(st.clubs.flatMap((c) => c.squad.map((q) => q.name)));
  for (const club of st.clubs) {
    if (club.competitionId === ARCHIVE) continue;
    // El tuyo, si eres quien entrena, sube y baja por lo que haces.
    club.root = club.id === st.manager?.clubId ? club.baseOvr : club.root ?? club.baseOvr;
    club.baseOvr = clamp(Math.round(club.baseOvr + (rng() - 0.5) * 2.4 + (club.root - club.baseOvr) * ROOTS), 52, 92);
    club.squad = club.squad.map((q) => {
      if (q.id === NEMESIS_ID) return q;
      const age = ageAt(q.birth, st.date);
      const youth = club.tier === 5 || club.parentId !== undefined;
      if (age > (club.parentId ? 21 : youth ? 18 : 33 + rng() * 4)) {
        const names = namesAt(club, rng);
        const kid = makeSquadPlayer(`${club.id}-${q.jersey - 1}-${st.date.year}`, q.position, club.baseOvr - 1 + (rng() - 0.5) * 7, club.parentId ? 17 : youth ? 15 : 18 + Math.floor(rng() * 8), st.date.year, q.jersey, names, rng);
        return { ...kid, name: unused(kid.name, names, taken, rng) };
      }
      const drift = age < 24 ? Math.min(3, (q.potential - q.ovr) * 0.4) : age < 30 ? 0.3 : -(age - 29) * 0.5;
      const pull = (club.baseOvr - q.ovr) * (q.ovr > club.baseOvr ? 0.1 : 0.25); // fichajes: el club tiende a su nivel
      return { ...q, ovr: clamp(Math.round(q.ovr + drift + pull + (rng() - 0.5) * 2), 50, 97) };
    });
    rate(club);
  }
  // La selección es la misma gente que los clubes, también al cumplir años.
  syncNations(st.clubs, st.date.year, before);
  for (const c of st.clubs) if (isNationId(c.id)) rate(c);
}

/** Antes de colgar las botas, un último partido en tu estadio. En el barrio no hay despedida. */
export function sayGoodbye(st: CareerState, reason: RetirementSummary['reason']): boolean {
  if (reason === 'voluntario' && !canRetire(ageAt(st.player.birth, st.date))) return false;
  if (clubOf(st, st.player.clubId).tier === 5 || reason === 'sin-ofertas') return retire(st, reason);
  journeyOf(st).farewell = { reason };
  st.offers = [];
  st.pendingDecision = null;
  st.phase = 'despedida';
  return true;
}

export function retire(st: CareerState, reason: RetirementSummary['reason']): boolean {
  const p = st.player;
  const age = ageAt(p.birth, st.date);
  if (reason === 'voluntario' && !canRetire(age)) return false;
  closeSpell(st);
  const clubs: RetirementSummary['clubs'] = [];
  for (const h of st.history) {
    const last = clubs.at(-1);
    if (last && last.clubId === h.clubId && last.loan === h.loan) { last.stats = sumStats([last.stats, h.stats]); last.to = h.to; } else clubs.push({ clubId: h.clubId, from: h.from, to: h.to, loan: h.loan, stats: h.stats });
  }
  const count = (type: Honour['type']) => st.honours.filter((h) => h.type === type).length;
  const totals = sumStats(clubs.map((c) => c.stats));
  const merit = (p.peakOvr - 60) * 0.75 + totals.appearances * 0.018 + (totals.goals + totals.assists + totals.cleanSheets * 1.4) * 0.025 + count('liga') * 1.3 + count('copa') * 0.7
    + count('continental') * 3 + count('libertadores') * 2.5 + count('europa-league') * 1.5 + count('conference') + count('mundial-clubes') * 3 + count('seleccion') * 4 + count('balon-de-oro') * 5 + p.internationalCaps * 0.1;
  // Cada mérito extra suma un poco menos: llegar a 100 es casi imposible.
  const legacyScore = Math.round(clamp(100 * (1 - Math.exp(-merit / 60)), 0, 100));
  const legacyTitle = legacyScore >= 85 ? 'Leyenda eterna' : legacyScore >= 68 ? 'Ídolo mundial' : legacyScore >= 50 ? 'Gran futbolista' : legacyScore >= 32 ? 'Profesional respetado' : 'Héroe del barrio';
  st.retirement = {
    retiredAt: st.date, age, reason, clubs, totals, internationalCaps: p.internationalCaps, honours: st.honours,
    injuries: { count: p.injuryHistory.length, matchdaysMissed: p.injuryHistory.reduce((n, i) => n + i.matchdaysMissed, 0), relapses: p.injuryHistory.filter((i) => i.relapse).length },
    peakOvr: p.peakOvr, highestClausePaid: st.highestClausePaid, careerEarnings: st.careerEarnings, legacyScore, legacyTitle,
  };
  st.offers = [];
  st.pendingDecision = null;
  st.phase = 'retirado';
  pushLog(st, `👋 Te retiras a los ${age} años. ${legacyTitle}.`);
  return true;
}
