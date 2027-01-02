import { PLOTS } from '../config/plots.ts';
import { currentPlot } from '../engine/career/plot.ts';
import { missing, parentOf } from '../engine/career/academy.ts';
import { YOUTH } from '../data/youth.ts';
import { SECOND_KITS } from '../data/kits.ts';
import { AWARDS } from '../data/gala.ts';
import { BALANCE_CONFIG as B } from '../config/balance.ts';
import { CATALOG } from '../data/catalog.ts';
import { DRAMA_EVENTS } from '../data/events.ts';
import { userValue } from '../engine/career/contracts.ts';
import { INJURY_NAMES, injuryChance, physioCost } from '../engine/career/health.ts';
import { clauseBounds, releaseClause } from '../engine/career/market.ts';
import { isStreet, userRole } from '../engine/career/matchday.ts';
import { PROTEGE_EVENTS } from '../data/protege.ts';
import { ECHO_EVENTS } from '../data/echoes.ts';
import { fillEvent } from '../engine/career/drama.ts';
import { STYLES } from '../data/styles.ts';
import { styleOf } from '../engine/career/squads.ts';
import { placesOf, southLeagues } from '../engine/career/libertadores.ts';
import { phaseCuts, phaseTable } from '../engine/career/continental.ts';
import { CONTINENTAL, currentSlot, nextUserFixture, standings, userTeamId } from '../engine/career/schedule.ts';
import { groupTable, nationalOf } from '../engine/career/national.ts';
import { clubOf, europeanSpots, nationClubId, userOvr, isNationId, ownNation } from '../engine/career/world.ts';
import { ageAt, canRetire, stageFor } from '../engine/core/calendar.ts';
import type { AttributeKey, CareerState, ClausePolicy, Club, KitColors, MatchState, MatchVisuals, Side } from '../types/index.ts';
import { supportOf } from './support.ts';
import { competitionName, euros, POSITION, roundName, STAGE, STATUS, reserveLeague } from './labels.ts';

export interface ClubView { id: string; name: string; short: string; ovr: number; primary: string; secondary: string; pattern: string; /** Partida con clubes ficticios: escudo genérico. */ alias?: true }
const ALIASES = new Set([...CATALOG.leagues.filter((l) => l.tier !== 5), CATALOG.world, ...Object.values(CATALOG.homes ?? {})].flatMap((l) => l.clubs).map((c) => c.alias.name));
export const clubView = (c: Club): ClubView => ({
  id: c.id, name: c.identity.name, short: c.identity.shortName, ovr: c.ovr,
  primary: c.identity.primaryColor, secondary: c.identity.secondaryColor, pattern: c.identity.pattern, ...(ALIASES.has(c.identity.name) ? { alias: true as const } : {}),
});

export const ATTRIBUTE_NAMES: Record<AttributeKey, string> = {
  pace: 'Ritmo', stamina: 'Resistencia', strength: 'Fuerza', finishing: 'Remate', dribbling: 'Regate', tackling: 'Entrada',
  goalkeeping: 'Portería', passing: 'Pase', vision: 'Visión', positioning: 'Colocación', setPieces: 'Balón parado',
};
const mood = (form: number): string => (form > 0.5 ? 'En racha' : form > 0.15 ? 'Buena' : form > -0.2 ? 'Normal' : form > -0.55 ? 'Floja' : 'Crisis');

export function playerView(st: CareerState) {
  const p = st.player;
  const age = ageAt(p.birth, st.date);
  const spread = Math.max(2, 9 - Math.floor((age - 15) * 0.8));
  return {
    name: p.name, age, jersey: p.jersey, position: POSITION[p.position], positionShort: p.position, look: p.appearance,
    stage: STAGE[stageFor(age, st.phase === 'retirado')], ovr: userOvr(st), peak: p.peakOvr,
    potential: age >= 29 ? null : `${Math.max(p.peakOvr, p.potential - spread)}–${Math.min(99, p.potential + Math.floor(spread / 3))}`,
    energy: Math.round(p.energy), morale: Math.round(p.morale), care: Math.round(p.physicalCare), form: mood(p.form), charisma: Math.round(p.charisma), reputation: Math.round(p.reputation),
    status: STATUS[p.squadStatus], bank: euros(p.bank), value: euros(userValue(st)), nation: CATALOG.nations.find((n) => n.id === p.nationality)?.name ?? '',
    club: clubView(clubOf(st, p.clubId)), loan: st.contract.kind === 'cesion', academy: academyText(st),
    attributes: (Object.keys(ATTRIBUTE_NAMES) as AttributeKey[]).filter((k) => (p.archetype === 'POR' ? !['finishing', 'dribbling', 'tackling', 'setPieces'].includes(k) : k !== 'goalkeeping')).map((k) => ({ name: ATTRIBUTE_NAMES[k], value: Math.round(p.attributes[k]) })),
    relations: [['DT', 'coach'], ['Vestuario', 'dressingRoom'], ['Afición', 'fans'], ['Prensa', 'press'], ['Directiva', 'board'], ['Los tuyos', 'innerCircle']]
      // En el barrio no hay ni prensa ni directiva que contentar.
      .filter(([, key]) => !isYouth(st) || (key !== 'press' && key !== 'board'))
      .map(([name, key]) => ({ name: name!, value: Math.round(p.relationships[key as keyof typeof p.relationships]) })),
    injury: p.injury ? {
      name: INJURY_NAMES[p.injury.type], left: p.injury.matchdaysLeft, playing: p.injury.returnedEarly, treated: p.injury.privatePhysio,
      canReturn: !p.injury.returnedEarly && p.injury.matchdaysLeft <= 2, physio: euros(physioCost(st)),
      canPay: !p.injury.privatePhysio && p.injury.matchdaysLeft > B.injuries.physio.minMatchdaysLeft && p.bank >= physioCost(st),
    } : null,
    risk: Math.round(injuryChance(st, 'partido') * 100), suspended: p.discipline.suspended,
  };
}

/** Tu camiseta, para dibujarte en los menús. */
export const kitOf = (c: { primary: string; secondary: string; pattern: string }): KitColors => ({ primary: c.primary, secondary: c.secondary, pattern: c.pattern as KitColors['pattern'], text: textOn(c.primary) });

export function nextMatchView(st: CareerState) {
  const f = nextUserFixture(st);
  if (!f) return null;
  const role = userRole(st);
  const p = st.player;
  const away = f.home === userTeamId(st, currentSlot(st)!);
  // Si hoy el rival cambia de plan, se cuenta el de hoy.
  const plot = currentPlot(st);
  const style = STYLES[(plot && PLOTS[plot.id].mods.style) ?? styleOf(clubOf(st, away ? f.away : f.home))];
  return {
    style, competition: competitionName(st, f.competitionId), round: roundName(st, f.competitionId, f.round),
    home: clubView(clubOf(st, f.home)), away: clubView(clubOf(st, f.away)), street: isStreet(st), canPlay: role !== 'fuera',
    role: role === 'titular' ? 'Titular' : role === 'banquillo' ? `Banquillo: entras hacia el ${B.match.benchEntryMinute}'`
      : p.discipline.suspended ? `Sancionado (${p.discipline.suspended})` : p.injury ? 'Baja por lesión' : 'No convocado',
    actionsLeft: st.season.actionsLeft, canTrain: !p.injury && p.energy >= B.energy.minToTrain,
    progress: `${st.season.cursor + 1}/${st.season.slots.length}`,
  };
}

export function tableView(st: CareerState) {
  const league = clubOf(st, st.player.clubId).competitionId;
  const south = southLeagues(st.clubs).includes(league);
  const spots = europeanSpots((id) => st.clubs.filter((c) => c.competitionId === id).map((c) => c.id)).places;
  const [ucl, uel, uecl] = south ? [placesOf(league), 0, 0] : [spots.ucl[league] ?? 0, spots.uel[league] ?? 0, spots.uecl[league] ?? 0];
  return {
    name: competitionName(st, league), up: league in B.season.promotions ? B.season.promoted : 0, down: st.clubs.some((c) => B.season.promotions[c.competitionId] === league) ? B.season.promoted : 0, europe: ucl > 0, south,
    rows: standings(st, league).map((r, i) => ({ ...r, club: clubView(clubOf(st, r.clubId)), mine: r.clubId === st.player.clubId, position: i + 1, zone: i < ucl ? 'euro' : i < ucl + uel ? 'uel' : i < ucl + uel + uecl ? 'uecl' : '' })),
  };
}

/** Grupo de tu selección y tu sitio en ella; null hasta que haya algo que contar. */
export function nationalView(st: CareerState) {
  const id = nationClubId(ownNation(st));
  const last = st.season.fixtures.findLast((f) => f.group && (f.home === id || f.away === id));
  if (!last && !st.national?.caps) return null;
  const n = nationalOf(st);
  const groups = new Set(st.season.fixtures.filter((f) => f.group && f.competitionId === last?.competitionId).map((f) => f.group)).size;
  const places = last?.competitionId === 'clasificacion' ? (groups === 8 ? 2 : Math.floor(8 / groups)) : 2;
  return {
    name: clubOf(st, id).identity.name, caps: `${n.caps} ${n.caps === 1 ? 'partido' : 'partidos'}`, goals: `${n.goals} ${n.goals === 1 ? 'gol' : 'goles'}`, standing: Math.round(n.standing), competition: last ? `${competitionName(st, last.competitionId)} · Grupo ${last.group}` : '',
    rows: last ? groupTable(st, last.competitionId, last.group!).map((r, i) => ({ ...r, club: clubView(clubOf(st, r.clubId)), mine: r.clubId === id, position: i + 1, through: i < places })) : [],
  };
}

/** Tu grupo en el Mundial de Clubes, mientras dura. */
export function clubWorldView(st: CareerState) {
  const id = st.player.clubId;
  const f = st.season.fixtures.find((x) => x.competitionId === 'clubes' && x.group && (x.home === id || x.away === id));
  return f ? { name: `Mundial de Clubes · Grupo ${f.group}`, rows: groupTable(st, 'clubes', f.group!).map((r, i) => ({ ...r, club: clubView(clubOf(st, r.clubId)), mine: r.clubId === id, position: i + 1, through: i < 2 })) } : null;
}

/** La fase de liga (o tu grupo) del torneo continental de tu club; si no juegas ninguno, la Champions o la Libertadores. */
export function phaseView(st: CareerState) {
  const id = st.player.clubId;
  const own = CONTINENTAL.find((x) => phaseTable(st, x, id).length > 0);
  const league = own ?? (southLeagues(st.clubs).includes(clubOf(st, id).competitionId) ? null : 'europa');
  const rows = league ? phaseTable(st, league, own ? id : null) : [];
  if (!league || !rows.length) return null;
  const cut = phaseCuts(league, rows.length);
  const group = own === 'libertadores' ? st.season.fixtures.find((f) => f.competitionId === league && f.group && (f.home === id || f.away === id))!.group : null;
  return { name: `${competitionName(st, league)} · ${group ? `Grupo ${group}` : 'Fase de liga'}`, cut, rows: rows.map((r, i) => ({ ...r, club: clubView(clubOf(st, r.clubId)), mine: r.clubId === id, position: i + 1, through: i < cut.through, playoff: i >= cut.through && i < cut.playoff })) };
}

export function cupsView(st: CareerState) {
  return (isNationId(st.manager?.clubId) ? ['mundial', 'continental'] : ['copa', ...CONTINENTAL, 'clubes', 'mundial', 'continental']).map((id) => ({
    name: competitionName(st, id),
    ties: st.season.fixtures.filter((f) => f.competitionId === id && !f.group).map((f) => ({
      round: roundName(st, id, f.round), home: clubView(clubOf(st, f.home)), away: clubView(clubOf(st, f.away)),
      score: f.score ? `${f.score[0]}-${f.score[1]}${f.penalties ? ' (p)' : ''}` : '–',
      mine: [f.home, f.away].some((x) => x === st.player.clubId || x === nationClubId(ownNation(st))),
    })),
  })).filter((c) => c.ties.length > 0);
}

export function squadView(st: CareerState) {
  const club = clubOf(st, st.player.clubId);
  const order = ['POR', 'LI', 'DFC', 'LD', 'MCD', 'MC', 'MCO', 'EI', 'ED', 'DC'];
  const rows = [
    ...club.squad.map((q) => ({ id: q.id, name: q.name, jersey: q.jersey, position: q.position, age: ageAt(q.birth, st.date), ovr: q.ovr, mine: false })),
    { id: '', name: st.player.name, jersey: st.player.jersey, position: st.player.position, age: ageAt(st.player.birth, st.date), ovr: userOvr(st), mine: true },
  ].sort((a, b) => order.indexOf(a.position) - order.indexOf(b.position) || b.ovr - a.ovr);
  return { club: clubView(club), coach: club.coachName, formation: club.formation, rows };
}

export function contractView(st: CareerState) {
  const c = st.contract;
  const value = userValue(st);
  const policies: ClausePolicy[] = ['rebajada', 'estandar', 'blindada'];
  return {
    kind: { formativo: 'Formativo', profesional: 'Profesional', cesion: 'Cesión' }[c.kind], owner: clubOf(st, c.ownerClubId).identity.name,
    wage: euros(c.weeklyWage), until: c.end.year, goal: euros(c.bonuses.goal), cleanSheet: euros(c.bonuses.cleanSheet),
    titleBonus: c.titleBonus ? euros(c.titleBonus) : null, buyOption: c.buyOption ? euros(c.buyOption) : null, promise: c.promise ? STATUS[c.promisedStatus] : null,
    clause: c.releaseClause === null ? null : euros(c.releaseClause), policy: c.clausePolicy, value: euros(value),
    range: `${euros(clauseBounds(value).min)} – ${euros(clauseBounds(value).max)}`,
    options: policies.map((p) => ({ policy: p, clause: euros(releaseClause(value, p)), pay: Math.round((B.market.clause.wageFactor[p] / B.market.clause.wageFactor[c.clausePolicy] - 1) * 100), current: p === c.clausePolicy })),
    canNegotiate: c.kind === 'profesional' && !st.season.renegotiated, sponsors: st.player.sponsors.map((s) => ({ brand: s.brand, pay: euros(s.pay) })),
    earnings: euros(st.careerEarnings),
  };
}

export function marketView(st: CareerState) {
  return {
    mustSign: st.mustSign, canRetire: canRetire(ageAt(st.player.birth, st.date)), clause: st.contract.releaseClause === null ? null : euros(st.contract.releaseClause),
    offers: st.offers.map((o) => {
      const club = clubOf(st, o.fromClubId);
      const gap = o.vetoed && st.contract.releaseClause !== null ? Math.max(0, st.contract.releaseClause - o.fee) : 0;
      return {
        id: o.id, club: clubView(club), league: competitionName(st, club.competitionId), europe: st.european.includes(club.id) ? 'la Champions League' : st.libertadores?.includes(club.id) ? 'la Libertadores' : st.europeMinor?.uel.includes(club.id) ? 'la Europa League' : st.europeMinor?.uecl.includes(club.id) ? 'la Conference League' : '', type: o.type, late: o.deadlineDay, mentor: o.mentor ? club.coachName : null,
        fee: o.fee ? euros(o.fee) : null, wage: euros(o.proposed.weeklyWage), wageRatio: o.proposed.weeklyWage / Math.max(1, st.contract.weeklyWage), until: o.proposed.end.year,
        status: STATUS[o.proposed.promisedStatus], clause: o.proposed.releaseClause === null ? null : euros(o.proposed.releaseClause),
        academy: o.type === 'cantera' ? `Juegas en su filial, en ${reserveLeague(club.identity.country)}: dos temporadas como mucho. Si rindes, subes antes, incluso en invierno.` : o.type === 'ascenso' ? 'El DT cuenta contigo: tienes sitio en la rotación hasta los 19.' : o.proposed.bet ? 'Aquí debutas ya con los mayores: te guardan un sitio en la rotación hasta los 19.' : null,
        offer: o, option: euros(o.proposed.buyOption ?? 0), dream: o.dream === true, vetoed: o.vetoed, gap: euros(gap), affordable: st.player.bank >= gap,
      };
    }),
  };
}

export const EVENTS = [...DRAMA_EVENTS, ...ECHO_EVENTS, ...PROTEGE_EVENTS];
export function decisionView(st: CareerState) {
  const e = EVENTS.find((x) => x.id === st.pendingDecision?.eventId);
  if (!e) return null;
  const names: Record<string, string> = {
    coach: 'DT', dressingRoom: 'Vestuario', fans: 'Afición', press: 'Prensa', board: 'Directiva', innerCircle: 'Los tuyos', morale: 'Moral',
    energy: 'Energía', charisma: 'Carisma', reputation: 'Fama', form: 'Forma', money: 'Dinero', sponsor: 'Patrocinador', training: 'Aprendizaje', recruit: 'Ficha tu amigo', aprende: 'Aprende', confia: 'Confía en ti',
  };
  const fill = (t: string) => fillEvent(st, t);
  return { past: ECHO_EVENTS.includes(e), title: fill(e.title), text: fill(e.text), options: e.options.map(({ label, effects: { mentor, ...rest } }) => ({ label: fill(label), effects: [...(mentor ? [['aprende', mentor.grow], ['confia', mentor.bond]] : []), ...Object.entries(rest)].filter(([, v]) => v !== 0).map(([k, v]) => ({ name: names[k!]!, up: (v as number) > 0 })) })) };
}

const HONOUR = { liga: 'Liga', copa: 'Copa', continental: 'UEFA Champions League', libertadores: 'CONMEBOL Libertadores', 'europa-league': 'UEFA Europa League', conference: 'UEFA Conference League', 'mundial-clubes': 'Mundial de Clubes', seleccion: 'Título con la selección', 'balon-de-oro': 'Balón de Oro', 'bota-de-oro': 'Bota de Oro', 'premio-individual': 'Premio' } as const;
export const honoursView = (st: CareerState, only?: number) => st.honours.filter((h) => only === undefined || h.year === only)
  .map((h) => ({ year: h.year, name: h.award ? AWARDS[h.award].name : h.competitionId && h.type !== 'bota-de-oro' ? competitionName(st, h.competitionId, h.clubId) : HONOUR[h.type], club: h.clubId ? clubOf(st, h.clubId).identity.name : '', individual: h.type.startsWith('b') || h.award !== undefined }));

export function reviewView(st: CareerState) {
  const r = st.lastReview;
  return r && { ...r, club: clubView(clubOf(st, r.clubId)), competition: competitionName(st, r.competitionId), honoursText: honoursView(st, r.year + 1).map((h) => h.name) };
}
export const historyView = (st: CareerState) => st.history.map((h) => ({ season: `${h.year}/${String((h.year + 1) % 100).padStart(2, '0')}`, club: clubView(clubOf(st, h.clubId)), loan: h.loan, ovr: h.ovrAtEnd, ...h.stats })).reverse();
export function retirementView(st: CareerState) {
  const r = st.retirement;
  return r && { ...r, last: st.journey?.farewell?.score ? `Despedida: ${st.journey.farewell.score.join('–')}${st.journey.farewell.goals ? `, con ${st.journey.farewell.goals === 1 ? 'un gol tuyo' : `${st.journey.farewell.goals} goles tuyos`}` : ''}` : '', clubs: r.clubs.map((c) => ({ club: clubView(clubOf(st, c.clubId)), from: c.from.year, to: c.to.year, loan: c.loan, ...c.stats })), clause: r.highestClausePaid ? euros(r.highestClausePaid) : 'Ninguna', earnings: euros(r.careerEarnings), honours: honoursView(st) };
}

const luma = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
};
const distance = (a: string, b: string): number => {
  const [x, y] = [parseInt(a.slice(1), 16), parseInt(b.slice(1), 16)];
  return Math.abs((x >> 16) - (y >> 16)) + Math.abs(((x >> 8) & 255) - ((y >> 8) & 255)) + Math.abs((x & 255) - (y & 255));
};
const textOn = (hex: string): string => (luma(hex) > 140 ? '#15181c' : '#ffffff');

/** Campos pequeños de los juveniles; cada club de barrio tiene el suyo. */
export const GROUNDS = ['parque', 'solar', 'poli', 'colegio'] as const;
const STREETS = ['calle', 'colegio', 'parque', 'solar'] as const;
const groundsOf = (c: Club) => YOUTH[c.identity.country.toLowerCase()]?.grounds ?? GROUNDS;
/** En un filial: qué te falta para subir. */
function academyText(st: CareerState): string | null {
  const parent = parentOf(st);
  if (!parent) return null;
  const need = missing(st);
  return need ? `Para subir al ${parent.identity.name} ${need === 1 ? 'te falta 1 punto' : `te faltan ${need} puntos`} de nivel; la confianza del DT y la forma ayudan.` : `Ya tienes nivel para el ${parent.identity.name}: te subirán en el próximo mercado.`;
}
export const isYouth = (st: CareerState): boolean => clubOf(st, st.player.clubId).tier === 5;

/** Equipaciones que se distinguen: si chocan, el visitante cambia de camiseta. */
export function matchVisuals(st: CareerState, m: MatchState): MatchVisuals {
  const [h, a] = (['local', 'visitante'] as Side[]).map((s) => clubOf(st, m.teams[s].clubId));
  const kit = (c: Club, swap = false): KitColors => {
    const primary = swap ? c.identity.secondaryColor : c.identity.primaryColor;
    return { primary, secondary: swap ? c.identity.primaryColor : c.identity.secondaryColor, pattern: swap ? 'liso' : c.identity.pattern, text: textOn(primary) };
  };
  const home = kit(h!);
  // Se comparan todos los colores que se ven: el del local y, si lleva dibujo, también el segundo.
  const colors = (k: KitColors) => k.pattern === 'liso' ? [k.primary] : [k.primary, k.secondary];
  const gap = (k: KitColors) => Math.min(...colors(home).flatMap((x) => colors(k).map((y) => distance(x, y))));
  const spare = (primary: string): KitColors => ({ primary, secondary: luma(primary) > 140 ? '#15181c' : '#f4f4ee', pattern: 'liso', text: textOn(primary) });
  const second = SECOND_KITS[a!.id];
  const turned: KitColors = { ...kit(a!, true), pattern: a!.identity.pattern === 'liso' ? 'franja' : a!.identity.pattern };
  const options = [kit(a!), second ? { primary: second[0], secondary: second[1], pattern: second[2], text: textOn(second[0]) } : turned, kit(a!, true), ...['#f4f4ee', '#1c2030', '#ffd23f', '#38b6e8'].map(spare)];
  const away = options.find((k) => gap(k) > 210) ?? options.reduce((x, y) => (gap(y) > gap(x) ? y : x));
  // Hora y clima fijos para cada partido: salen de su semilla, no del azar del navegador.
  const roll = (m.seed >>> 3) % 100;
  const home5 = [...h!.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 4;
  const cold = (st.date.week >= 48 || st.date.week <= 8) && ['DE', 'NL', 'EN', 'IT', 'BE', 'CH', 'DK', 'HR'].includes(h!.identity.country);
  const cup = CONTINENTAL.includes(m.competitionId) || m.competitionId === 'clubes' || m.competitionId === 'copa';
  const keeper = (primary: string): KitColors => ({ primary, secondary: '#15181c', pattern: 'liso', text: '#15181c' });
  return {
    kits: { local: home, visitante: away }, ...(away === options[0] ? {} : { change: true as const }), keepers: { local: keeper('#b7f03c'), visitante: keeper('#ff9d3c') },
    stadium: m.pitch.boundary === 'muros' ? 'barrio' : h!.tier >= 4 ? 'modesto' : 'grande',
    ...(h!.tier === 5 ? { ground: m.pitch.boundary === 'muros' ? STREETS[home5]! : groundsOf(h!)[home5]! } : {}),
    light: cup || roll < 34 ? 'noche' : roll < 62 ? 'tarde' : 'dia',
    weather: m.pitch.surface === 'cesped-mojado' ? 'lluvia' : cold && roll % 4 === 0 ? 'nieve' : 'seco',
    support: supportOf(st, m),
    boards: [h!.identity.name.toUpperCase(), 'VOLTA SPORT', 'DORSAL', 'CAFÉ ANDÉN'],
  };
}
export { VERSION } from '../config/version.ts';
