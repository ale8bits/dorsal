import type { Game } from '../app/game.ts';
import { linkedShootout, penaltyArrow, shootoutView, type Shootout } from '../app/live.ts';
import { matchVisuals } from '../app/views.ts';
import { BALANCE_CONFIG } from '../config/balance.ts';
import type { Controls } from '../platform/browser.ts';
import type { Sound } from '../platform/sound.ts';
import type { MatchVisuals } from '../types/index.ts';
import { touchPads, showPower } from '../ui/hud.ts';
import { shootoutEnd, shootoutShell, updateShootout } from '../ui/shootout.ts';
import { cutFade, Stage, TICK } from './stage.ts';
import type { Lockstep } from './lockstep.ts';
import type { Room } from './net.ts';
import { hasGamepad, isTouch } from './touch.ts';

/** La tanda: la cámara se cierra sobre el portero y la grada se calla antes de cada tiro. */
export class LiveShootout extends Stage {
  private visuals!: MatchVisuals;
  private shown = '';
  private readonly game: Game;
  private readonly rival: Controls | null;
  private readonly net: Room | null;
  private sync: Lockstep | null = null;
  constructor(game: Game, controls: Controls, sound: Sound, rival: Controls | null = null, net: Room | null = null) { super(controls, sound); this.net = net; this.game = game; this.rival = this.guest = rival; if (rival) rival.enabled = true; }

  protected open(root: HTMLElement): boolean {
    const st = this.game.view();
    if (!st || !this.game.shootout) return false;
    const s = this.mine;
    this.sync = this.net?.begin({ step: (a, b) => this.game.tickShootout(a, b), save: () => '', load: () => {} }) ?? null;
    root.innerHTML = shootoutShell(shootoutView(st, s, this.net !== null), touchPads(this.rival !== null && isTouch() && !hasGamepad()));
    this.visuals = matchVisuals(st, s.match);
    return true;
  }
  private get mine(): Shootout { return linkedShootout(this.game.shootout!, this.net?.host ?? true); }
  protected override get held(): boolean { return this.sync?.ready === false; }
  protected paint(dt: number): void {
    if (!this.game.shootout) return;
    const s = this.mine;
    const side = s.turn === 'local' ? 1 : -1;
    this.scene.camera.focus = { x: side * (s.match.pitch.length / 2 - 6), y: 0, view: s.stage === 'vuelo' ? 23 : 26 };
    // Cada tiro abre ya encuadrado: el viaje de una portería a otra no se ve.
    if (s.stage === 'listo' && s.timer < 0.12) { const c = this.scene.camera; Object.assign(c, { x: c.focus!.x, y: -1.5, zoom: c.width / c.focus!.view }); }
    const { resultSeconds } = BALANCE_CONFIG.shootout;
    this.scene.fade = cutFade(s.stage, s.timer, resultSeconds);
    this.scene.cheer = s.stage === 'resultado' && s.kicks[s.turn].at(-1) ? 1 : 0.15;
    this.sound.excitement(s.stage === 'resultado' ? 0.8 : 0.12);
    this.scene.charge = this.controls.power;
    showPower(this.controls.power);
    if (this.rival) showPower(this.rival.power, '2');
    this.scene.draw(s.match, this.visuals, dt, dt);
  }
  step(): void {
    const s = this.game.shootout!;
    const st = this.game.view()!;
    const before = s.stage;
    const m = s.match;
    const mine = (this.net && !this.net.host ? m.secondPlayerId : m.controlledPlayerId) === s.takerId;
    const second = this.rival?.read(TICK, !mine && before === 'listo', mine, false);
    const input = this.controls.read(TICK, mine && before === 'listo', !mine, false);
    if (this.sync) this.sync.advance(input); else this.game.tickShootout(input, second);
    if (before === 'listo' && s.stage === 'vuelo') { const power = Math.min(1, Math.hypot(m.ball.vx, m.ball.vy) / 30); this.sound.shot(power); this.scene.impact(m, power); }
    this.scene.pointing = penaltyArrow(this.mine.match) ?? { x: 0, y: 0 };
    const v = shootoutView(st, this.mine, this.net !== null);
    if (v.key !== this.shown) { this.shown = v.key; updateShootout(v); }
    if (before === 'vuelo' && s.stage === 'resultado') {
      const goal = s.kicks[s.turn].at(-1)!;
      const good = goal === (s.turn === v.side);
      this.flash(goal ? '¡Gol!' : m.events.some((e) => e.type === 'parada') ? '¡Parado!' : '¡Fuera!', !good);
      if (goal) this.sound.goal(good); else this.sound.gasp();
    }
    if (s.stage === 'fin') this.close(shootoutEnd(v));
  }
}
