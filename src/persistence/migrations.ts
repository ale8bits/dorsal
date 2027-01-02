import { BALANCE_CONFIG } from '../config/balance.ts';
import { addWeeks, ageAt } from '../engine/core/calendar.ts';
import { clamp } from '../engine/core/math.ts';
import { attributesForOverall } from '../engine/career/rating.ts';
import { isNationId } from '../engine/career/world.ts';
import { clauseBounds, marketValue, releaseClause, weeklyWage } from '../engine/career/market.ts';
import type {
  Archetype, CareerState, Club, Injury, InjuryType, LoadResult, Mentality, StatLine,
} from '../types/index.ts';

type Json = Record<string, unknown>;
type MigrationStep = (raw: Json, warnings: string[]) => Json;

const CURRENT = BALANCE_CONFIG.save.version;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, fallback: number, min: number, max: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fallback;
const int = (v: unknown, fallback: number, min: number, max: number): number =>
  Math.round(num(v, fallback, min, max));
const str = (v: unknown, fallback: string): string => (typeof v === 'string' && v !== '' ? v : fallback);

/** Cada paso sube UNA versión. Añadir la 7 = escribir `6: v6ToV7` sin tocar los anteriores. */
const STEPS: Record<number, MigrationStep> = { 5: v5ToV6 };

/**
 * Lee un save de cualquier versión. No lanza, no muta y no inventa una partida nueva
 * si algo falla (v5 lo hacía, y el siguiente guardado borraba el original).
 */
export function loadCareer(text: string): LoadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    return { ok: false, reason: 'json-invalido', detail: String(error) };
  }
  if (!isObject(raw)) return { ok: false, reason: 'formato-desconocido', detail: 'La raíz no es un objeto' };

  const from = detectVersion(raw);
  if (from === null) return { ok: false, reason: 'formato-desconocido', detail: 'No parece una partida de Dorsal' };
  if (from > CURRENT) {
    return { ok: false, reason: 'version-futura', detail: `Save v${from}; este juego lee hasta v${CURRENT}` };
  }

  const warnings: string[] = [];
  let data = raw;
  for (let version = from; version < CURRENT; version++) {
    const step = STEPS[version];
    if (!step) return { ok: false, reason: 'formato-desconocido', detail: `No hay migración desde v${version}` };
    data = step(data, warnings);
  }
  const problem = findCorruption(data);
  if (problem) return { ok: false, reason: 'datos-corruptos', detail: problem };
  return { ok: true, state: data as unknown as CareerState, migratedFrom: from === CURRENT ? null : from, warnings };
}

export const serializeCareer = (state: CareerState): string => JSON.stringify(state);

/** v5 no llevaba `schemaVersion`: se reconoce por su forma. */
function detectVersion(raw: Json): number | null {
  if ('schemaVersion' in raw) return Number.isInteger(raw.schemaVersion) ? (raw.schemaVersion as number) : null;
  const looksLikeV5 = isObject(raw.player) && Array.isArray(raw.clubs) && 'round' in raw && 'rngStep' in raw;
  return looksLikeV5 ? 5 : null;
}

/** Comprobación mínima de lo que rompería el juego. La validación completa llega en el Hito 4. */
function findCorruption(data: Json): string | null {
  const { player, contract, clubs, date, rngSteps } = data;
  if (!isObject(player) || !isObject(player.attributes) || !isObject(player.birth)) return 'player incompleto';
  if (!Object.values(player.attributes).every((v) => Number.isFinite(v))) return 'player.attributes no numérico';
  if (!isObject(contract)) return 'falta contract';
  if (!isObject(date) || !Number.isInteger(date.year) || !Number.isInteger(date.week)) return 'date inválida';
  if (!isObject(rngSteps) || !Number.isInteger(data.seed)) return 'seed o rngSteps inválidos';
  if (!Array.isArray(clubs) || !clubs.every((c) => isObject(c) && typeof c.id === 'string')) return 'clubs inválidos';
  if (!clubs.some((c) => c.id === player.clubId)) return 'el club del jugador no existe';
  const m = data.manager;
  if (m !== undefined) {
    if (!isObject(m) || !isObject(m.money) || !isObject(m.deals)) return 'manager incompleto';
    if (!['coaches', 'openings', 'offers', 'applied', 'goals', 'notes', 'stints', 'picks', 'form'].every((k) => Array.isArray(m[k]))) return 'manager incompleto';
    if (['plan', 'shape', 'trade', 'academy', 'press'].some((k) => m[k] !== undefined && !isObject(m[k]))) return 'manager incompleto';
    if (![m.board, m.fans, m.fame, m.money.balance, m.money.transfers, m.money.room].every((v) => Number.isFinite(v))) return 'manager no numérico';
    // Una selección no es el club de nadie: `player.clubId` sigue siendo uno cualquiera.
    const nation = typeof m.clubId === 'string' && isNationId(m.clubId) && clubs.some((c) => c.id === m.clubId);
    if (m.clubId !== null && m.clubId !== player.clubId && !nation) return 'el club del mánager no existe';
  }
  return null;
}

/* ---------- v5 → v6 ---------- */

const V5_ROUNDS_PER_SEASON = 38; // v5 no tenía fin de temporada.
const V5_START_YEAR = 2026;
const V5_START_AGE = 18; // v5 arrancaba ya en el PEC Zwolle: equivale a "Escaparate".
const V5_MAX_AGE = 33; // Nadie entra a v6 obligado a retirarse.
const V5_MONEY = 1_000; // v5 guardaba miles.

const V5_MENTALITY: Record<string, Mentality> = {
  Ofensiva: 'ofensiva', Equilibrada: 'equilibrada', Defensiva: 'defensiva',
};
const V5_INJURIES: Record<string, InjuryType> = {
  Contractura: 'contractura', Sobrecarga: 'sobrecarga',
  'Esguince de tobillo': 'esguince', 'Rotura fibrilar': 'rotura-fibrilar',
};

function v5ToV6(raw: Json, warnings: string[]): Json {
  const p = raw.player as Json;
  const { career } = BALANCE_CONFIG;
  const round = int(raw.round, 1, 1, 10_000);
  const seasons = Math.floor((round - 1) / V5_ROUNDS_PER_SEASON);
  const matchday = ((round - 1) % V5_ROUNDS_PER_SEASON) + 1;
  const date = addWeeks({ year: V5_START_YEAR + seasons, week: career.seasonStartWeek }, matchday - 1);
  const age = Math.min(V5_START_AGE + seasons, V5_MAX_AGE);
  const birth = { year: V5_START_YEAR + seasons - age, week: career.seasonStartWeek };

  const archetype: Archetype = p.archetype === 'MCD' || p.archetype === 'DC' ? p.archetype : 'DFC';
  const ovr = int(p.ovr, 68, BALANCE_CONFIG.rating.ovrMin, BALANCE_CONFIG.rating.ovrMax);
  const potential = Math.max(ovr, 88);

  const clubs = (raw.clubs as unknown[]).filter(isObject)
    .map((c) => migrateClub(c)).filter((c, i, all) => all.findIndex((o) => o.id === c.id) === i);
  let clubId = str(p.clubId, '');
  if (!clubs.some((c) => c.id === clubId)) {
    const fallback = clubs[0];
    if (!fallback) return { ...raw, schemaVersion: CURRENT }; // lo rechaza findCorruption
    warnings.push(`El club "${clubId}" no existía; se usa ${fallback.identity.name}.`);
    clubId = fallback.id;
  }
  const own = clubs.find((c) => c.id === clubId)!;
  own.mentality = V5_MENTALITY[str(p.tactic, '')] ?? 'equilibrada';

  const contractYears = 3;
  const value = marketValue({ ovr, potential, age: ageAt(birth, date), contractYearsLeft: contractYears, form: 0 });
  const bounds = clauseBounds(value);
  const oldClause = int(p.releaseClause, 0, 0, 1_000_000) * V5_MONEY;
  const clause = oldClause === 0 ? releaseClause(value, 'estandar') : clamp(oldClause, bounds.min, bounds.max);
  if (clause !== oldClause) {
    warnings.push(`Cláusula ajustada de ${oldClause} € a ${clause} €: la economía v6 usa el valor de mercado.`);
  }

  // En v5 cada jornada avanzada era un partido jugado; no guardaba minutos, tarjetas ni porterías a cero.
  const appearances = round - 1;
  const careerStats: StatLine = {
    appearances, minutes: appearances * 90,
    goals: int(p.goals, 0, 0, 100_000), assists: int(p.assists, 0, 0, 100_000),
    cleanSheets: 0, yellowCards: 0, redCards: 0,
    averageRating: appearances > 0 ? num(p.ratingAvg, 6.5, 0, 10) : null,
  };
  if (appearances > 0) warnings.push('v5 no separaba temporadas ni guardaba el resto de la liga: tus estadísticas pasan al historial y empiezas temporada nueva.');
  if (raw.pendingChoice) warnings.push('La decisión de prensa pendiente se descarta.');
  if (Array.isArray(raw.offers) && raw.offers.length > 0) warnings.push('Las ofertas abiertas se descartan.');

  const status = p.starter === false ? 'suplente' : 'titular';
  const state: CareerState = {
    schemaVersion: 6,
    seed: int(raw.seed, 2026, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER),
    rngSteps: { career: int(raw.rngStep, 0, 0, Number.MAX_SAFE_INTEGER), match: 0, market: 0, medical: 0, drama: 0 },
    date,
    phase: 'semana',
    player: {
      id: 'user', name: 'Tú', nationality: '', birth, archetype, position: archetype,
      jersey: int(p.jersey, 4, 1, 99),
      attributes: attributesForOverall(archetype, ovr), potential, peakOvr: ovr,
      physicalCare: 50,
      energy: num(p.stamina, 100, 0, 100), morale: num(p.morale, 75, 0, 100), form: 0,
      charisma: 50, reputation: clamp((ovr - 50) * 2, 0, 100),
      clubId, squadStatus: status,
      bank: int(p.bank, 0, 0, 1_000_000_000) * V5_MONEY,
      sponsors: [{
        id: 'v5', brand: 'Patrocinador heredado', pay: int(p.sponsor, 0, 0, 1_000_000) * V5_MONEY,
      }],
      relationships: { coach: num(p.coach, 60, 0, 100), dressingRoom: 60, fans: 50, press: 50, board: 50, innerCircle: 70 },
      injury: migrateInjury(p.injury, date, warnings), injuryHistory: [],
      discipline: { yellows: 0, suspended: 0 },
      internationalCaps: 0,
      season: { ...careerStats, appearances: 0, minutes: 0, goals: 0, assists: 0, averageRating: null },
      career: careerStats,
      appearance: { skin: 2, hair: 1, hairColor: 0, boots: 0 },
    },
    contract: {
      kind: 'profesional', ownerClubId: clubId, playingClubId: clubId,
      start: date, end: addWeeks(date, contractYears * career.weeksPerYear),
      weeklyWage: weeklyWage(value, 'estandar'),
      bonuses: { goal: 0, cleanSheet: 0 },
      clausePolicy: 'estandar', releaseClause: clause, promisedStatus: status,
    },
    clubs,
    season: { year: date.year, slots: [], cursor: 0, fixtures: [], actionsLeft: 0, renegotiated: false, teamMatches: 0 },
    european: [], offers: [], mustSign: false, pendingDecision: null, lastReport: null, lastReview: null, dramaCooldown: 0,
    history: appearances > 0 ? [{ year: date.year - 1, clubId, loan: false, from: date, to: date, stats: careerStats, ovrAtEnd: ovr }] : [],
    honours: [], highestClausePaid: 0, careerEarnings: 0, retirement: null,
    log: (Array.isArray(raw.logs) ? raw.logs : []).filter((l) => typeof l === 'string').slice(0, BALANCE_CONFIG.save.logLimit),
    needsHydration: true,
  };
  return state as unknown as Json;
}

/** Provisional: `hydrateCareer` lo sustituye por el club del catálogo. */
function migrateClub(c: Json): Club {
  const ovr = int(c.ovr, 70, 50, 99);
  const name = str(c.name, 'Club sin nombre');
  return {
    id: str(c.id, name),
    identity: { name, shortName: name.slice(0, 3).toUpperCase(), country: '', primaryColor: str(c.color, '#444444'), secondaryColor: '#ffffff', pattern: 'liso' },
    competitionId: 'legacy-v5', tier: 1, ovr, baseOvr: ovr, reputation: clamp((ovr - 50) * 2, 0, 100),
    formation: '4-3-3', mentality: 'equilibrada', coachName: '', squad: [],
  };
}

function migrateInjury(raw: unknown, date: CareerState['date'], warnings: string[]): Injury | null {
  if (!isObject(raw)) return null;
  const type = V5_INJURIES[str(raw.name, '')];
  const left = int(raw.remaining, 0, 0, 50);
  if (!type || left === 0) {
    warnings.push('Lesión de v5 no reconocida: se da el alta.');
    return null;
  }
  const { ovrPenalty, pacePenalty } = BALANCE_CONFIG.injuries.types[type];
  return {
    type, matchdaysLeft: left, matchdaysTotal: left, ovrPenalty, pacePenalty,
    cause: 'partido', startedAt: date, privatePhysio: false, returnedEarly: false,
  };
}
