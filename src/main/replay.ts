import { capture, replayState, type Frame } from '../app/live.ts';
import { BALANCE_CONFIG } from '../config/balance.ts';
import type { Scene } from '../render/scene.ts';
import type { MatchState, MatchVisuals } from '../types/index.ts';
import { showBanner } from '../ui/hud.ts';
import { isTouch } from './touch.ts';

const SECONDS = 4;
/** Lo que se graba después de que entre el balón. */
export const REPLAY_TAIL = 0.8;
const { fadeOut } = BALANCE_CONFIG.match.setPiece;

/** La repetición del gol: graba los últimos segundos y los vuelve a pasar despacio. Se salta tocando en cualquier sitio. */
export class Replay {
  frames: Frame[] = [];
  private at = -1;
  /** Segundos que lleva en pantalla. */
  private shown = 0;
  get on(): boolean { return this.at >= 0; }
  record(m: MatchState): void { this.frames.push(capture(m)); if (this.frames.length > SECONDS * 30) this.frames.shift(); }
  start(): void {
    if (this.frames.length <= 40) return;
    this.at = this.shown = 0;
    document.querySelector('.match')?.classList.add('replaying');
    showBanner('REPETICIÓN', isTouch() ? 'Toca la pantalla para saltar' : 'Haz clic o pulsa Espacio para saltar', true);
  }
  /** Al soltar el botón del gol no se salta sin querer. */
  skip(): boolean { if (!this.on || this.shown < 0.5) return false; this.stop(); return true; }
  stop(): void {
    this.at = -1; this.frames = [];
    document.querySelector('.match')?.classList.remove('replaying');
    const el = document.getElementById('banner');
    if (el) el.className = '';
  }
  /** Dibuja el siguiente fotograma; devuelve si ya ha terminado. */
  draw(scene: Scene, m: MatchState, visuals: MatchVisuals, dt: number): boolean {
    // A media velocidad, y casi parada cuando el balón llega a puerta.
    const strike = this.frames.length - (REPLAY_TAIL + 0.5) * 30;
    const speed = this.at > strike ? 0.28 : 0.6;
    this.at += dt * 30 * speed; this.shown += dt;
    const f = this.frames[Math.floor(this.at)];
    if (!f) { this.stop(); return true; }
    scene.zone = scene.offside = scene.nextId = scene.charge = null;
    scene.camera.focus = { x: f.ball.x, y: f.ball.y, view: 27 };
    // El final se va a negro, y se abre con el balón en el centro.
    scene.fade = Math.max(0, 1 - (this.frames.length - this.at) / (30 * speed) / fadeOut);
    scene.draw(replayState(m, f), visuals, dt * speed, dt);
    return false;
  }
}
