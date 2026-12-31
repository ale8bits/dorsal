import { restartSpot } from '../app/live.ts';
import { BALANCE_CONFIG } from '../config/balance.ts';
import type { Scene } from '../render/scene.ts';
import type { MatchState } from '../types/index.ts';

const GOAL = BALANCE_CONFIG.match.goalSeconds;
type Spot = { x: number; y: number } | null;

/** Decide qué enseña la cámara y cómo está la grada. Devuelve el saque pendiente que se está viendo. */
export function direct(scene: Scene, m: MatchState, dt: number, seen: Spot): Spot {
  const cam = scene.camera;
  const minute = (m.half - 1) * 45 + m.clock / m.halfSeconds * 45;
  const close = Math.abs(m.teams.local.goals - m.teams.visitante.goals) <= 1;
  const target = m.phase !== 'final' && minute > 78 && close ? Math.min(1, 0.55 + (minute - 78) / 24) : 0;
  cam.tension += (target - cam.tension) * Math.min(1, dt * 1.5);
  const goal = m.phase === 'gol' ? m.events.findLast((e) => e.type === 'gol') : undefined;
  const star = goal && m.players.find((p) => p.id === goal.playerId);
  // Falta o penalti a puerta: se ven el balón, la barrera y la portería.
  const aim = m.forcedKick === 'tiro' && (m.phase === 'en-juego' || m.staged) ? m.players.find((p) => p.id === m.ballOwnerId) : undefined;
  // Primero se ve la red; medio segundo después, al goleador.
  cam.focus = goal ? (star && star.side === goal.side && m.phaseTimer < GOAL - 0.7 ? { x: star.pos.x, y: star.pos.y, view: 24 } : { x: m.ball.x * 0.93, y: m.ball.y, view: 30 }) : aim ? { x: (aim.pos.x + Math.sign(aim.side === 'local' ? 1 : -1) * m.pitch.length / 2) / 2, y: aim.pos.y * 0.45, view: 36 } : null;
  const spot = restartSpot(m, seen);
  if (spot && !goal) cam.focus = restartView(m, spot, cam.focus);
  // Quien acaba de fallar una clara: se le ve la cara antes de sacar.
  const sorry = m.phase === 'balon-parado' && !m.staged && m.rueId ? m.players.find((p) => p.id === m.rueId) : undefined;
  if (sorry) cam.focus = { x: sorry.pos.x, y: sorry.pos.y - 0.6, view: 15 };
  // El penalti se ve entero: carrera, estirada y dónde acaba.
  if (m.penalty && m.phase === 'en-juego' && (m.penalty.stage !== 'tirado' || m.penalty.timer < 1.1)) cam.focus = { x: Math.sign(m.penalty.spot.x) * (m.pitch.length / 2 - 7), y: 0, view: 30 };
  const near = Math.abs(m.ball.x) > m.pitch.length / 2 - 18;
  scene.cheer = goal ? (goal.side === 'local' ? 1 : 0.2) : near ? 0.35 : cam.tension * 0.5;
  return spot;
}

/** Tras el negro, primer plano del balón; cuando ya se puede jugar, el plano se abre y enseña a quién dársela. */
function restartView(m: MatchState, at: { x: number; y: number }, aim: Scene['camera']['focus']): Scene['camera']['focus'] {
  const street = m.pitch.boundary === 'muros';
  if (m.phase !== 'en-juego') return { x: at.x * 0.97, y: at.y * 0.94, view: street ? 24 : 30 };
  if (aim) return aim;
  if (m.forcedKick === 'centro') return { x: Math.sign(at.x) * (m.pitch.length / 2 - 8), y: at.y * 0.5 + (m.cornerAim?.y ?? 0) * 0.2, view: 72 };
  return { x: at.x * 0.94, y: at.y * 0.8, view: street ? 38 : 52 };
}
