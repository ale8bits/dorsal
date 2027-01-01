import { callProtege } from './protege.ts';
import { partnerFor, playTogether, togetherIn, type Together } from './partner.ts';
import { BALANCE_CONFIG } from '../../config/balance.ts';
import { JOURNEY } from '../../config/journey.ts';
import { defaultAims } from './aims.ts';
import { turnChapter } from './chapters.ts';
import { lean, livePersona } from './persona.ts';
import { crestOf } from '../../config/giants.ts';
import { COACHING as H } from '../../config/coaching.ts';
import type { CareerState, DareId, Deeds, DramaEffects, Fixture, HookReason, MatchReport, MatchState, SheetPlayer, StatLine, Honour, SheetEvent } from '../../types/index.ts';
import { addWeeks } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';
import type { Rng } from '../core/rng.ts';
import { createMatch } from '../match/setup.ts';
import { healOneMatchday, injure, rollInjury } from './health.ts';
import { liveWeek } from './life.ts';
import { equipped } from './skills.ts';
import { addDeeds, count, guards, roleOf, simulateDeeds } from './roles.ts';
import { closePlot, currentPlot, openPlot, prepEdge } from './plot.ts';
import { applyPlot } from '../match/plot.ts';
import { openMarket } from './contracts.ts';
import { advanceKnockout, currentSlot, fixturesOf, isKnockout, isNational, nextUserFixture, userTeamId, weeksOf } from './schedule.ts';
import { closePhase } from './continental.ts';
import { closeClubGroups, openClubWorld } from './clubworld.ts';
import { afterCap, closeGroups, nationalRole, openTournament, selection } from './national.ts';
import { finishSeason, startSeason } from './season.ts';
import { memoryOf, remember } from './memory.ts';
import { applyEffects, rollDrama } from './drama.ts';
import { reportWorld } from './worldnews.ts';
import { addMoment, followNemesis, isDerby, NEMESIS_ID, openWeek, tellMatch } from './story.ts';
import { reactToMatch } from './social.ts';
import { liveSheet, simulatedSheet } from './matchsheet.ts';
import { computeStatus, strength, teamSheet, type UserRole } from './squads.ts';
import { clubOf, draw, pushLog, userOvr } from './world.ts';

const B = BALANCE_CONFIG;

export interface Performance {
  score: [number, number];
  minutes: number; goals: number; assists: number; rating: number;
  /** Estuviste en una riña. */
  brawl?: true;
  yellow: boolean; red: boolean; injured: boolean;
  /** Por qué te cambió el DT, si lo hizo. */
  hook?: HookReason;
  /** Reto sorpresa cumplido o no. */
  dare?: { id: DareId; done: boolean };
  /** Energía con la que acaba. */
  energy: number;
  cleanSheet: boolean;
  /** Goles de tu rival de generación, si jugaba en vivo contra ti. */
  nemesisGoals?: number;
  /** Jugadas distintas de pasar y tirar. */
  plays?: number;
  /** Paradas, robos, pases que hacen daño y regates. */
  deeds?: Deeds;
  /** Ficha del partido, si se jugó en el campo. */
  sheet?: SheetEvent[];
  /** Lo que dejó el partido fuera del marcador. */
  extras?: { effects: DramaEffects; note: string }[];
  together?: Together;
  /** Quién ganó la tanda, si la jugaste. */
  shootout?: 'local' | 'visitante';
}

/** Barrio: a los 15 se juega 5 contra 5 en cancha con muros. */
export const isStreet = (st: CareerState): boolean => clubOf(st, st.player.clubId).tier === 5 && st.season.year - st.player.birth.year <= 15;

export function userRole(st: CareerState): UserRole {
  const p = st.player;
  if (p.discipline.suspended > 0) return 'fuera';
  if (p.injury && !p.injury.returnedEarly) return 'fuera';
  const slot = currentSlot(st);
  if (slot && isNational(slot)) return nationalRole(st);
  if (p.squadStatus === 'suplente') return 'banquillo';
  if (p.squadStatus === 'juvenil') return isStreet(st) ? 'titular' : (st.season.cursor % 3 === 0 ? 'banquillo' : 'fuera');
  if (p.squadStatus === 'rotacion' && !isStreet(st)) return st.season.cursor % 5 === 2 ? 'banquillo' : 'titular';
  return 'titular';
}

/** Prepara el partido en vivo de la próxima fecha. */
export function prepareMatch(st: CareerState, halfSeconds: number, offside = true): MatchState | null {
  const f = nextUserFixture(st);
  const slot = currentSlot(st);
  if (!f || !slot || userRole(st) === 'fuera') return null;
  const mine = userTeamId(st, slot);
  const street = !isNational(slot) && isStreet(st);
  const rng = draw(st, 'match');
  const role = userRole(st);
  const sheet = (id: string) => teamSheet(st, clubOf(st, id), id === mine ? role : null, street);
  const roll = rng();
  const rest = rng() < restChance(st) ? H.rest.from + Math.floor(rng() * (H.rest.to - H.rest.from)) : null;
  const m = createMatch({
    official: true,
    id: `${st.season.year}-${st.season.cursor}`, competitionId: f.competitionId, seed: Math.floor(rng() * 2 ** 31),
    home: sheet(f.home), away: sheet(f.away), street, halfSeconds: street ? halfSeconds * BALANCE_CONFIG.match.streetTimeFactor : halfSeconds, userId: st.player.id,
    userTrust: st.player.relationships.dressingRoom, perks: equipped(st), friendId: memoryOf(st).friend?.id ?? null, ...partnerFor(st), offside: offside && !street, spicy: isDerby(f.home, f.away) || [f.home, f.away].includes(st.story?.nemesis?.clubId ?? '-'),
    ...(street ? {} : { coach: { trust: st.player.relationships.coach, restAt: rest }, surface: roll < 0.72 ? 'cesped' as const : roll < 0.93 ? 'cesped-mojado' as const : 'barro' as const }),
  });
  const plot = currentPlot(st);
  if (plot) applyPlot(m, plot, st.player.morale, roleOf(st));
  return m;
}

export function performanceOf(m: MatchState, userId: string): Performance {
  const all = [...m.players, ...m.teams.local.replaced, ...m.teams.visitante.replaced];
  const p = all.find((x) => x.id === userId);
  const out = m.events.find((e) => e.type === 'roja' && e.playerId === userId);
  const off = m.events.find((e) => e.type === 'cambio' && e.outId === userId);
  const end = out?.minute ?? off?.minute ?? 90;
  const conceded = p ? m.teams[p.side === 'local' ? 'visitante' : 'local'].goals : 1;
  return {
    score: [m.teams.local.goals, m.teams.visitante.goals],
    minutes: p && p.enteredAt !== null ? Math.max(1, end - p.enteredAt) : 0,
    goals: p?.goals ?? 0, assists: p?.assists ?? 0, rating: clamp(p?.rating ?? 6, 3, 10),
    yellow: p?.yellow ?? false, red: p?.sentOff ?? false, energy: p?.energy ?? 60,
    injured: m.events.some((e) => e.type === 'lesion' && e.playerId === userId), cleanSheet: conceded === 0,
    ...(m.events.some((e) => e.type === 'rina' && (e.playerId === userId || e.against === userId || e.others?.includes(userId))) ? { brawl: true as const } : {}),
    ...(off?.why ? { hook: off.why } : {}),
    ...(m.flow ? { plays: m.flow.total, deeds: m.flow.deeds } : {}), sheet: liveSheet(m), together: togetherIn(m, userId),
    nemesisGoals: all.find((x) => x.id === NEMESIS_ID)?.goals ?? 0,
  };
}

/** Cuánto le apetece al DT guardarte: pesa el partido grande que viene y tu cansancio. */
export function restChance(st: CareerState): number {
  const R = H.rest;
  const p = st.player;
  if (p.position === 'POR') return 0;
  const next = st.season.slots[st.season.cursor + 1];
  const big = next !== undefined && (next.kind === 'E' || next.kind === 'C') && fixturesOf(st, next).some((f) => f.home === p.clubId || f.away === p.clubId);
  return (R.base + (big ? R.bigGame : 0) + (p.energy < R.tiredBelow ? R.tired : 0)) * (p.squadStatus === 'capitan' ? R.captain : 1);
}

/** El cambio en un partido simulado: mismo criterio que en el campo, sin avisos. */
function simulatedHook(st: CareerState, rng: Rng, day: number): { minutes: number; hook?: HookReason } {
  if (st.player.position === 'POR' || clubOf(st, st.player.clubId).tier === 5) return { minutes: 90 };
  const after = st.player.energy - B.energy.matchCost * (1.4 - st.player.attributes.stamina / 160);
  const hook: HookReason | null = rng() < restChance(st) ? 'rotacion' : day < H.sim.bad ? 'nota' : after < H.sim.energy ? 'cansancio' : null;
  return hook ? { minutes: H.rest.from + Math.floor(rng() * (H.rest.to - H.rest.from)), hook } : { minutes: 90 };
}

/** `open`: partido más abierto (más de 1) o más cerrado. */
export function simulateScore(rng: Rng, home: number, away: number, open = 1): [number, number] {
  const c = B.season.sim;
  const gap = (home - away) * c.perOvr;
  return [count(rng, c.homeGoals * open * Math.exp(gap), 9), count(rng, c.awayGoals * open * Math.exp(-gap), 9)];
}

/** Lo que harías tú en un partido simulado, según tu nivel frente al rival. */
export function simulatePerformance(st: CareerState, f: Fixture): Performance {
  const rng = draw(st, 'match');
  const role = userRole(st);
  const mineIsHome = f.home === userTeamId(st, currentSlot(st)!);
  const [h, a] = [clubOf(st, f.home), clubOf(st, f.away)];
  const score = simulateScore(rng, strength(st, h, mineIsHome ? role : null) + crestOf(h.id), strength(st, a, mineIsHome ? null : role) + crestOf(a.id));
  const [gf, ga] = mineIsHome ? score : [score[1], score[0]];
  const p = st.player;
  const day = (rng() + rng() - 1) * 0.9;
  const { minutes, hook } = role === 'titular' ? simulatedHook(st, rng, day) : { hook: undefined, minutes: role === 'banquillo' ? 12 + Math.floor(rng() * 22) : 0 };
  const edge = (userOvr(st) - (mineIsHome ? h : a).ovr) / 10 + p.form * 0.3 + equipped(st).length * B.skills.fx.sim + prepEdge(st);
  const share = (base: number) => clamp(base * (1 + edge * 0.6), 0, 0.75) * (minutes / 90);
  let goals = 0;
  let assists = 0;
  for (let i = 0; i < gf; i++) {
    const r = rng();
    if (r < share(B.season.goalShare[p.archetype]!)) goals++;
    else if (r > 1 - share(B.season.assistShare[p.archetype]!)) assists++;
  }
  const back = guards(roleOf(st));
  const own = simulateDeeds(rng, roleOf(st), edge, (mineIsHome ? a : h).ovr - (mineIsHome ? h : a).ovr, minutes);
  const rating = clamp(own.rating + 6.1 + goals + assists * 0.7 + edge * 0.45 + (gf - ga) * 0.18 + (back ? 0.3 + (ga === 0 ? 0.7 : 0) - ga * 0.12 : 0) + day, 3.5, 10);
  const red = minutes > 0 && rng() < 0.006;
  const sim: Performance = {
    score, minutes, goals, assists, rating, deeds: own.deeds, ...(hook ? { hook } : {}), yellow: minutes > 0 && rng() < (back ? 0.17 : 0.1), red, injured: false,
    energy: clamp(p.energy - B.energy.matchCost * minutes / 90 * (1.4 - p.attributes.stamina / 160), 5, 100), cleanSheet: ga === 0,
  };
  // También hay broncas en los partidos que no juegas tú.
  if (minutes > 0 && rng() < (isDerby(f.home, f.away) ? B.discipline.brawl.simDerby : B.discipline.brawl.sim)) { sim.brawl = true; if (rng() < B.discipline.brawl.red) sim.red = true; else sim.yellow = true; }
  return sim;
}

function addStats(line: StatLine, perf: Performance, keeperLike: boolean): void {
  if (perf.minutes <= 0) return;
  line.averageRating = ((line.averageRating ?? 0) * line.appearances + perf.rating) / (line.appearances + 1);
  line.appearances++;
  line.minutes += perf.minutes;
  line.goals += perf.goals;
  line.assists += perf.assists;
  if (perf.cleanSheet && perf.minutes >= 60 && keeperLike) line.cleanSheets++;
  if (perf.yellow) line.yellowCards++;
  if (perf.red) line.redCards++;
  addDeeds(line, perf.deeds);
}

const HOOK_NOTES: Record<HookReason, string> = {
  nota: '🔄 El DT te cambió en el {n}\': no era tu día.', cansancio: '🔄 El DT te cambió en el {n}\': ya no podías más.', rotacion: '🔄 El DT te cambió en el {n}\' para guardarte. Recuperas algo de energía.', despedida: '',
};
const TROPHIES: Record<string, { type: Honour['type']; fame: number; text: string }> = {
  copa: { type: 'copa', fame: 4, text: '¡Campeón de copa!' }, europa: { type: 'continental', fame: 10, text: '¡Campeón de Europa!' }, libertadores: { type: 'libertadores', fame: 8, text: '¡Campeón de América!' },
  uel: { type: 'europa-league', fame: 6, text: '¡Campeón de la Europa League!' },
  uecl: { type: 'conference', fame: 4, text: '¡Campeón de la Conference League!' }, clubes: { type: 'mundial-clubes', fame: 10, text: '¡Campeón del mundo de clubes!' },
};
function lift(st: CareerState, competitionId: string, national: boolean, team: string): void {
  const { type, fame, text } = TROPHIES[competitionId] ?? { type: 'seleccion', fame: 10, text: '¡Campeón con tu selección!' };
  const year = st.season.year + 1;
  st.honours.push({ type, competitionId, clubId: national ? null : team, year });
  st.player.reputation = clamp(st.player.reputation + fame, 0, 100);
  st.lastReport?.notes.push('🏆 ¡CAMPEONES!');
  addMoment(st, { type: 'campeon', clubId: team, competitionId, year });
  pushLog(st, `🏆 ${text}`);
}

/** Cierra la fecha: tu partido (en vivo o simulado), los demás, dinero, relaciones, salud y evento. */
export function settleMatchday(st: CareerState, live: Performance | null): void {
  const slot = currentSlot(st);
  if (!slot) return;
  const mine = nextUserFixture(st);
  const hurt = st.player.injury !== null;
  const perf = mine ? live ?? simulatePerformance(st, mine) : null;
  const rng = draw(st, 'match');
  for (const f of fixturesOf(st, slot)) {
    f.score = f === mine && perf ? perf.score : simulateScore(rng, clubOf(st, f.home).ovr + crestOf(f.home), clubOf(st, f.away).ovr + crestOf(f.away));
    if (isKnockout(slot, f) && f.score[0] === f.score[1]) f.penalties = f === mine && live?.shootout ? (live.shootout === 'local' ? f.home : f.away) : rng() < 0.5 + (clubOf(st, f.home).ovr - clubOf(st, f.away).ovr) * 0.01 ? f.home : f.away;
  }
  if (mine && perf) applyPerformance(st, mine, perf, isNational(slot));
  followNemesis(st, fixturesOf(st, slot), live && mine ? { fixture: mine, goals: live.nemesisGoals ?? 0 } : null);
  reportWorld(st, fixturesOf(st, slot), mine);
  closeGroups(st, slot);
  closeClubGroups(st, slot);
  if (closePhase(st, slot).includes(st.player.clubId)) st.lastReport?.notes.push('✅ Tu club pasa a las eliminatorias.');
  const champions = slot.kind === 'L' ? [] : advanceKnockout(st, slot);
  if (mine && champions.includes(userTeamId(st, slot))) lift(st, mine.competitionId, isNational(slot), userTeamId(st, slot));
  passWeek(st, weeksOf(st, slot));
  st.season.cursor++;
  if (mine) {
    st.phase = 'informe';
    rollDrama(st);
    remember(st, hurt);
    callProtege(st);
  }
}

function applyPerformance(st: CareerState, f: Fixture, perf: Performance, national: boolean): void {
  const p = st.player;
  const home = f.home === (national ? `nat-${p.nationality}` : p.clubId);
  const [gf, ga] = home ? perf.score : [perf.score[1], perf.score[0]];
  const diff = Math.sign(gf - ga);
  const before = userOvr(st);
  const sheet = perf.sheet ?? simulatedSheet(st, f, perf, national ? `nat-${p.nationality}` : p.clubId, userRole(st));
  const notes: string[] = [];
  const played = perf.minutes > 0;
  const missedByInjury = !played && p.injury !== null;
  const back = guards(roleOf(st));

  st.season.teamMatches++;
  if (p.discipline.suspended > 0) { p.discipline.suspended--; notes.push('Cumpliste sanción.'); }
  const r = p.relationships;
  if (played) {
    addStats(p.season, perf, back);
    addStats(p.career, perf, back);
    if (national) { p.internationalCaps++; afterCap(st, perf.rating, perf.goals); }
    const delta = perf.rating - 6.4;
    p.energy = perf.energy;
    p.form = clamp(p.form * 0.72 + delta * 0.16, -1, 1);
    r.coach = clamp(r.coach + clamp(delta * 2.4, -6, 6), 0, 100);
    r.fans = clamp(r.fans + delta * 1.4 + perf.goals * 1.5 + diff, 0, 100);
    r.dressingRoom = clamp(r.dressingRoom + perf.assists * 1.5 + diff * 0.8 + (perf.red ? -5 : 0), 0, 100);
    r.board = clamp(r.board + delta * 0.8, 0, 100);
    p.reputation = clamp(p.reputation + Math.max(-0.3, delta * 0.35) * (6 - clubOf(st, p.clubId).tier) / 4, 0, 100);
    if (perf.yellow && ++p.discipline.yellows % B.discipline.yellowsForSuspension === 0) {
      p.discipline.suspended++;
      notes.push('🟨 Quinta amarilla: un partido de sanción.');
    }
    if (perf.hook) {
      p.morale = clamp(p.morale + H.morale[perf.hook], 0, 100);
      if (perf.hook === 'rotacion') p.energy = clamp(p.energy + H.rest.energyBack, 0, 100);
      notes.push(HOOK_NOTES[perf.hook].replace('{n}', String(perf.minutes)));
    }
    if (perf.dare) {
      const k = JOURNEY.dare;
      const money = Math.round(st.contract.weeklyWage * k.wages);
      if (perf.dare.done) { p.bank += money; st.careerEarnings += money; r.fans = clamp(r.fans + k.fans, 0, 100); p.morale = clamp(p.morale + k.morale, 0, 100); }
      notes.push(perf.dare.done ? `⚡ Reto superado: +${money.toLocaleString('es')} € y la grada contigo.` : '⚡ El reto del partido se te escapó.');
    }
    for (const x of perf.extras ?? []) { applyEffects(st, x.effects); notes.push(x.note); }
    livePersona(st);
    if (!national) notes.push(...playTogether(st, perf.together, perf.minutes));
    if (perf.brawl) {
      lean(st, 'rebelde', 2);
      const k = B.discipline.brawl;
      r.coach = clamp(r.coach + k.coach, 0, 100);
      r.dressingRoom = clamp(r.dressingRoom + k.dressingRoom, 0, 100);
      r.fans = clamp(r.fans + (isDerby(f.home, f.away) ? k.fansDerby : k.fans), 0, 100);
      p.reputation = clamp(p.reputation + k.reputation, 0, 100);
      notes.push('🥊 Te metiste en la riña: el vestuario y la grada lo aplauden; al DT no le gustó nada.');
    }
    if (perf.red) {
      lean(st, 'rebelde');
      const ban = perf.brawl ? B.discipline.redSuspensionMatches.violent : B.discipline.redSuspensionMatches.straightRed;
      p.discipline.suspended += ban;
      notes.push(perf.brawl ? '🟥 Expulsado por la pelea: tres partidos de sanción.' : '🟥 Expulsado: dos partidos de sanción.');
    }
    const injury = perf.injured ? injure(st, 'entrada-rival') : rollInjury(st, 'partido');
    if (injury) notes.push(`🩹 ${injury.cause === 'recaida' ? 'Recaída' : 'Lesión'}: ${injury.matchdaysLeft} ${injury.matchdaysLeft === 1 ? 'fecha' : 'fechas'} de baja.`);
  } else r.coach = clamp(r.coach + B.weekly.coachIdle, 0, 100);
  if (missedByInjury || !played) healOneMatchday(st, missedByInjury);
  p.morale = clamp(p.morale + diff * 4 + (played ? (perf.rating - 6.4) * 2 : -1.5), 0, 100);

  // También en partidas ya empezadas: en el barrio no se cobra.
  if (clubOf(st, p.clubId).tier === 5) { st.contract.weeklyWage = B.career.youthWage; st.contract.bonuses = { goal: 0, cleanSheet: 0 }; }
  const bonus = played && !national ? perf.goals * st.contract.bonuses.goal + (perf.cleanSheet && back ? st.contract.bonuses.cleanSheet : 0) : 0;
  const income = Math.round(st.contract.weeklyWage + bonus + p.sponsors.reduce((sum, s) => sum + s.pay, 0));
  p.bank += income;
  st.careerEarnings += income;
  const statusBefore = p.squadStatus;
  p.squadStatus = computeStatus(st);
  if (statusBefore !== p.squadStatus) notes.push(`Tu papel en el equipo: ${p.squadStatus}.`);
  p.peakOvr = Math.max(p.peakOvr, userOvr(st));
  st.lastReport = {
    competitionId: f.competitionId, home: f.home, away: f.away, score: perf.score, penalties: f.penalties,
    minutes: perf.minutes, goals: perf.goals, assists: perf.assists, rating: played ? perf.rating : null, ...(played && perf.deeds ? { deeds: perf.deeds } : {}),
    yellow: perf.yellow, red: perf.red, ...(perf.brawl ? { brawl: true as const } : {}), ovrBefore: before, ovrAfter: userOvr(st), income, notes, sheet,
  };
  tellMatch(st, f, perf, national ? `nat-${p.nationality}` : p.clubId);
  const plot = played ? closePlot(st, { ...perf, gf, ga, sheet }) : null;
  if (plot) st.lastReport.plot = plot;
  reactToMatch(st, perf, diff);
  defaultAims(st);
  turnChapter(st);
}

function passWeek(st: CareerState, weeks: number): void {
  const p = st.player;
  const W = B.weekly;
  st.date = addWeeks(st.date, weeks);
  p.energy = clamp(p.energy + B.energy.weeklyRecovery, 0, 100);
  p.morale += (60 - p.morale) * W.moraleDrift;
  p.relationships.innerCircle = clamp(p.relationships.innerCircle - W.innerCircleDecay, 0, 100);
  liveWeek(st, 1);
  st.season.actionsLeft = B.energy.actionsPerWeek;
}

/** Avanza hasta la próxima cosa que te toca: partido, mercado o fin de temporada. */
export function advance(st: CareerState): void {
  for (let guard = 0; guard < 80; guard++) {
    const slot = currentSlot(st);
    if (!slot) {
      if (openTournament(st)) {
        const mine = `nat-${st.player.nationality}`;
        const cup = st.season.fixtures.at(-1)!.competitionId;
        if (selection(st) && st.season.fixtures.some((f) => f.competitionId === cup && (f.home === mine || f.away === mine))) {
          addMoment(st, { type: 'convocatoria', clubId: mine, competitionId: cup, year: st.season.year + 1 });
          pushLog(st, '🌍 ¡Convocado para el torneo de selecciones!');
        }
        continue;
      }
      if (openClubWorld(st)) {
        if (st.season.fixtures.some((f) => f.competitionId === 'clubes' && (f.home === st.player.clubId || f.away === st.player.clubId))) pushLog(st, '🌍 Tu club juega el Mundial de Clubes.');
        continue;
      }
      finishSeason(st);
      return;
    }
    if (slot.kind === 'I') {
      st.season.cursor++;
      openMarket(st, 'invierno');
      if (st.offers.length > 0) return;
      st.phase = 'semana';
      continue;
    }
    if (isNational(slot)) {
      const first = st.national === undefined || st.national.caps === 0;
      if (selection(st) && first && slot.kind === 'Q' && !st.log.some((l) => l.includes('primera lista'))) {
        addMoment(st, { type: 'convocatoria', clubId: `nat-${st.player.nationality}`, competitionId: 'clasificacion', year: st.season.year + 1 });
        pushLog(st, '🌍 Entras en tu primera lista con la selección.');
      }
    }
    const next = nextUserFixture(st);
    if (next) {
      st.phase = 'semana';
      openWeek(st, next, userRole(st), userTeamId(st, slot));
      openPlot(st, next, userRole(st), userTeamId(st, slot), !isNational(slot) && isStreet(st));
      turnChapter(st);
      return;
    }
    settleMatchday(st, null);
  }
}

/** Sale del mercado: en verano abre temporada; en invierno sigue con ella. */
export function leaveMarket(st: CareerState): boolean {
  if (st.phase !== 'mercado' || st.mustSign) return false;
  st.offers = [];
  delete st.table;
  if (currentSlot(st)) advance(st);
  else { startSeason(st); advance(st); }
  return true;
}
