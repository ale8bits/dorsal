import type { MatchEvent, MatchState, Vec2 } from '../types/index.ts';
import { act, along, find, official, smooth, type Film } from './films.ts';

/** La riña: se encaran, llegan los demás, hay empujones y el árbitro los separa. */
export function brawlFilm(m: MatchState, e: MatchEvent): Film | null {
  const by = find(m, e.playerId), on = find(m, e.against);
  if (!by || !on) return null;
  const others = (e.others ?? []).map((id) => find(m, id)).filter((p) => p !== undefined);
  const spot = m.setPiece?.at ?? m.ball;
  const at: Vec2 = { x: Math.max(-m.pitch.length / 2 + 10, Math.min(m.pitch.length / 2 - 10, spot.x)), y: Math.max(-m.pitch.width / 2 + 7, Math.min(m.pitch.width / 2 - 6, spot.y)) };
  const seconds = 6.2;
  const apart = 4.5;
  return {
    seconds, tone: 'roja', title: '¡SALTAN CHISPAS!', text: `${by.name} y ${on.name} se encaran · ${e.minute}'`,
    at: (t) => {
      // Empujones: uno avanza y el otro cede, por turnos.
      const shove = t > 1.1 && t < apart ? Math.sin((t - 1.1) * 5.2) : 0;
      const away = smooth((t - apart) / 1.1);
      const near = 2.4 - smooth(t / 0.8) * 1.65;
      const still = { x: 0, y: 0 };
      const fight = (turn: number) => (t < 1.1 ? 'encara' as const : t < apart ? (shove * turn > 0.15 ? 'empuja' as const : 'encara' as const) : 'agradece' as const);
      const left = { x: at.x - near + shove * 0.35 - away * 2.2, y: at.y };
      const right = { x: at.x + near + shove * 0.35 + away * 2.2, y: at.y };
      const crowd = others.map((p, i) => {
        const side = p.side === by.side ? -1 : 1;
        const row = i % 2 ? 1 : -1;
        const run = along([{ x: at.x + side * 9, y: at.y + row * 3 }, { x: at.x + side * (1.9 + (i % 2) * 0.5), y: at.y + row * 1.15 }], (t - 0.5 - i * 0.15) * 6, 6);
        const pushing = Math.sin(t * 5 + i * 1.7) > 0;
        const pos = run.done ? { x: run.pos.x + side * away * 2 - side * (t < apart && pushing ? 0.3 : 0), y: run.pos.y } : run.pos;
        return act(p, pos, run.done ? still : run.vel, run.done ? { facing: side < 0 ? 0.25 : Math.PI - 0.25, gesture: t > apart ? 'agradece' : i % 2 ? 'sujeta' : pushing ? 'empuja' : 'encara' } : {});
      });
      // El árbitro llega corriendo y se mete en medio.
      const ref = along([{ x: at.x - 1, y: at.y - 9 }, { x: at.x, y: at.y - 0.35 }], (t - 2.6) * 6, 6);
      return {
        focus: { x: at.x + Math.sin(t * 31) * 0.04 * Math.abs(shove), y: at.y - 0.6, view: 16 - smooth(t / 1.4) * 5 },
        players: [
          act(by, left, still, { facing: 0.15, gesture: fight(1) }), act(on, right, still, { facing: Math.PI - 0.15, gesture: fight(-1) }), ...crowd,
          ...(t > 2.6 ? [act(official(m, m.referee?.who), ref.pos, ref.vel, ref.done ? { facing: 0.4, gesture: 'sujeta' } : {})] : []),
        ],
      };
    },
  };
}
