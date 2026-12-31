import type { Game } from '../app/game.ts';
import { drillView } from '../app/story.ts';
import { GROUNDS, isYouth, matchVisuals } from '../app/views.ts';
import { BALANCE_CONFIG } from '../config/balance.ts';
import type { Controls } from '../platform/browser.ts';
import type { Sound } from '../platform/sound.ts';
import type { MatchVisuals } from '../types/index.ts';
import { drillEnd, drillShell, updateDrill } from '../ui/activity.ts';
import { padLabels, touchPads, showPower } from '../ui/hud.ts';
import { cutFade, Stage, TICK } from './stage.ts';

/** Un ejercicio: mismo motor y mismos controles que el partido. */
export class LiveDrill extends Stage {
  private visuals!: MatchVisuals;
  private shown = '';
  private readonly game: Game;
  constructor(game: Game, controls: Controls, sound: Sound) { super(controls, sound); this.game = game; }

  protected open(root: HTMLElement): boolean {
    const { state, drill } = this.game;
    if (!state || !drill) return false;
    root.innerHTML = drillShell(drillView(drill), touchPads());
    const street = drill.type === 'tutorial';
    this.visuals = { ...matchVisuals(state, drill.match), stadium: street ? 'barrio' : 'modesto', light: street ? 'tarde' : 'dia', weather: 'seco' };
    delete this.visuals.ground;
    // De juvenil, cada ejercicio cae en un campo pequeño distinto y va rotando por semanas.
    if (!street && isYouth(state)) {
      const turn = ['circuito', 'regates', 'pases', 'faltas', 'paradas'].indexOf(drill.type) + state.season.cursor;
      this.visuals.ground = GROUNDS[turn % GROUNDS.length]!;
      this.visuals.light = turn % 3 ? 'dia' : 'tarde';
    }
    return true;
  }
  protected paint(dt: number): void {
    const { drill } = this.game;
    if (!drill) return;
    const m = drill.match;
    const me = m.players.find((p) => p.id === 'user')!;
    const mate = m.players.find((p) => p.id === drill.targetId);
    this.scene.zone = drill.target ?? (mate ? mate.pos : null);
    const goal = m.pitch.length / 2;
    this.scene.camera.focus = drill.type === 'faltas' ? { x: (me.pos.x + goal) / 2 - 1, y: me.pos.y * 0.45, view: 34 } : drill.type === 'paradas' ? { x: -goal + 10, y: 0, view: 32 }
      : drill.type === 'circuito' ? { x: me.pos.x * 0.6, y: me.pos.y * 0.5, view: 50 } : drill.type === 'regates' ? { x: me.pos.x + 11, y: me.pos.y * 0.7, view: 56 } : null;
    this.scene.fade = drill.type === 'faltas' ? cutFade(drill.stage, drill.timer, BALANCE_CONFIG.drills.resultSeconds) : 0;
    this.scene.charge = this.controls.power;
    showPower(this.controls.power);
    this.scene.draw(m, this.visuals, dt, dt);
  }
  step(): void {
    const d = this.game.drill!;
    const m = d.match;
    const before = m.ballOwnerId;
    const done = d.results.length;
    const owner = m.players.find((p) => p.id === before);
    const input = this.controls.read(TICK, before === 'user', owner?.side === 'visitante', !owner && m.pass?.toId === 'user');
    this.scene.pointing = input.move;
    this.game.tickDrill(input);
    if (before && !m.ballOwnerId) { const power = Math.min(1, Math.hypot(m.ball.vx, m.ball.vy) / 30); if (m.shot) this.sound.shot(power); else this.sound.pass(power); this.scene.impact(m, power * 0.6); }
    padLabels(before === 'user' ? 'mio' : owner?.side === 'visitante' ? 'rival' : 'nadie');
    const view = drillView(d);
    const key = `${d.results.length}${d.stage}${view.goal}`;
    if (key !== this.shown) { this.shown = key; updateDrill(view); }
    if (d.results.length > done) {
      const ok = d.results.at(-1)!;
      this.flash(ok ? '¡Bien!' : 'Fallo', !ok);
      const me = m.players.find((p) => p.id === 'user')!;
      if (ok) { this.sound.swerve(); this.scene.clash(me.pos.x, me.pos.y, 0.4, '#c8f04b', 2); } else this.sound.tackle();
    }
    if (d.stage === 'fin') this.close(drillEnd(view));
  }
}
