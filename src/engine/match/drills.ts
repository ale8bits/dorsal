import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { DrillType, MatchInput, MatchPlayer, MatchState, TeamSheet, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { dist, rnd } from './geometry.ts';
import { pass, shoot } from './kicks.ts';
import { createMatch } from './setup.ts';
import { stepMatch } from './step.ts';

const D = BALANCE_CONFIG.drills;

/** Ejercicio jugable: un partido de verdad con pocos jugadores y una prueba por intento. */
export interface Drill {
  type: DrillType;
  match: MatchState;
  total: number;
  results: boolean[];
  /** listo: a la espera de tu primera orden. */
  stage: 'listo' | 'juego' | 'resultado' | 'fin';
  timer: number;
  /** Sitio al que hay que llegar. */
  target: Vec2 | null;
  /** Compañero al que hay que dársela. */
  targetId: string | null;
  cast: MatchPlayer[];
  origin: Vec2;
  misses: number;
  /** Segundos que lleva el balón suelto. */
  loose: number;
}

export function createDrill(type: DrillType, own: TeamSheet, others: TeamSheet, seed: number, small = false): Drill {
  const street = type === 'tutorial';
  const five = (t: TeamSheet): TeamSheet => {
    if (!street) return t;
    const keeper = t.starters.find((p) => p.position === 'POR' && p.id !== 'user') ?? t.starters.find((p) => p.id !== 'user')!;
    return { ...t, starters: [keeper, ...t.starters.filter((p) => p !== keeper).sort((a, b) => Number(b.id === 'user') - Number(a.id === 'user')).slice(0, 4)] };
  };
  const guests = { ...others, starters: five(others).starters.map((p) => ({ ...p, id: `x-${p.id}` })), bench: [] };
  const match = createMatch({ id: `ejercicio-${type}`, competitionId: 'ejercicio', seed, home: { ...five(own), bench: [] }, away: guests, street, userId: 'user' });
  // Los juveniles entrenan en un campo de los pequeños.
  if (small && !street) Object.assign(match.pitch, D.smallPitch);
  match.halfSeconds = 1e9;
  match.still = [];
  const d: Drill = { type, match, total: D.attempts[type], results: [], stage: 'listo', timer: 0, target: null, targetId: null, cast: match.players, origin: { x: 0, y: 0 }, misses: 0, loose: 0 };
  place(d);
  return d;
}

const user = (d: Drill): MatchPlayer => d.match.players.find((p) => p.id === 'user')!;
const put = (p: MatchPlayer, x: number, y: number, facing = 0): MatchPlayer =>
  Object.assign(p, { pos: { x, y }, vel: { x: 0, y: 0 }, facing, action: 'libre', actionLock: 0, touchLock: 0, think: 9, energy: 100, yellow: false, sentOff: false });

/** Coloca a cada uno para el intento actual. */
function place(d: Drill): void {
  const m = d.match;
  const me = d.cast.find((p) => p.id === 'user')!;
  const mates = d.cast.filter((p) => p.side === 'local' && p !== me && p.position !== 'POR');
  const rivals = d.cast.filter((p) => p.side === 'visitante' && p.position !== 'POR');
  const keeper = d.cast.find((p) => p.side === 'visitante' && p.position === 'POR')!;
  const L = m.pitch.length / 2;
  const n = d.results.length;
  const spread = (k: number) => (rnd(m) * 2 - 1) * k;
  Object.assign(m, { phase: 'en-juego', setPiece: null, shot: null, pass: null, lastPasser: null, forcedKick: null, callForBall: 0, ownerImmune: 1, still: [], controlledPlayerId: 'user', clock: 0, events: [] });
  Object.assign(m.ball, { vx: 0, vy: 0, vz: 0, z: 0, curl: 0 });
  d.target = d.targetId = null;
  d.stage = 'listo';
  d.timer = d.loose = 0;
  if (d.type !== 'paradas' && me.position === 'POR') me.position = 'MC';
  const own = (p: MatchPlayer) => { m.ballOwnerId = m.lastTouchId = p.id; Object.assign(m.ball, { x: p.pos.x + Math.cos(p.facing) * 0.5, y: p.pos.y }); };

  if (d.type === 'faltas') {
    const spot = { x: L - 19 - n * 1.6, y: [-9, 8, 0, 13, -14][n % 5]! + spread(2) };
    const a = Math.atan2(-spot.y, L - spot.x);
    put(me, spot.x, spot.y, a);
    const wall = rivals.slice(0, 3 + (n > 2 ? 1 : 0)).map((p, i, all) => {
      // Tapa el palo cercano: queda libre el otro, o buscar la rosca.
      const near = Math.sign(spot.y || (n % 2 ? 1 : -1)) * 1.5;
      const off = (i - (all.length - 1) / 2) * 0.8 + near;
      return put(p, spot.x + Math.cos(a) * 9.15 - Math.sin(a) * off, spot.y + Math.sin(a) * 9.15 + Math.cos(a) * off, a + Math.PI);
    });
    put(keeper, L - 1, 0, Math.PI);
    // El portero del entrenamiento es un juvenil: colocarla bien tiene premio.
    keeper.skill = { ...keeper.skill, goalkeeping: 12 + n * 7, pace: 35 };
    m.players = [me, keeper, ...wall];
    m.still = wall.map((p) => p.id);
    own(me);
  } else if (d.type === 'regates') {
    put(me, 0, spread(6));
    const guards = rivals.slice(0, n < 2 ? 1 : 2).map((p, i) => put(p, 13 + i * 11, me.pos.y * 0.5 + spread(4), Math.PI));
    m.players = [me, ...guards];
    d.target = { x: 36, y: spread(9) };
    own(me);
  } else if (d.type === 'pases') {
    put(me, 0, 0);
    const base = rnd(m) * 6.3;
    const group = mates.slice(0, 4).map((p, i) => { const a = base + i * Math.PI / 2 + spread(0.3); return put(p, Math.cos(a) * (13 + rnd(m) * 6), Math.sin(a) * (11 + rnd(m) * 5), a + Math.PI); });
    const press = rivals.slice(0, n < 3 ? 1 : 2).map((p, i) => put(p, Math.cos(base + 0.8 + i * 3) * 8, Math.sin(base + 0.8 + i * 3) * 8));
    m.players = [me, ...group, ...press];
    m.still = group.map((p) => p.id);
    d.targetId = group[Math.floor(rnd(m) * group.length)]!.id;
    m.ownerImmune = 1.6;
    own(me);
  } else if (d.type === 'circuito') {
    if (n === 0) put(me, 0, 0);
    m.players = [me];
    m.ballOwnerId = null;
    Object.assign(m.ball, { x: -40, y: 25 });
    const a = n * 2.4 + rnd(m);
    d.target = { x: clamp(me.pos.x + Math.cos(a) * 15, -24, 24), y: clamp(me.pos.y + Math.sin(a) * 13, -16, 16) };
    if (dist(d.target, me.pos) < 8) d.target = { x: -Math.sign(me.pos.x || 1) * 12, y: -me.pos.y * 0.5 };
  } else if (d.type === 'paradas') {
    me.position = 'POR';
    put(me, -L + 1.2, 0);
    // El tirador no perdona: si no llegas, es gol.
    const shooter = put(rivals[n % rivals.length]!, -L + 15 + rnd(m) * 7, spread(11), Math.PI);
    shooter.skill = { ...shooter.skill, finishing: 99 };
    m.players = [me, shooter];
    m.still = [shooter.id];
    m.ownerImmune = 99;
    own(shooter);
  } else street(d, me, mates[0]!, rivals[0]!, keeper, own);
  d.origin = { ...me.pos };
}

/** Los siete pasos del tutorial, en la cancha del barrio. */
function street(d: Drill, me: MatchPlayer, mate: MatchPlayer, rival: MatchPlayer, keeper: MatchPlayer, own: (p: MatchPlayer) => void): void {
  const m = d.match;
  const n = d.results.length;
  const L = m.pitch.length / 2;
  if (n === 0) put(me, -14, 0);
  m.ballOwnerId = null;
  Object.assign(m.ball, { x: -L + 2, y: 13 });
  m.players = [me];
  if (n === 0) d.target = { x: -8, y: 5 };
  else if (n === 1) d.target = { x: 12, y: -6 };
  else if (n === 2 || n === 3) { put(mate, 4, 6, Math.PI); if (n === 3) put(me, -6, 0); m.players = [me, mate]; m.still = [mate.id]; own(n === 2 ? mate : me); if (n === 3) d.targetId = mate.id; m.ownerImmune = 99; }
  else if (n === 4) { put(me, -5, 0); put(rival, 2, 0, Math.PI); m.players = [me, rival]; m.still = [rival.id]; own(rival); m.ownerImmune = 0; }
  else if (n === 5) { put(me, -8, 0); put(rival, 2, 0, Math.PI); m.players = [me, rival]; own(me); }
  else { put(me, L - 15, 2); put(keeper, L - 1, 0, Math.PI); m.players = [me, keeper]; own(me); m.ownerImmune = 99; }
}

/** null: sigue; si no, acierto o fallo. */
function judge(d: Drill, input: MatchInput): boolean | null {
  const m = d.match;
  const me = user(d);
  const owner = m.players.find((p) => p.id === m.ballOwnerId);
  const out = m.phase !== 'en-juego' && m.phase !== 'gol';
  const reached = d.target !== null && dist(me.pos, d.target) < 2.2;
  switch (d.type) {
    case 'faltas':
      // Vale el gol y vale obligar al portero.
      if (m.phase === 'gol' || m.events.some((e) => e.type === 'parada')) return true;
      // Se acaba en cuanto se sabe: barrera, fuera, balón muerto o rechace.
      if (out || (owner && owner !== me) || (!owner && m.lastTouchId !== me.id)) return false;
      return (!owner && (d.loose > 2.2 || m.ball.vx < 2)) || d.timer > 14 ? false : null;
    case 'regates':
      if (owner?.side === 'visitante' || out || d.loose > 2) return false;
      return reached && owner === me ? true : d.timer > 11 ? false : null;
    case 'pases':
      if (owner && owner !== me) return owner.id === d.targetId;
      return out || d.loose > 2.2 || d.timer > 6 ? false : null;
    case 'circuito': return reached ? true : d.timer > 2.9 ? false : null;
    case 'paradas':
      if (m.phase === 'gol') return false;
      return owner === me || out || m.events.some((e) => e.type === 'parada') || d.loose > 2.5 ? true : null;
    case 'tutorial': {
      const step = d.results.length;
      if (step < 2) return reached ? true : null;
      if (step === 2) return owner === me ? true : out || (!owner && d.timer > 4) ? false : null;
      if (step === 3) return owner && owner !== me ? true : out || d.timer > 14 ? false : null;
      if (step === 4) return owner === me ? true : out ? false : null;
      if (step === 5) return me.action === 'regate' && me.actionLock < 0.1 ? true : out || (owner && owner !== me) ? (input.command?.type === 'regate') : null;
      return m.phase === 'gol' ? true : out || (owner && owner !== me) || (!owner && d.timer > 5) ? false : null;
    }
  }
}

const RESULT_SECONDS = D.resultSeconds;
export function stepDrill(d: Drill, input: MatchInput): void {
  if (d.stage === 'fin') return;
  const m = d.match;
  const dt = BALANCE_CONFIG.match.tickDt;
  d.timer += dt;
  if (d.stage === 'resultado') {
    stepMatch(m, { ...input, command: null });
    if (d.timer < RESULT_SECONDS) return;
    if (d.results.length >= d.total) d.stage = 'fin';
    else place(d);
    return;
  }
  if (d.stage === 'listo') {
    // El reloj no corre hasta que te mueves; así da tiempo a mirar.
    if (Math.hypot(input.move.x, input.move.y) < 0.1 && !input.command && d.timer < (d.type === 'paradas' ? 1.3 : 6)) return;
    d.stage = 'juego';
    d.timer = 0;
  }
  const me = user(d);
  const mate = m.players.find((p) => p.side === 'local' && p !== me);
  if (d.type === 'paradas' && d.timer > 0.7 && m.ballOwnerId && m.ballOwnerId !== me.id && !m.shot) {
    const shooter = m.players.find((p) => p.id === m.ballOwnerId)!;
    shoot(m, shooter, 0.3 + d.results.length * 0.08, (rnd(m) < 0.5 ? -1 : 1) * (2.3 + rnd(m) * 0.9));
  }
  if (d.type === 'tutorial' && d.results.length === 2 && input.command?.type === 'pedir-balon' && m.ballOwnerId === mate?.id) {
    pass(m, mate, me, 'raso');
    const a = Math.atan2(me.pos.y - m.ball.y, me.pos.x - m.ball.x);
    const v = Math.hypot(m.ball.vx, m.ball.vy);
    Object.assign(m.ball, { vx: Math.cos(a) * v, vy: Math.sin(a) * v });
    d.timer = 0;
  }
  for (const p of m.players) if (p !== me && m.ballOwnerId === p.id) p.think = 9;
  stepMatch(m, input);
  // En una falta se apunta, no se conduce.
  if (d.type === 'faltas' && m.ballOwnerId === me.id) { me.pos = { ...d.origin }; me.vel = { x: 0, y: 0 }; Object.assign(m.ball, { x: me.pos.x + 0.5, y: me.pos.y, z: 0 }); }
  if (d.type === 'tutorial' && d.results.length === 6 && m.ballOwnerId === me.id) d.timer = 0;
  d.loose = m.ballOwnerId ? 0 : d.loose + dt;
  const verdict = judge(d, input);
  if (verdict === null) return;
  if (d.type === 'tutorial' && !verdict && ++d.misses < 4) { place(d); return; }
  d.misses = 0;
  d.results.push(verdict);
  d.stage = 'resultado';
  d.timer = 0;
}

/** Rendimiento del entrenamiento: 1 es lo normal. Lo que dejas a medias cuenta como fallo. */
export const drillQuality = (d: Pick<Drill, 'results' | 'total'>): number => D.base + (D.perfect - D.base) * 1.4 * Math.max(0, d.results.filter(Boolean).length / d.total) ** 1.2;
