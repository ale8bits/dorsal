import { BALANCE_CONFIG } from '../../config/balance.ts';
import { PRACTICE as P } from '../../config/practice.ts';
import type { GuardMode, MatchInput, MatchPlayer, MatchState, PracticeEnd, PracticeMode, PracticeSetup, TeamSheet, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { aimBall } from './ball.ts';
export { aimBall } from './ball.ts';
import { dist, isKeeper, rnd } from './geometry.ts';
import { shoot } from './kicks.ts';
import { ROLE_SCENES, roleDrill, type Scene } from './roledrills.ts';
import { arrangeSetPiece, resumeSetPiece } from './setpieces.ts';
import { createMatch } from './setup.ts';
import { stepMatch } from './step.ts';

const M = BALANCE_CONFIG.match;
/** Un partido de verdad en media cancha: se repite el intento que elijas cuantas veces quieras. */
export interface Practice {
  setup: PracticeSetup;
  match: MatchState;
  cast: MatchPlayer[];
  position: MatchPlayer['position'];
  stage: 'listo' | 'juego' | 'resultado';
  timer: number;
  /** Segundos con el balón suelto. */
  loose: number;
  /** Quien te centra, mientras aún no la ha puesto. */
  serverId: string | null;
  tries: number;
  good: number;
  streak: number;
  best: number;
  last: PracticeEnd | null;
  /** Con guantes, los mismos ejercicios de la semana. */
  scene: Scene | null;
}
/** ¿Se hace con los guantes puestos? */
export const gloved = (mode: PracticeMode): boolean => mode === 'porteria' || guarding(mode);
const guarding = (mode: PracticeMode): mode is GuardMode => mode === 'salidas' || mode === 'aereos' || mode === 'penales' || mode === 'saque';

export const PRACTICE_START: PracticeSetup = { mode: 'libre', keeper: 'normal', rivals: 0, mates: 0, side: 'alterna', height: 'varia', spot: 4 };

export function createPractice(setup: PracticeSetup, own: TeamSheet, others: TeamSheet, seed: number): Practice {
  const away = { ...others, starters: others.starters.map((p) => ({ ...p, id: `x-${p.id}` })), bench: [] };
  const match = createMatch({ id: 'practica', competitionId: 'ejercicio', seed, home: { ...own, bench: [] }, away, userId: 'user', offside: false });
  match.halfSeconds = 1e9;
  const me = match.players.find((p) => p.id === 'user')!;
  const p: Practice = { setup, match, cast: match.players, position: me.position, stage: 'listo', timer: 0, loose: 0, serverId: null, tries: 0, good: 0, streak: 0, best: 0, last: null, scene: null };
  placePractice(p);
  return p;
}
/** Cambiar de ejercicio empieza otra cuenta; mover un detalle, no. */
export function changePractice(p: Practice, next: PracticeSetup): void {
  if (next.mode !== p.setup.mode) { p.tries = p.good = p.streak = p.best = 0; }
  p.setup = next;
  placePractice(p);
}

const put = (p: MatchPlayer, x: number, y: number, facing = 0): MatchPlayer => {
  delete p.save;
  return Object.assign(p, { pos: { x, y }, vel: { x: 0, y: 0 }, facing, action: 'libre', actionLock: 0, touchLock: 0, think: 0.4, energy: 100, yellow: false, sentOff: false, hands: false, heading: null, mood: null, hurt: false, intent: 'zona' });
};
/** Sitios de los defensas y de los compañeros: [metros a la línea de fondo, lado]. */
const BACKS = [[13, 0.5], [15, -7], [15, 8], [21, 2], [11, -3]] as const;
const FRONT = [[12, -9], [13, 10], [22, -13], [23, 14]] as const;

/** Vuelve a poner a todos en su sitio. */
export function placePractice(p: Practice): void {
  const { match: m, cast, setup } = p;
  const L = m.pitch.length / 2;
  const me = cast.find((x) => x.id === 'user')!;
  const guard = gloved(setup.mode);
  me.position = guard ? 'POR' : p.position === 'POR' ? 'MC' : p.position;
  const mates = cast.filter((x) => x.side === 'local' && x !== me && !isKeeper(x)).sort((a, b) => b.slot.x - a.slot.x);
  const foes = cast.filter((x) => x.side === 'visitante' && !isKeeper(x)).sort((a, b) => a.slot.x - b.slot.x || Math.abs(a.slot.y) - Math.abs(b.slot.y));
  const keeper = cast.find((x) => x.side === 'visitante' && isKeeper(x))!;
  const spread = (k: number) => (rnd(m) * 2 - 1) * k;
  Object.assign(m, { phase: 'en-juego', phaseTimer: 0, setPiece: null, shot: null, pass: null, lastPasser: null, forcedKick: null, callForBall: 0, ownerImmune: 1, still: [], controlledPlayerId: 'user', clock: 0, events: [], wall: [], staged: false, restart: false, goalKick: null, cornerAim: null, penalty: null, takerId: null, barredId: null, handOff: null, advantage: null, rueId: null, owed: [], passTarget: null, ballOwnerId: null });
  m.ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 };
  Object.assign(p, { stage: 'listo', timer: 0, loose: 0, serverId: null, last: null, scene: null });
  const own = (x: MatchPlayer) => { m.ballOwnerId = m.lastTouchId = x.id; Object.assign(m.ball, { x: x.pos.x + Math.cos(x.facing) * 0.5, y: x.pos.y + Math.sin(x.facing) * 0.5 }); };
  const side = setup.side === 'izq' ? -1 : setup.side === 'der' ? 1 : p.tries % 2 ? 1 : -1;
  const gate = setup.keeper === 'no' ? [] : [put(keeper, L - 1, 0, Math.PI)];
  keeper.skill = { ...keeper.skill, goalkeeping: P.keepers[setup.keeper], pace: 45 + P.keepers[setup.keeper] * 0.4 };
  const backs = foes.slice(0, setup.rivals).map((x, i) => put(x, L - BACKS[i]![0] + spread(1), BACKS[i]![1] + spread(1), Math.PI));
  const front = mates.slice(0, setup.mates).map((x, i) => put(x, L - FRONT[i]![0] + spread(1), FRONT[i]![1] + spread(1)));
  m.players = [me, ...front, ...backs, ...gate];

  if (setup.mode === 'libre') { put(me, L - 32, spread(6)); own(me); return; }
  if (setup.mode === 'mano') {
    put(me, L - 38, spread(8));
    // Los defensas salen por detrás: hay que llegar antes de que te alcancen.
    backs.forEach((x, i) => put(x, me.pos.x - P.chase - i, me.pos.y + (i % 2 ? 1 : -1) * (3 + i * 2)));
    own(me);
    return;
  }
  if (setup.mode === 'centros') {
    const server = put(mates[setup.mates]!, L - P.cross.x, side * (m.pitch.width / 2 - P.cross.y), -side * Math.PI / 2);
    put(me, L - 12, side * -2);
    m.players = [me, server, ...front, ...backs, ...gate];
    m.still = [server.id];
    p.serverId = m.takerId = server.id;
    own(server);
    m.ownerImmune = 1e9;
    return;
  }
  if (guarding(setup.mode)) {
    // Quien te lo pone difícil es el mismo nivel que en los demás ejercicios.
    const n = P.guard[setup.keeper];
    p.scene = { type: setup.mode, match: m, results: Array<boolean>(n).fill(true), timer: 0, loose: 0, target: null, targetId: null, cue: 0 };
    ROLE_SCENES[setup.mode].place(p.scene, { m, me, mates, rivals: foes, keeper, n, L, spread, put, own });
    return;
  }
  if (guard) {
    put(me, -L + 1.2, 0);
    const [near, far] = P.shooter.from;
    const shooter = put(foes[p.tries % foes.length]!, -L + near + rnd(m) * (far - near), spread(P.shooter.wide), Math.PI);
    shooter.skill = { ...shooter.skill, finishing: { no: 60, suave: 60, normal: 80, crack: 97 }[setup.keeper] };
    m.players = [me, shooter];
    m.still = [shooter.id];
    m.ownerImmune = 1e9;
    own(shooter);
    return;
  }
  const at: Vec2 = setup.mode === 'penaltis' ? { x: L - 11, y: 0 } : setup.mode === 'corners' ? { x: L - 0.4, y: side * (m.pitch.width / 2 - 0.4) }
    : { x: L - P.freeKick.depth[Math.floor(setup.spot / 3)]!, y: P.freeKick.side[setup.spot % 3]! };
  put(me, at.x - 1, at.y);
  // Aquí las tira siempre quien practica.
  for (const x of front) x.skill = { ...x.skill, setPieces: 0 };
  Object.assign(m, { phase: 'balon-parado', setPiece: { type: setup.mode === 'penaltis' ? 'penalti' : setup.mode === 'corners' ? 'corner' : 'falta', side: 'local', at } });
  arrangeSetPiece(m);
  resumeSetPiece(m);
  m.ownerImmune = 1e9;
  for (const x of m.players) if (m.wall?.includes(x.id)) x.actionLock = 1e9;
}

function cross(p: Practice): void {
  const { match: m, setup } = p;
  const server = m.players.find((x) => x.id === p.serverId)!;
  const me = m.players.find((x) => x.id === 'user')!;
  const [near, far, wide] = P.cross.reach;
  const L = m.pitch.length / 2;
  const kinds = ['alto', 'medio', 'raso'] as const;
  const [z, time] = P.cross.heights[setup.height === 'varia' ? kinds[Math.floor(rnd(m) * 3)]! : setup.height];
  const off = () => (rnd(m) * 2 - 1) * P.cross.spread;
  // Va a donde estás; si corres, un poco por delante.
  const to = { x: clamp(me.pos.x + me.vel.x * 0.5 + off(), L - far, L - near), y: clamp(me.pos.y + me.vel.y * 0.5 + off(), -wide, wide) };
  Object.assign(m.ball, { z: 0, curl: 0 }, aimBall(m.pitch, m.ball, to, z, time));
  m.ballOwnerId = m.takerId = p.serverId = null;
  m.lastTouchId = server.id;
  m.ownerImmune = 0;
  m.pass = { fromId: server.id, toId: 'user', side: 'local', age: 0, offside: [] };
  server.action = 'pase';
  server.actionLock = 0.35;
  server.touchLock = 1;
}

/** null mientras sigue vivo. */
function judge(p: Practice): PracticeEnd | null {
  const m = p.match;
  if (p.scene) {
    const owner = m.players.find((x) => x.id === m.ballOwnerId);
    const ok = roleDrill(p.scene)!.judge(p.scene, { m, me: m.players.find((x) => x.id === 'user')!, owner, out: m.phase !== 'en-juego' && m.phase !== 'gol' });
    return ok === null ? null : ok ? 'parada' : m.phase === 'gol' ? 'encajado' : 'perdido';
  }
  const guard = p.setup.mode === 'porteria';
  if (m.phase === 'gol') {
    if (guard) return 'encajado';
    return m.events.findLast((e) => e.type === 'gol')?.playerId === 'user' ? 'gol' : 'gol-equipo';
  }
  const owner = m.players.find((x) => x.id === m.ballOwnerId);
  const saved = m.events.some((e) => e.type === 'parada');
  if (guard) return owner?.id === 'user' || saved ? 'parada' : m.phase !== 'en-juego' || p.loose > P.loose ? 'fuera' : null;
  if (m.phase !== 'en-juego') return saved ? 'parada' : m.events.some((e) => e.type === 'poste') ? 'palo' : 'fuera';
  if (owner?.side === 'visitante') return isKeeper(owner) ? 'parada' : 'robo';
  // En un penalti no hay rechace que valga: se repite.
  if (p.setup.mode === 'penaltis' && saved) return 'parada';
  return m.ball.x < -3 || p.loose > P.loose ? 'perdido' : null;
}

export function stepPractice(p: Practice, input: MatchInput): void {
  const { match: m, setup } = p;
  p.timer += M.tickDt;
  if (p.stage === 'resultado') {
    // El festejo sigue, pero nadie saca del centro.
    m.phaseTimer = Math.max(m.phaseTimer, 0.5);
    if (m.phase !== 'balon-parado') stepMatch(m, { ...input, command: null });
    if (p.timer >= P.resultSeconds) placePractice(p);
    return;
  }
  if (p.stage === 'listo') {
    const idle = Math.hypot(input.move.x, input.move.y) < 0.1 && !input.command;
    if (p.scene) { if (idle && p.timer < (roleDrill(p.scene)!.wait ?? 1e9)) return; p.stage = 'juego'; p.timer = 0; }
    else if (setup.mode === 'centros') { if (p.timer >= P.cross.wait || input.command?.type === 'pedir-balon') { cross(p); p.stage = 'juego'; p.timer = 0; } }
    else if (setup.mode === 'porteria') {
      const shooter = m.players[1]!;
      if (p.timer >= P.shooter.wait) { p.stage = 'juego'; p.timer = 0; m.ownerImmune = 0; shoot(m, shooter, P.shooter.power[setup.keeper], (rnd(m) < 0.5 ? -1 : 1) * rnd(m) * (m.pitch.goalWidth / 2 - 0.5)); }
    } else if (setup.mode === 'libre' || setup.mode === 'mano') { if (idle) return; p.stage = 'juego'; } else p.stage = 'juego';
  }
  if (p.scene) { Object.assign(p.scene, { timer: p.timer, loose: p.loose }); roleDrill(p.scene)!.step?.(p.scene); }
  // Aquí el penalti no tiene prisa: el reloj de quien apunta no corre.
  if (m.penalty?.stage === 'apunta') m.penalty.timer = Math.min(m.penalty.timer, 1);
  stepMatch(m, input);
  // Media cancha: nadie que tú lleves cruza el medio campo.
  const me = m.players.find((x) => x.id === 'user')!;
  if (gloved(setup.mode)) me.pos.x = Math.min(me.pos.x, -0.6); else me.pos.x = Math.max(me.pos.x, 0.6);
  p.loose = m.ballOwnerId ? 0 : p.loose + M.tickDt;
  if (p.stage === 'listo') return;
  const end = judge(p);
  if (!end) return;
  const good = end === 'gol' || end === 'gol-equipo' || (p.scene ? end === 'parada' : setup.mode === 'porteria' && end !== 'encajado');
  p.last = end;
  p.tries++;
  if (good) { p.good++; p.streak++; p.best = Math.max(p.best, p.streak); } else p.streak = 0;
  p.stage = 'resultado';
  p.timer = 0;
  if (m.phase === 'balon-parado') m.phaseTimer = 1e9;
}
/** Distancia que te queda hasta la portería, para enseñarla. */
export const practiceRange = (p: Practice): number => { const me = p.match.players.find((x) => x.id === 'user')!; return dist(me.pos, { x: p.match.pitch.length / 2, y: 0 }); };
