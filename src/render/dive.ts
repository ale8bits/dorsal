import type { MatchPlayer } from '../types/index.ts';
import type { Camera } from './camera.ts';
import type { Pose } from './player.ts';

/** Metros de los pies a la coronilla y lo que se vence hacia fuera, para que tendido no parezca de pie visto de lado. */
const BODY = 2.2;
const OUT = [0.8, 0.62] as const;
/** Segundos que tarda en volcarse al saltar y en incorporarse. */
const TIP = 0.16;
const RISE = 0.3;

/** Portero lanzado: el muñeco se tiende sobre el césped hacia su lado, en la perspectiva de la cámara. */
export function lean(cam: Camera, p: MatchPlayer, d: NonNullable<MatchPlayer['dive']>): NonNullable<Pose['lean']> {
  const flat = Math.max(0, Math.min(1, d.t / TIP, p.actionLock / RISE));
  const tip = flat * Math.PI / 2 * (d.t < d.air ? 0.92 : 1);
  const out = Math.cos(p.facing) < 0 ? -1 : 1;
  const foot = cam.project(p.pos.x, p.pos.y);
  const side = Math.sin(tip) * BODY;
  const away = OUT[d.side < 0 ? 0 : 1];
  const head = cam.project(p.pos.x + out * side * away, p.pos.y + d.side * side * Math.sqrt(1 - away * away), Math.cos(tip) * BODY);
  const [x, y] = [head.x - foot.x, head.y - foot.y];
  const height = d.t < d.air ? d.lift * Math.sin(Math.PI * d.t / d.air) : 0;
  return {
    angle: Math.atan2(x, -y), long: Math.max(0.78, Math.min(1, Math.hypot(x, y) / (BODY * cam.scaleAt(p.pos.y)))),
    up: height / 0.118 + flat * 1.6,
  };
}
