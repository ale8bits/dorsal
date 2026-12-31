import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState, PitchSpec, SheetPlayer, Side, SkillId, TeamMatchState, TeamSheet } from '../../types/index.ts';
import { FORMATIONS, STREET_FORMATION, type Slot } from './formations.ts';
import { dirOf } from './geometry.ts';
import { refereeOf } from './referee.ts';
import { newTrack } from './track.ts';
import { newFlow } from './flow.ts';

const M = BALANCE_CONFIG.match;

export interface MatchSetup {
  id: string;
  competitionId: string;
  seed: number;
  home: TeamSheet;
  away: TeamSheet;
  street?: boolean;
  surface?: PitchSpec['surface'];
  halfSeconds?: number;
  userId?: string | null;
  userTrust?: number;
  /** Tu amigo te busca más. */
  friendId?: string | null;
  partner?: MatchState['partner'];
  perks?: SkillId[];
  offside?: boolean;
  /** Derbi, clásico o duelo personal: saltan chispas antes. */
  spicy?: boolean;
  /** Partido de carrera: con árbitro y tus datos apuntados. */
  official?: boolean;
  /** El DT puede cambiarte. */
  coach?: MatchState['coach'];
}

export function createMatch(setup: MatchSetup): MatchState {
  const { home, away, street = false } = setup;
  const pitch: PitchSpec = { ...(street ? M.pitches.barrio : M.pitches.oficial) };
  if (setup.surface) pitch.surface = setup.surface;
  const userId = setup.userId ?? null;
  const s: MatchState = {
    id: setup.id, competitionId: setup.competitionId, seed: setup.seed, rngStep: setup.seed | 0,
    tick: 0, halfSeconds: setup.halfSeconds ?? M.halfSeconds, half: 1, clock: 0,
    phase: 'saque-centro', phaseTimer: 1.2, kickoffSide: 'local', ownerImmune: 0, forcedKick: null, setPiece: null,
    pitch, ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 },
    ballOwnerId: null, lastTouchId: null, controlledPlayerId: null, passTarget: null,
    shot: null, pass: null, lastPasser: null, userId, userTrust: setup.userTrust ?? 50, friendId: setup.friendId ?? null, perks: setup.perks ?? [], offside: setup.offside ?? !street, restart: false, wall: [], callForBall: 0,
    players: [...lineup(home, 'local', street), ...lineup(away, 'visitante', street)],
    teams: { local: team(home, 'local'), visitante: team(away, 'visitante') },
    events: [], ...(setup.spicy ? { spicy: true } : {}), ...(setup.partner ? { partner: setup.partner } : {}), ...(setup.coach ? { coach: setup.coach } : {}),
    ...(setup.official ? { ...(street ? {} : { referee: refereeOf(setup.seed) }), ...(userId ? { track: newTrack(), flow: newFlow() } : {}) } : {}),
  };
  if (userId !== null && s.players.some((p) => p.id === userId)) s.controlledPlayerId = userId;
  placeForKickoff(s);
  return s;
}

function lineup(sheet: TeamSheet, side: Side, street: boolean): MatchPlayer[] {
  const slots: readonly Slot[] = street ? STREET_FORMATION : FORMATIONS[sheet.formation];
  if (sheet.starters.length !== slots.length) throw new Error(`${sheet.clubId}: ${sheet.starters.length} titulares para ${slots.length} puestos`);
  return sheet.starters.map((p, i) => toMatchPlayer(p, side, slots[i]!, 0));
}

/** Las figuras juegan como figuras: lo que mejor hacen sale más veces. */
function giftsOf(p: SheetPlayer): SkillId[] {
  if (p.id === 'user') return [];
  const from = BALANCE_CONFIG.giftFrom;
  const k = p.skill;
  return [...(k.dribbling >= from ? ['ruleta'] as const : []), ...(k.finishing >= from ? ['rosca'] as const : []), ...(k.vision >= from ? ['pase-magico'] as const : []), ...(k.tackling >= from ? ['robo'] as const : [])];
}

function toMatchPlayer(p: SheetPlayer, side: Side, slot: Slot, enteredAt: number | null): MatchPlayer {
  return {
    id: p.id, name: p.name, side, position: slot.position, jersey: p.jersey, skill: p.skill, look: p.look, gifts: giftsOf(p), ...(p.celebration ? { celebration: p.celebration } : {}),
    slot: { x: slot.x, y: slot.y }, pos: { x: 0, y: 0 }, vel: { x: 0, y: 0 }, facing: side === 'local' ? 0 : Math.PI,
    intent: 'zona', action: 'libre', actionLock: 0, touchLock: 0, think: 0, energy: p.energy,
    yellow: false, sentOff: false, rating: 6, goals: 0, assists: 0, enteredAt,
  };
}

function team(sheet: TeamSheet, side: Side): TeamMatchState {
  return {
    style: sheet.style ?? 'equilibrio', clubId: sheet.clubId, formation: sheet.formation, mentality: sheet.mentality, goals: 0,
    pressing: M.mentalities[sheet.mentality].pressing * 100, substitutionsLeft: M.substitutions,
    bench: sheet.bench.map((p) => toMatchPlayer(p, side, { position: p.position, x: 0, y: 0 }, null)), replaced: [], ...(sheet.tweak ? { tweak: sheet.tweak } : {}), ...(sheet.takers ? { takers: sheet.takers } : {}), ...(sheet.manual ? { manual: true as const } : {}),
    stats: { shots: 0, shotsOnTarget: 0, xg: 0, possessionSeconds: 0, passes: 0, passesCompleted: 0, fouls: 0, corners: 0 },
  };
}

/** Cada equipo en su campo; dos del que saca junto al balón. */
export function placeForKickoff(s: MatchState): void {
  const { length, width } = s.pitch;
  for (const p of s.players) {
    const d = dirOf(p.side);
    const x = p.position === 'POR' ? -length / 2 + 2 : Math.min(-1.5, (p.slot.x - 1) * length * 0.235);
    p.pos = { x: d * x, y: d * p.slot.y * width * 0.42 };
    p.vel = { x: 0, y: 0 };
    p.facing = d === 1 ? 0 : Math.PI;
    p.action = 'libre';
    p.mood = null;
    p.actionLock = p.touchLock = p.think = 0;
  }
  const starters = s.players.filter((p) => p.side === s.kickoffSide && p.position !== 'POR')
    .sort((a, b) => b.slot.x - a.slot.x || Math.abs(a.slot.y) - Math.abs(b.slot.y));
  const d = dirOf(s.kickoffSide);
  if (starters[0]) starters[0].pos = { x: -d * 0.4, y: 0 };
  if (starters[1]) starters[1].pos = { x: -d * 2.5, y: 5 };
  Object.assign(s.ball, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 });
  s.ballOwnerId = starters[0]?.id ?? null;
  s.lastTouchId = s.ballOwnerId;
  s.shot = s.pass = s.lastPasser = s.setPiece = null;
}

export function substitute(s: MatchState, side: Side, outId: string, inId: string, minute: number): boolean {
  const t = s.teams[side];
  const i = s.players.findIndex((p) => p.id === outId && p.side === side && !p.sentOff);
  const j = t.bench.findIndex((p) => p.id === inId);
  if (i < 0 || j < 0 || t.substitutionsLeft <= 0) return false;
  const out = s.players[i]!;
  const [sub] = t.bench.splice(j, 1);
  Object.assign(sub!, { slot: out.slot, position: out.position, pos: { ...out.pos }, facing: out.facing, enteredAt: minute });
  s.players[i] = sub!;
  t.replaced.push(out);
  t.substitutionsLeft--;
  if (s.ballOwnerId === outId) s.ballOwnerId = inId;
  if (s.lastTouchId === outId) s.lastTouchId = inId;
  if (s.controlledPlayerId === outId) s.controlledPlayerId = null;
  if (s.secondPlayerId === outId) s.secondPlayerId = null;
  if (inId === s.userId) s.controlledPlayerId = inId;
  s.events.push({ minute, type: 'cambio', side, playerId: inId, outId });
  return true;
}
