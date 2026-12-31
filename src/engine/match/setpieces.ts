import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { clamp } from '../core/math.ts';
import { homePosition } from './ai.ts';
import { autoSwitch, isHuman } from './duel.ts';
import { beginPenalty } from './penalty.ts';
import { dirOf, dist, goalOf, has, isKeeper } from './geometry.ts';

const M = BALANCE_CONFIG.match;
type SetPiece = NonNullable<MatchState['setPiece']>;
/** Distancia a la línea de fondo que se ataca y lado: positivo es el del balón. */
type Spot = readonly [fromLine: number, side: number];

const ATTACK_BOX: readonly Spot[] = [[6, -3], [5.5, 3.5], [9, 0.5], [11.5, -6], [12, 5.5]];
const DEFEND_BOX: readonly Spot[] = [[1.2, 3.4], [4.5, -4], [4, 0.5], [4.5, 4.5], [7.5, -1.5], [8, 2.5], [10.5, -5], [11, 5], [18, 1]];

function chooseTaker(s: MatchState, sp: SetPiece, team: MatchPlayer[], shootable: boolean): MatchPlayer | undefined {
  if (sp.type === 'puerta') return team.find(isKeeper) ?? team[0];
  const field = team.filter((p) => !isKeeper(p));
  if (!shootable) return [...field].sort((a, b) => dist(a.pos, sp.at) - dist(b.pos, sp.at))[0] ?? team[0];
  const best = [...field].sort((a, b) => b.skill.setPieces - a.skill.setPieces)[0];
  const asked = field.find((p) => p.id === s.teams[p.side].takers?.[sp.type === 'penalti' ? 'penalty' : 'freeKick']);
  if (asked) return asked;
  // Si eres de los buenos a balón parado, la pelota es tuya.
  const user = field.find((p) => p.id === s.userId);
  return (user && best && (has(s, user, 'lanzador') || user.skill.setPieces >= best.skill.setPieces - 8) ? user : best) ?? team[0];
}

/** Cuatro rivales tapan el palo cercano. */
function buildWall(s: MatchState, sp: SetPiece, foes: MatchPlayer[]): MatchPlayer[] {
  const goal = goalOf(s, sp.side);
  const a = Math.atan2(goal.y - sp.at.y, goal.x - sp.at.x);
  // Los delanteros no: alguien tiene que poder salir a la contra.
  const wall = [...foes].sort((x, y) => Math.abs(x.slot.x) - Math.abs(y.slot.x)).slice(0, M.wall.size);
  const reach = Math.min(M.wall.distance, dist(sp.at, goal) - 5);
  wall.forEach((p, i) => {
    const off = (i - (wall.length - 1) / 2) * 0.8 + Math.sign(sp.at.y || 1) * Math.sign(goal.x) * 1.4;
    p.pos = { x: sp.at.x + Math.cos(a) * reach - Math.sin(a) * off, y: sp.at.y + Math.sin(a) * reach + Math.cos(a) * off };
    p.action = 'barrera';
    p.actionLock = M.wall.seconds;
  });
  s.wall = wall.map((p) => p.id);
  return wall;
}

/**
 * Coloca a los dos equipos para la jugada, de golpe: en pantalla ocurre con el fundido en negro.
 * El saque no se juega hasta `resumeSetPiece`.
 */
export function arrangeSetPiece(s: MatchState): void {
  const sp = s.setPiece!;
  const { length: L, width: W, boundary } = s.pitch;
  const d = dirOf(sp.side);
  const goal = goalOf(s, sp.side);
  const near = Math.sign(sp.at.y || 1);
  const official = boundary === 'lineas';
  const shootable = sp.type === 'penalti' || (sp.type === 'falta' && dist(sp.at, goal) < 27);
  const team = s.players.filter((p) => p.side === sp.side && !p.sentOff);
  const taker = chooseTaker(s, sp, team, shootable);
  s.staged = true;
  if (!taker) return;
  const mates = team.filter((p) => p !== taker && !isKeeper(p));
  const foes = s.players.filter((p) => p.side !== sp.side && !p.sentOff && !isKeeper(p));

  s.ballOwnerId = null;
  for (const p of s.players) {
    Object.assign(p, { vel: { x: 0, y: 0 }, action: 'libre', actionLock: 0, touchLock: 0, think: 0.3, hands: false, mood: null });
    // De partida, el dibujo de cada equipo con el balón en ese punto.
    if (!isKeeper(p)) p.pos = homePosition(s, p, p.side === sp.side);
    else p.pos = p.side === sp.side ? { x: -d * (L / 2 - (official ? 9 : 3)), y: sp.at.y * 0.1 } : { x: d * (L / 2 - 1), y: shootable && sp.type !== 'penalti' ? -near * 0.9 : 0 };
  }
  const spot = ([fromLine, side]: Spot): Vec2 => ({ x: d * (L / 2 - fromLine), y: near * side });
  const send = (list: MatchPlayer[], spots: readonly Spot[]) => spots.forEach((at, i) => { if (list[i]) list[i]!.pos = spot(at); });
  const aerial = [...mates].sort((a, b) => b.skill.strength + b.skill.finishing + b.slot.x * 12 - (a.skill.strength + a.skill.finishing + a.slot.x * 12));
  const deep = [...foes].sort((a, b) => a.slot.x - b.slot.x);

  if (sp.type === 'corner') {
    // Remate, un apoyo en corto, dos al rechace y uno guardando la espalda.
    send(aerial, [...ATTACK_BOX, [8, W / 2 - 8], [20, 3], [22, -9], [L / 2 + 6, 0]]);
    send(deep, DEFEND_BOX);
  } else if (sp.type === 'penalti') {
    // Fuera del área, detrás del balón y a la distancia reglamentaria.
    const mark = L / 2 - sp.at.x * d;
    const edge = (y: number): Spot => [Math.max(official ? 17.5 : 7.5, mark + Math.sqrt(Math.max(0, 9.6 ** 2 - y * y))), y];
    send(aerial, [-5, 4, -12, 11].map(edge));
    send(deep, [-8, 0, 7.5, -15, 14].map(edge));
  } else if (sp.type === 'banda') {
    const by = (list: MatchPlayer[]) => [...list].sort((a, b) => dist(a.pos, sp.at) - dist(b.pos, sp.at));
    const close: Vec2[] = [{ x: sp.at.x + d * 9, y: sp.at.y - near * 4 }, { x: sp.at.x - d * 7, y: sp.at.y - near * 6 }, { x: sp.at.x + d * 2, y: sp.at.y - near * 11 }];
    by(mates).slice(0, 3).forEach((p, i) => { p.pos = { ...close[i]! }; });
    // Cada apoyo, con su marca por el lado de la portería.
    by(foes).slice(0, 3).forEach((p, i) => { p.pos = { x: close[i]!.x + d * 2.2, y: close[i]!.y - near * 0.8 }; });
  } else if (sp.type === 'puerta') {
    const backs = [...mates].sort((a, b) => a.slot.x - b.slot.x || Math.abs(a.slot.y) - Math.abs(b.slot.y)).slice(0, 2).sort((a, b) => a.slot.y - b.slot.y);
    // Abiertos a los lados del área: dentro solo se queda quien saca.
    backs.forEach((p, i) => { p.pos = { x: -d * (L / 2 - (official ? 10 : 6)), y: (i ? 1 : -1) * d * (official ? 24 : W * 0.2) }; });
    const free = official ? 19 : 10;
    for (const p of foes) if (L / 2 + p.pos.x * d < free) p.pos.x = -d * (L / 2 - free);
  } else if (official && L / 2 - sp.at.x * d < 36) {
    // Falta cerca del área: barrera si se puede tirar, y la línea de los que rematan con sus marcas.
    const wall = shootable ? buildWall(s, sp, foes) : [];
    const depth = clamp(L / 2 - sp.at.x * d - 5, 7, 13);
    const line = shootable ? [-6, -9.5, -13, 12, 16] : [-7, -3, 1, 5, 9];
    send(aerial, [...line.map((y): Spot => [depth, y]), [L / 2 - sp.at.x * d + 1, sp.at.y * near - 3], [24, -11]]);
    send(deep.filter((p) => !wall.includes(p)), line.map((y): Spot => [depth - 1.2, y + 0.9]));
  }

  // Distancia reglamentaria de los rivales, sin salirse del campo.
  const gap = sp.type === 'banda' ? 4 : official ? M.wall.distance : 6;
  for (const p of s.players) {
    const far = dist(p.pos, sp.at);
    if (p.side !== sp.side && !isKeeper(p) && !s.wall?.includes(p.id) && far < gap) {
      const a = far > 0.1 ? Math.atan2(p.pos.y - sp.at.y, p.pos.x - sp.at.x) : Math.atan2(-near, d);
      p.pos = { x: sp.at.x + Math.cos(a) * gap, y: sp.at.y + Math.sin(a) * gap };
      if (Math.abs(p.pos.y) > W / 2 - 0.5) p.pos.y = sp.at.y - near * gap * 0.9;
    }
    p.pos = { x: clamp(p.pos.x, -L / 2 + 0.4, L / 2 - 0.4), y: clamp(p.pos.y, -W / 2 + 0.5, W / 2 - 0.5) };
    p.facing = Math.atan2(sp.at.y - p.pos.y, sp.at.x - p.pos.x);
  }

  // El que saca mira hacia donde va la jugada.
  taker.facing = sp.type === 'banda' ? Math.atan2(-near, d * 0.7) : sp.type === 'corner' || shootable ? Math.atan2(goal.y - sp.at.y, goal.x - d * (sp.type === 'corner' ? 9 : 0) - sp.at.x) : d === 1 ? 0 : Math.PI;
  taker.pos = { x: sp.at.x - Math.cos(taker.facing) * 0.5, y: sp.at.y - Math.sin(taker.facing) * 0.5 };
  // El saque de banda, con las dos manos por encima de la cabeza.
  taker.mood = sp.type === 'banda' && official ? { kind: 'banda', left: 60 } : null;
  s.ballOwnerId = s.lastTouchId = taker.id;
  Object.assign(s.ball, { x: sp.at.x, y: sp.at.y, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 });
  s.restart = sp.type === 'banda' || sp.type === 'corner' || sp.type === 'puerta';
  s.forcedKick = sp.type === 'corner' ? 'centro' : shootable ? 'tiro' : null;
  // Una persona elige a dónde va el córner; de partida, al corazón del área.
  s.cornerAim = sp.type === 'corner' && isHuman(s, taker) ? { x: d * (L / 2 - M.corner.start), y: near * 2 } : null;
  s.takerId = taker.id;
  s.barredId = null;
  s.goalKick = sp.type === 'puerta' && official ? sp.side : null;
  if (s.goalKick) for (const p of s.players) if (p !== taker) leaveBox(s, p);
  autoSwitch(s);
  s.penalty = null;
  if (sp.type === 'penalti') beginPenalty(s, taker);
}

/** Saque de meta: nadie pisa el área hasta que sale el balón. */
export function leaveBox(s: MatchState, p: MatchPlayer): void {
  if (!s.goalKick) return;
  const { depth, half } = M.box;
  const d = dirOf(s.goalKick);
  const deep = s.pitch.length / 2 + p.pos.x * d;
  if (deep >= depth || Math.abs(p.pos.y) >= half) return;
  if (depth - deep < half - Math.abs(p.pos.y)) p.pos.x = -d * (s.pitch.length / 2 - depth);
  else p.pos.y = Math.sign(p.pos.y || 1) * half;
}

/** Pita el árbitro: se juega. */
export function resumeSetPiece(s: MatchState): void {
  if (!s.staged) arrangeSetPiece(s);
  const taker = s.players.find((p) => p.id === s.ballOwnerId);
  const human = taker !== undefined && isHuman(s, taker);
  if (taker) taker.think = 0.45;
  s.ownerImmune = human ? (s.cornerAim || s.goalKick ? M.corner.seconds : M.wall.seconds) : 1.6;
  s.phase = 'en-juego';
  s.setPiece = null;
  s.staged = false;
}
