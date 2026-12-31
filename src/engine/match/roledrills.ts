import type { DrillType, MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { aimBall } from './ball.ts';
import { dist, rnd } from './geometry.ts';
import { pass, shoot } from './kicks.ts';

/** Lo que un ejercicio de puesto necesita saber; sirve igual en la semana y en el campo de práctica. */
export interface Scene {
  type: string;
  match: MatchState;
  results: readonly boolean[];
  /** Segundos de intento y segundos con el balón suelto. */
  timer: number; loose: number;
  /** Sitio al que hay que llegar y compañero al que hay que dársela. */
  target: Vec2 | null; targetId: string | null;
  /** Lo que se guarda el ejercicio: un lado, o si ya pasó algo. */
  cue: number;
}
interface Cast {
  m: MatchState; me: MatchPlayer; mates: MatchPlayer[]; rivals: MatchPlayer[]; keeper: MatchPlayer; n: number; L: number;
  spread: (k: number) => number; put: (p: MatchPlayer, x: number, y: number, facing?: number) => MatchPlayer; own: (p: MatchPlayer) => void;
}
interface View { m: MatchState; me: MatchPlayer; owner: MatchPlayer | undefined; out: boolean }
export interface RoleScene {
  /** Se hace con los guantes puestos. */
  gloves?: true;
  /** Segundos que se espera antes de empezar solo. */
  wait?: number;
  place(d: Scene, c: Cast): void;
  step?(d: Scene): void;
  /** null: sigue; si no, acierto o fallo. */
  judge(d: Scene, v: View): boolean | null;
}

const holder = (d: Scene): MatchPlayer | undefined => d.match.players.find((p) => p.id === d.match.ballOwnerId && p.id !== 'user');
const mine = (d: Scene): MatchPlayer => d.match.players.find((p) => p.id === 'user')!;
const better = (p: MatchPlayer, skill: Partial<MatchPlayer['skill']>): MatchPlayer => { p.skill = { ...p.skill, ...skill }; return p; };
const sides = (d: Scene): 1 | -1 => (rnd(d.match) < 0.5 ? -1 : 1);
const kept = (d: Scene, { m, me, owner, out }: View): boolean | null =>
  m.phase === 'gol' ? false : owner === me || out || m.events.some((e) => e.type === 'parada') || d.loose > 2.5 ? true : null;

/** El centro sale de la banda hacia el área: `at` es donde cae. */
function sendCross(d: Scene, at: Vec2, z: number, time: number): void {
  const m = d.match;
  const from = m.players.find((p) => p.id === m.ballOwnerId);
  if (!from) return;
  Object.assign(m.ball, { z: 0, curl: 0 }, aimBall(m.pitch, m.ball, at, z, time));
  m.ballOwnerId = m.takerId = null;
  m.lastTouchId = from.id;
  m.ownerImmune = 0;
  Object.assign(from, { action: 'pase', actionLock: 0.35, touchLock: 2 });
  // Sin destinatario: a por el balón va quien quiera, y nadie te lleva de la mano.
  m.pass = { fromId: from.id, toId: null, side: from.side, age: 0, offside: [] };
}

/** Tiros desde fuera: hay que leerlos. */
const shots: RoleScene = {
  gloves: true, wait: 1.3,
  place(_d, { m, me, rivals, n, L, spread, put, own }) {
    me.position = 'POR';
    put(me, -L + 1.2, 0);
    // El tirador no perdona: si no llegas, es gol.
    const shooter = better(put(rivals[n % rivals.length]!, -L + 15 + rnd(m) * 7, spread(11), Math.PI), { finishing: 99 });
    m.players = [me, shooter];
    m.still = [shooter.id];
    m.ownerImmune = 99;
    own(shooter);
  },
  step(d) {
    const shooter = holder(d);
    if (shooter && d.timer > 0.7 && !d.match.shot) shoot(d.match, shooter, Math.min(0.75, 0.3 + d.results.length * 0.08), sides(d) * (2.3 + rnd(d.match) * 0.9));
  },
  judge: kept,
};
/** Desde los once metros. El cuerpo de quien tira enseña el lado, casi siempre. */
const spots: RoleScene = {
  gloves: true, wait: 1.6,
  place(d, { m, me, rivals, n, L, put, own }) {
    me.position = 'POR';
    put(me, -L + 0.6, 0);
    d.cue = sides(d);
    const lean = rnd(m) < 0.85 ? d.cue : -d.cue;
    const shooter = better(put(rivals[n % rivals.length]!, -L + 11.5, 0, Math.PI - lean * 0.5), { finishing: 99 });
    m.players = [me, shooter];
    m.still = [shooter.id];
    m.ownerImmune = 99;
    own(shooter);
  },
  step(d) {
    const shooter = holder(d);
    if (shooter && d.timer > 0.9 && !d.match.shot) shoot(d.match, shooter, 0.3 + rnd(d.match) * 0.12, d.cue * (1.7 + rnd(d.match) * 1.1));
  },
  judge: kept,
};
/** Se te viene solo. */
const rush: RoleScene = {
  gloves: true, wait: 1.1,
  place(d, { m, me, rivals, n, L, spread, put, own }) {
    me.position = 'POR';
    put(me, -L + 1.5, 0);
    d.cue = 3 + rnd(m) * 1.6;
    const runner = better(put(rivals[n % rivals.length]!, -L + 27, spread(9), Math.PI), { finishing: 88, dribbling: 60 + n * 5, pace: 62 + n * 4 });
    m.players = [me, runner];
    m.ownerImmune = 0.3;
    own(runner);
  },
  step(d) {
    const { match: m } = d;
    const [me, runner] = [mine(d), holder(d)];
    if (!runner || m.shot) return;
    const line = runner.pos.x + m.pitch.length / 2;
    // Tira cuando le sales encima o cuando ya no puede acercarse más. Si le tapas bien, el hueco que ve es pequeño.
    if (dist(me.pos, runner.pos) < d.cue || line < 7) {
      const shut = clamp(1 - (dist(me.pos, runner.pos) - 2) / 8, 0, 1);
      const free = Math.sign(-(me.pos.y - runner.pos.y * 0.5) || 1);
      shoot(m, runner, 0.34, free * (3.1 - shut * 1.7));
    }
  },
  judge(d, v) { return kept(d, v) ?? (d.timer > 9 ? true : null); },
};
/** Centros al área: hay que llegar antes que el delantero. */
const crosses = (clear: boolean): RoleScene => ({
  ...(clear ? {} : { gloves: true as const }), wait: 1.4,
  place(d, { m, me, rivals, n, L, spread, put, own }) {
    const side = n % 2 ? 1 : -1;
    const wide = Math.min(m.pitch.width / 2 - 3, 24);
    d.target = { x: -L + (clear ? 8 : 5) + rnd(m) * 4, y: spread(5) };
    if (clear) put(me, -L + 11, clamp(d.target.y - side * 5, -9, 9)); else { me.position = 'POR'; put(me, -L + 1.2, 0); }
    const winger = put(rivals[0]!, -L + 15 + rnd(m) * 6, side * wide, -side * Math.PI / 2);
    const nine = better(put(rivals[1]!, d.target.x + (clear ? 5.5 : 8) - Math.min(n, 4) * 0.5, d.target.y + spread(3), Math.PI), { finishing: 80, strength: 55 });
    m.players = [me, winger, nine];
    m.still = [winger.id, nine.id];
    m.ownerImmune = 99;
    own(winger);
  },
  step(d) {
    const { match: m } = d;
    if (d.cue || !holder(d) || d.timer < 0.35) return;
    d.cue = 1;
    sendCross(d, d.target!, clear ? 2 : 1.9, 1.7);
    // Sale la pelota y sale el delantero.
    m.still = m.still!.slice(0, 1);
  },
  judge(d, { m, me, owner, out }) {
    if (m.phase === 'gol' || (d.cue && owner && owner !== me)) return false;
    if (owner === me) return true;
    const touched = m.lastTouchId === me.id;
    if (touched && (out || dist(m.ball, { x: -m.pitch.length / 2, y: 0 }) > (clear ? 17 : 12))) return true;
    if (m.events.some((e) => e.type === 'parada')) return true;
    return out || d.loose > 4 ? touched : null;
  },
});
/** Sacar jugando: al compañero marcado, con gente encima. */
const goalKick: RoleScene = {
  gloves: true,
  place(d, { m, me, mates, rivals, n, L, spread, put, own }) {
    me.position = 'POR';
    put(me, -L + 7, 0);
    const spots: [number, number][] = [[-L + 19, -15], [-L + 19, 15], [-L + 33, -7], [-L + 34, 9]];
    const group = mates.slice(0, 4).map((p, i) => put(p, spots[i]![0] + spread(2), clamp(spots[i]![1], -m.pitch.width / 2 + 3, m.pitch.width / 2 - 3) + spread(1.5), Math.PI));
    const press = rivals.slice(0, n < 3 ? 1 : 2).map((p, i) => put(p, -L + 22, (i ? 1 : -1) * 4, Math.PI));
    m.players = [me, ...group, ...press];
    m.still = group.map((p) => p.id);
    d.targetId = group[Math.floor(rnd(m) * group.length)]!.id;
    m.ownerImmune = 1.6;
    own(me);
    me.hands = true;
  },
  judge(d, { me, owner, out }) { return owner && owner !== me ? owner.id === d.targetId : out || d.loose > 2.8 || d.timer > 7 ? false : null; },
};
/** Viene hacia tu área con el balón: hay que quitárselo. */
const tackles: RoleScene = {
  place(d, { m, me, rivals, n, L, spread, put, own }) {
    const y = spread(8);
    put(me, -L + 22, y * 0.5, 0);
    const runner = better(put(rivals[n % rivals.length]!, -L + 41, y, Math.PI), { dribbling: 15 + n * 8, pace: 25 + n * 7, strength: 35 });
    m.players = [me, runner];
    d.target = { x: -L + 9, y: 0 };
    own(runner);
  },
  judge(d, { m, me, owner, out }) {
    if (owner === me) return true;
    if (!owner && m.lastTouchId === me.id && d.loose > 0.8) return true;
    if (m.phase === 'gol' || out) return false;
    return m.ball.x < -m.pitch.length / 2 + 10 || d.timer > 11 ? false : null;
  },
};
/** Se la va a dar a uno de los dos: hay que leerlo y cortar. */
const reads: RoleScene = {
  wait: 1.6,
  place(d, { m, me, rivals, n, put, own, spread }) {
    put(me, -4, 0);
    const lane = Math.min(9, m.pitch.width / 2 - 5);
    const passer = put(rivals[0]!, 14, spread(3), Math.PI);
    const ends = [1, -1].map((k, i) => put(rivals[i + 1]!, -13, k * lane, 0));
    d.cue = sides(d);
    m.players = [me, passer, ...ends];
    m.still = [passer, ...ends].map((p) => p.id);
    m.ownerImmune = 99;
    own(passer);
    // Se perfila hacia donde la va a dar. Cuanto más avanzas, más tarda en enseñarlo.
    passer.facing = Math.PI + (n > 3 ? 0 : -d.cue * 0.45);
  },
  step(d) {
    const { match: m } = d;
    const from = holder(d);
    if (!from || d.timer < 0.9 || m.pass) return;
    const to = m.players.find((p) => p.side === from.side && p !== from && Math.sign(p.pos.y) === d.cue)!;
    from.think = 0;
    pass(m, from, to, 'raso');
    m.ownerImmune = 0;
  },
  judge(d, { m, me, owner, out }) {
    if (owner === me) return true;
    if (owner && m.lastPasser === null && d.timer > 1.1 && owner.pos.x < 0) return false;
    return out || d.loose > 2.2 ? m.lastTouchId === me.id : d.timer > 6 ? false : null;
  },
};
/** A la espalda de la defensa, cuando arranca. */
const through: RoleScene = {
  place(d, { m, me, mates, rivals, n, L, spread, put, own }) {
    put(me, 2, spread(5));
    const side = n % 2 ? 1 : -1;
    const runner = put(mates[0]!, 14, side * 8, 0);
    const line = rivals.slice(0, n < 2 ? 2 : 3).map((p, i) => put(p, 21, me.pos.y + (i - 1) * 7 + (n < 2 ? 3.5 : 0), Math.PI));
    m.players = [me, runner, ...line];
    m.still = [runner, ...line].map((p) => p.id);
    d.target = { x: Math.min(L - 12, 33), y: side * 7 };
    d.targetId = runner.id;
    d.cue = 0;
    own(me);
  },
  step(d) {
    const { match: m } = d;
    const p = m.players.find((x) => x.id === d.targetId)!;
    if (m.ballOwnerId === p.id) return;
    const run = (x: number, y: number) => { p.vel = { x, y }; p.facing = Math.atan2(y, x); };
    // Va y viene hasta que se la das: hay que esperar a que arranque.
    if (m.ballOwnerId === 'user') { run(4.6 * Math.sin(d.timer * 1.5), 0); return; }
    if (!d.cue) { d.cue = 1; m.still = [p.id]; }
    // Ya va: corre a por ella por delante, nunca vuelve a buscarla.
    const at = { x: Math.max(p.pos.x + 0.5, m.ball.x + m.ball.vx * 0.5), y: m.ball.y + m.ball.vy * 0.5 };
    const gap = Math.max(0.5, dist(p.pos, at));
    run((at.x - p.pos.x) / gap * 7.2, (at.y - p.pos.y) / gap * 7.2);
  },
  judge(d, { me, owner, out }) {
    if (owner && owner !== me) return owner.id === d.targetId && owner.pos.x > 20;
    return out || d.loose > 3.2 || d.timer > 9 ? false : null;
  },
};
/** Por la banda y al área. */
const wing: RoleScene = {
  place(d, { m, me, mates, rivals, n, L, spread, put, own }) {
    // Siempre por la banda de abajo: arriba el rótulo taparía al que centra.
    const side = 1;
    const wide = Math.min(m.pitch.width / 2 - 4, 30) - (n % 3) * 2;
    put(me, L - 30, side * wide, 0);
    const mate = better(put(mates[0]!, L - 9 + spread(2), -side * 2 + spread(3), side * Math.PI / 2), { finishing: 85 });
    const guard = put(rivals[0]!, L - 7, mate.pos.y + side * 3.2, side * Math.PI / 2);
    const chaser = put(rivals[1]!, L - 22, side * (wide - 7), Math.PI);
    m.players = [me, mate, guard, ...(n > 1 ? [chaser] : [])];
    m.still = [mate.id, guard.id];
    d.targetId = mate.id;
    own(me);
  },
  judge(d, { m, me, owner, out }) {
    if (m.phase === 'gol' || owner?.id === d.targetId || (m.lastTouchId === d.targetId && !owner)) return true;
    return out || (owner && owner !== me) || d.loose > 3 || d.timer > 12 ? false : null;
  },
};
/** Solo contra el portero. */
const finish: RoleScene = {
  place(d, { m, me, rivals, keeper, n, L, spread, put, own }) {
    put(me, L - 27, spread(9), 0);
    put(keeper, L - 1.2, 0, Math.PI);
    better(keeper, { goalkeeping: 30 + n * 7, pace: 45 });
    const chaser = put(rivals[0]!, L - 33, me.pos.y + spread(3), 0);
    m.players = [me, keeper, ...(n > 1 ? [chaser] : [])];
    own(me);
  },
  judge(d, { m, me, owner, out }) {
    if (m.phase === 'gol') return true;
    return out || (owner && owner !== me) || m.events.some((e) => e.type === 'parada') || d.loose > 2.6 || d.timer > 10 ? false : null;
  },
};
/** Desmarque y remate: te la ponen y hay que llegar. */
const heads: RoleScene = {
  wait: 1.6,
  place(d, { m, me, mates, rivals, keeper, n, L, spread, put, own }) {
    const side = n % 2 ? 1 : -1;
    const wide = Math.min(m.pitch.width / 2 - 3, 24);
    d.target = { x: L - 6 - rnd(m) * 4, y: spread(3.5) };
    put(me, L - 17, clamp(-side * 3 + spread(3), -10, 10), 0);
    const winger = put(mates[0]!, L - 13, side * wide, -side * Math.PI / 2);
    const guard = put(rivals[0]!, L - 13, me.pos.y + side * 4, Math.PI);
    put(keeper, L - 1, 0, Math.PI);
    better(keeper, { goalkeeping: 35 + n * 5, pace: 40 });
    m.players = [me, winger, keeper, ...(n > 4 ? [guard] : [])];
    m.still = [winger.id, keeper.id];
    m.ownerImmune = 99;
    own(winger);
  },
  step(d) {
    const { match: m } = d;
    if (!d.cue && holder(d) && d.timer > 0.4) { d.cue = 1; sendCross(d, d.target!, [2.1, 1, 0.3][d.results.length % 3]!, 1.55); }
    // El portero espera al remate: el centro es para ti.
    if (m.lastTouchId === 'user') { d.cue = 2; m.still = m.still!.slice(0, 1); }
  },
  judge(d, { m, me, owner, out }) {
    // Vale el gol y vale obligar al portero.
    if (m.phase === 'gol' || (d.cue === 2 && m.players.some((p) => p.position === 'POR' && p.id === m.lastTouchId))) return true;
    if (out || (d.cue && owner && owner !== me) || d.loose > 3.6) return false;
    return d.timer > 9 ? false : null;
  },
};

export const ROLE_SCENES = {
  paradas: shots, penales: spots, salidas: rush, aereos: crosses(false), saque: goalKick, robos: tackles, despejes: crosses(true), anticipar: reads, hueco: through, centros: wing, definicion: finish, remates: heads,
} satisfies Partial<Record<DrillType, RoleScene>>;
/** Los cuatro pasos de quien empieza bajo palos. */
const LESSONS = [shots, rush, crosses(false), goalKick];

export function roleDrill(d: Scene): RoleScene | undefined {
  return d.type === 'tutorial-portero' ? LESSONS[Math.min(d.results.length, LESSONS.length - 1)] : (ROLE_SCENES as Record<string, RoleScene>)[d.type];
}
