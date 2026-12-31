import { ORIGINS, START } from '../../config/origins.ts';
import type { Catalog, CareerState, Club, SquadPlayer, StartPlan } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { streamRng, type Rng } from '../core/rng.ts';
import { journeyOf } from './aims.ts';
import { draftContract } from './contracts.ts';
import { company, embody } from './figure.ts';
import { advance, settleMatchday } from './matchday.ts';
import { ownerOf, spareNumber, welcomeNumber } from './number.ts';
import { attributesForOverall } from './rating.ts';
import { startSeason } from './season.ts';
import { addMoment, storyOf } from './story.ts';
import { computeStatus } from './squads.ts';
import { clubOf, createCareer, emptyStats, makeSquadPlayer, type CareerOptions } from './world.ts';

/** Una carrera lista para jugar, empiece como empiece. */
export function beginCareer(catalog: Catalog, options: CareerOptions): CareerState {
  const plan = options.start ?? { id: 'barrio', when: 'agosto' };
  const st = createCareer(catalog, options);
  st.origin = plan.id;
  if (clubOf(st, options.clubId).tier !== 5) turnPro(st, catalog, plan, options.clubId);
  if (plan.figure) embody(st, plan.figure, streamRng(st.seed, 'career', 4));
  if (plan.figure || plan.id === 'real') company(st, plan.rival ?? null);
  startSeason(st);
  if (plan.when !== 'agosto') skipTo(st, plan);
  if (st.player.birth.year <= st.date.year - START.known || plan.id === 'real') {
    storyOf(st).seen.push('debut', 'primer-gol');
    journeyOf(st).chapter = 3;
  }
  // Quien llega con partidos jugados también tiene su bienvenida.
  addMoment(st, { type: 'bienvenida', clubId: st.player.clubId, year: st.date.year });
  advance(st);
  return st;
}

function turnPro(st: CareerState, catalog: Catalog, plan: StartPlan, clubId: string): void {
  const p = st.player;
  const rng = streamRng(st.seed, 'career', 3);
  const club = clubOf(st, clubId);
  const rule = ORIGINS[plan.id];
  const twin = plan.real ? club.squad.find((q) => q.id === plan.real) : undefined;
  if (plan.real && !twin) throw new Error(`Futbolista desconocido: ${plan.real}`);
  const age = rule?.age ?? plan.age ?? 18;
  const ovr = twin?.ovr ?? rule?.ovr ?? plan.ovr ?? 65;
  const { growth, fame } = START;
  p.birth = twin ? { ...twin.birth } : { year: st.date.year - age, week: 30 };
  p.attributes = attributesForOverall(p.archetype, ovr);
  p.peakOvr = ovr;
  p.potential = Math.round(clamp(twin?.potential ?? plan.potential ?? (rule ? rule.potential[0] + rng() * (rule.potential[1] - rule.potential[0]) : ovr + Math.max(0, growth.until - age) * growth.per + rng() * growth.luck), ovr, 99));
  if (rule) {
    Object.assign(p, { reputation: rule.reputation, bank: rule.bank, morale: rule.morale, physicalCare: rule.care, charisma: rule.charisma ?? p.charisma });
    Object.assign(p.relationships, rule.relations);
    if (rule.scars) p.injuryHistory = START.scars.map((s) => ({ type: s.type, startedAt: { year: st.date.year - s.years, week: 40 }, matchdaysMissed: s.missed, relapse: false }));
  } else {
    p.reputation = Math.round(clamp((ovr - fame.from) * fame.per, 5, fame.max));
    p.relationships.fans = Math.round(clamp(40 + p.reputation / 4, 40, 64));
  }
  if (twin) {
    p.name = twin.name;
  }
  if (plan.id === 'leyenda') {
    // Dos con el mismo nombre no caben: el veterano de hoy deja su sitio.
    for (const c of st.clubs) c.squad = c.squad.map((q) => (q.name === p.name ? understudy(st, c, q, catalog, rng) : q));
  }
  if (twin) {
    for (const c of st.clubs) c.squad = c.squad.map((q) => (q.name === twin.name && q.birth.year === twin.birth.year && q.birth.week === twin.birth.week ? understudy(st, c, q, catalog, rng) : q));
  }
  st.contract = { ...draftContract(st, club, START.years), ...(rule?.bet ? { bet: true as const, promisedStatus: 'rotacion' as const } : {}) };
  if (!rule) p.bank = Math.max(200, Math.round(st.contract.weeklyWage * START.savings * Math.max(0, st.date.year - p.birth.year - 17)));
  p.squadStatus = computeStatus(st);
  if (!twin) p.jersey = welcomeNumber(st, club);
  // Con el dorsal que te toque no puede haber otro.
  const owner = ownerOf(club, p.jersey);
  if (owner) owner.jersey = spareNumber(club, p.jersey);
}

/** Quien ocupa el hueco del futbolista que ahora eres tú: un suplente de su puesto. */
function understudy(st: CareerState, club: Club, out: SquadPlayer, catalog: Catalog, rng: Rng): SquadPlayer {
  return makeSquadPlayer(`${out.id}-s`, out.position, Math.min(out.ovr - 4, club.ovr - 4), 20 + Math.floor(rng() * 6), st.date.year, spareNumber(club, out.jersey), catalog, rng);
}

/** Lo que solo es tuyo y no debe cambiar mientras corre el calendario. */
const OWN = ['life', 'social', 'skills', 'memory', 'legacy', 'protege', 'park', 'national'] as const;

/** Simula el curso hasta el momento elegido. Un futbolista real conserva sus números; quien se crea llega nuevo al club. */
function skipTo(st: CareerState, plan: StartPlan): void {
  const before = structuredClone(st);
  const winter = st.season.slots.findIndex((s) => s.kind === 'I') + 1;
  const gate = plan.when === 'enero' ? winter : Math.max(winter, Math.round(st.season.slots.length * START.late));
  for (let guard = 0; guard < 80; guard++) {
    advance(st);
    st.pendingDecision = null;
    if (st.phase === 'mercado') { st.offers = []; st.phase = 'semana'; }
    if (st.season.cursor >= gate || st.phase !== 'semana') break;
    settleMatchday(st, null);
  }
  const { season, career, form, internationalCaps } = st.player;
  const real = plan.id === 'real';
  st.player = { ...before.player, ...(real ? { season, career, form, internationalCaps } : { season: emptyStats(), career: emptyStats() }) };
  if (!real) st.season.teamMatches = 0;
  for (const key of OWN) {
    if (real && key === 'national') continue;
    if (before[key] === undefined) delete st[key]; else Object.assign(st, { [key]: before[key] });
  }
  delete st.plot;
  delete st.table;
  const story = storyOf(st);
  Object.assign(story, { goal: null, streak: 0, completed: 0, press: [], moments: [], seen: [] });
  st.journey = before.journey ?? {};
  // A mitad de curso no da tiempo a unas metas de curso entero.
  delete st.journey.aims;
  Object.assign(st, { phase: 'semana', offers: [], history: [], honours: [], log: [], lastReport: null, lastReview: null, pendingDecision: null, careerEarnings: 0, dramaCooldown: 2 });
  st.contract = { ...before.contract, start: st.date };
  st.player.squadStatus = computeStatus(st);
  addMoment(st, { type: 'bienvenida', clubId: st.player.clubId, year: st.date.year });
}
