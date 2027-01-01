import { BALANCE_CONFIG } from '../../config/balance.ts';
import type { MatchPlayer, MatchState, Vec2 } from '../../types/index.ts';
import { dirOf, dist, isKeeper, laneRisk, topSpeed } from './geometry.ts';

const M = BALANCE_CONFIG.match;
/** Pase al hueco de la máquina: metros por delante que prueba, con qué velocidad puede llegar el balón, lo que tarda en arrancar quien lo recibe (más si es una persona), qué parte de su carrera se le supone, ventaja sobre el primer rival y metros que deja hasta la raya. */
const T = { ahead: [3, 5, 7, 9, 12, 15], arrive: [6, 7.5, 9, 10.5, 12], start: 0.15, human: 0.4, stride: 0.88, edge: 0.1, line: 4, lane: 0.65, /** A una persona le llega más viva y con más ventaja. */ brisk: 9, spare: 0.3, firm: [13, 15, 17.5, 20] } as const;

export interface Meeting { at: Vec2; /** Velocidad con la que llega el balón. */ arrive: number }

/** Dónde se encuentran el balón y quien corre: un punto al que llega él antes que nadie y a la vez que el pase. `null`: no hay hueco, mejor al pie. */
export function meeting(s: MatchState, p: MatchPlayer, to: MatchPlayer): Meeting | null {
  const d = dirOf(p.side);
  const decel = M.surfaces[s.pitch.surface].rollDecel;
  const pace = Math.hypot(to.vel.x, to.vel.y);
  // Hacia donde ya corre, con tendencia a la portería.
  const way = pace > 1.5 ? { x: to.vel.x / pace + d * 0.5, y: to.vel.y / pace } : { x: d, y: 0 };
  const size = Math.hypot(way.x, way.y) || 1;
  const run = topSpeed(to) * T.stride;
  const me = to.id === s.userId;
  const late = me ? T.human : T.start;
  const rivals = s.players.filter((o) => o.side !== p.side && !o.sentOff);
  let best: Meeting | null = null;
  let most = -Infinity;
  for (const far of T.ahead) {
    const at = { x: to.pos.x + way.x / size * far, y: to.pos.y + way.y / size * far };
    if (Math.abs(at.x) > s.pitch.length / 2 - T.line || Math.abs(at.y) > s.pitch.width / 2 - T.line / 2) break;
    const mine = late * (1 - Math.min(1, pace / run)) + late * 0.3 + far / run;
    const theirs = Math.min(...rivals.map((o) => dist(o.pos, at) / topSpeed(o) + (isKeeper(o) ? 0.15 : M.pass.readSeconds * 0.8)));
    if (mine + (me ? T.spare : T.edge) > theirs || laneRisk(s, p.side, p.pos, at) > T.lane) continue;
    const gap = dist(p.pos, at);
    for (const arrive of T.arrive) {
      if (me && arrive < T.brisk) continue;
      const time = (Math.sqrt(arrive * arrive + 2 * decel * gap) - arrive) / decel;
      // Antes de tiempo se le va; muy tarde tiene que pararse a esperarlo.
      const off = time - mine;
      if (off < -0.15 || time > theirs) continue;
      const worth = far * 0.12 - Math.abs(off) * 1.5 + (theirs - mine) * 0.4;
      if (worth > most) { most = worth; best = { at, arrive }; }
    }
  }
  return best;
}

/** Pase al pie que nadie corta: la velocidad más suave con la que el balón pasa antes que cualquier rival. `null`: se lo quitan siempre. */
export function firm(s: MatchState, p: MatchPlayer, to: MatchPlayer): number | null {
  const gap = dist(p.pos, to.pos);
  const decel = M.surfaces[s.pitch.surface].rollDecel;
  const rivals = s.players.filter((o) => o.side !== p.side && !o.sentOff && dist(o.pos, p.pos) < gap + 12);
  for (const arrive of T.firm) {
    const out = Math.sqrt(arrive * arrive + 2 * decel * gap);
    const beaten = rivals.some((o) => {
      for (let k = 0.2; k <= 1; k += 0.2) {
        const at = { x: p.pos.x + (to.pos.x - p.pos.x) * k, y: p.pos.y + (to.pos.y - p.pos.y) * k };
        const ball = (out - Math.sqrt(Math.max(0, out * out - 2 * decel * gap * k))) / decel;
        // Al final del camino tú también estás ahí: solo te la quita quien ya está encima.
        const reach = k > 0.9 ? 0.4 : 1;
        if (Math.max(0, dist(o.pos, at) - reach) / topSpeed(o) + M.pass.readSeconds * 0.5 < ball) return true;
      }
      return false;
    });
    if (!beaten) return arrive;
  }
  return null;
}
