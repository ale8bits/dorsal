import type { Film } from '../app/films.ts';
import { BALANCE_CONFIG } from '../config/balance.ts';
import type { Scene } from '../render/scene.ts';
import type { MatchState, MatchVisuals } from '../types/index.ts';

const { fadeIn, fadeOut } = BALANCE_CONFIG.match.setPiece;

/** Pasa escenas una tras otra, cada una entre dos fundidos a negro. Mientras, el partido no avanza. */
export class Cinema {
  private queue: Film[] = [];
  private t = 0;
  /** Primer fotograma de una escena. */
  private fresh = true;
  private done: () => void = () => {};
  private readonly scene: Scene;
  private readonly whistle: () => void;
  constructor(scene: Scene, whistle: () => void = () => {}) { this.scene = scene; this.whistle = whistle; }

  get on(): boolean { return this.queue.length > 0; }
  /** Segundos que lleva la escena que se ve. */
  get seen(): number { return this.on ? this.t : 0; }
  play(films: Film[], done: () => void): void {
    if (!films.length) { done(); return; }
    this.queue = films;
    this.done = done;
    this.t = 0;
    this.title();
  }
  /** Salta la escena que se está viendo. */
  skip(): void { if (this.on) this.next(); }

  frame(m: MatchState, visuals: MatchVisuals, dt: number): void {
    const film = this.queue[0]!;
    const first = this.fresh;
    this.fresh = false;
    const before = this.t;
    this.t += dt;
    if (film.reveal !== undefined && before < film.reveal && this.t >= film.reveal) this.label(film, true);
    if (film.whistles?.some((w) => before < w && this.t >= w)) this.whistle();
    if (this.t >= film.seconds) { this.next(); return; }
    const shot = film.at(this.t);
    this.caption(shot.text ?? (film.reveal !== undefined && this.t < film.reveal ? film.before ?? '' : film.text));
    const { scene } = this;
    scene.zone = scene.offside = scene.nextId = scene.charge = null;
    scene.camera.focus = shot.focus;
    scene.offsideCall = shot.line ?? null;
    scene.acting = true;
    scene.fade = Math.max(1 - this.t / fadeIn, 1 - (film.seconds - this.t) / fadeOut, 0);
    const still: MatchState = { ...m, players: shot.players, phase: 'en-juego', setPiece: null, cornerAim: null, controlledPlayerId: null, secondPlayerId: null, passTarget: null, ballOwnerId: shot.owner ?? null, shot: null, pass: null, ball: shot.ball ?? { x: 0, y: 900, z: 0, vx: 0, vy: 0, vz: 0, curl: 0 } };
    // En el primer fotograma, aún en negro, la cámara salta a su sitio.
    scene.draw(still, visuals, dt, first ? 9 : dt);
  }

  private next(): void {
    this.queue.shift();
    this.t = 0;
    this.title();
    if (!this.on) { this.scene.acting = false; this.scene.camera.focus = this.scene.offsideCall = null; this.scene.fade = 1; this.done(); }
  }
  private caption(text: string): void {
    const el = document.getElementById('film')?.lastElementChild;
    if (el && el.textContent !== text) el.textContent = text;
  }
  private title(): void {
    const film = this.queue[0];
    this.fresh = true;
    document.querySelector('.match')?.classList.toggle('filming', film !== undefined);
    const el = document.getElementById('film');
    if (!el) return;
    el.innerHTML = '<b></b><span></span>';
    this.label(film, film?.reveal === undefined);
  }
  /** El rótulo. Mientras el árbitro decide, no adelanta nada: ni el título ni el color. */
  private label(film: Film | undefined, known: boolean): void {
    const el = document.getElementById('film');
    if (!el?.firstElementChild) return;
    el.className = known ? film?.tone ?? '' : '';
    el.firstElementChild.textContent = known ? film?.title ?? '' : '';
    el.lastElementChild!.textContent = (known ? film?.text : film?.before) ?? '';
  }
}
