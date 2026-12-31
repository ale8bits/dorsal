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

/** Los que se siguen con la cámara entre tú y el balón. */
const SIDES = ['salidas', 'aereos', 'robos', 'despejes', 'anticipar', 'remates'] as const;
/** Un ejercicio: mismo motor y mismos controles que el partido. */
export class LiveDrill extends Stage {
  private visuals!: MatchVisuals;
  private shown = '';
  private framed = false;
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
      const turn = drill.type.length + state.season.cursor;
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
    const [mid, wide] = [(me.pos.x + m.ball.x) / 2, Math.max(44, Math.abs(me.pos.x - m.ball.x) + 26, (Math.abs(me.pos.y - m.ball.y) + 14) * 1.7)];
    const kind = drill.type === 'tutorial-portero' ? (['paradas', 'salidas', 'aereos', 'saque'] as const)[Math.min(3, drill.results.length - (drill.stage === 'resultado' ? 1 : 0))]! : drill.type;
    this.scene.camera.focus = kind === 'paradas' || kind === 'penales' ? { x: -goal + 10, y: 0, view: 32 } : kind === 'saque' ? { x: -goal + 21, y: 0, view: 58 }
      : kind === 'definicion' || kind === 'centros' ? { x: Math.min(goal - 13, me.pos.x + 13), y: me.pos.y * (kind === 'centros' ? 0.52 : 0.7), view: kind === 'centros' ? 74 : 50 }
      : kind === 'hueco' && mate ? { x: (me.pos.x + mate.pos.x) / 2 + 7, y: (me.pos.y + mate.pos.y) / 2, view: Math.max(56, Math.abs(mate.pos.x - me.pos.x) + 38) }
      : (SIDES as readonly string[]).includes(kind) ? { x: Math.max(-goal + 14, Math.min(goal - 14, mid)), y: (me.pos.y + m.ball.y) / 2, view: Math.min(70, wide) }
      : drill.type === 'faltas' ? { x: (me.pos.x + goal) / 2 - 1, y: me.pos.y * 0.45, view: 34 }      : drill.type === 'circuito' ? { x: me.pos.x * 0.6, y: me.pos.y * 0.5, view: 50 } : drill.type === 'regates' ? { x: me.pos.x + 11, y: me.pos.y * 0.7, view: 56 } : null;
    // El primer fotograma ya sale encuadrado: nadie espera a la cámara para ver el tiro.
    const c = this.scene.camera;
    if (!this.framed && c.focus && c.width) { this.framed = true; Object.assign(c, { x: c.focus.x, y: c.focus.y - 1.5, zoom: c.width / c.focus.view }); }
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
    const aerial = !owner && (d.type === 'remates' || d.type === 'despejes');
    const input = this.controls.read(TICK, before === 'user', owner?.side === 'visitante', !owner && m.pass?.toId === 'user', aerial);
    this.scene.pointing = input.move;
    this.game.tickDrill(input);
    if (before && !m.ballOwnerId) { const power = Math.min(1, Math.hypot(m.ball.vx, m.ball.vy) / 30); if (m.shot) this.sound.shot(power); else this.sound.pass(power); this.scene.impact(m, power * 0.6); }
    padLabels(before === 'user' ? 'mio' : aerial ? 'aire' : m.players.some((p) => p.id === 'user' && p.position === 'POR') ? 'guante' : owner?.side === 'visitante' ? 'rival' : 'nadie');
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
