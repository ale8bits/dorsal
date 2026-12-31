import { changePractice, gloved, openPractice, placePractice, practiceEnd, practicePanel, practiceView, practiceVisuals, stepPractice, withOption, type Practice } from '../app/practice.ts';
import { PRACTICE } from '../config/practice.ts';
import type { Controls } from '../platform/browser.ts';
import type { Sound } from '../platform/sound.ts';
import type { CareerState, MatchVisuals, PracticeSetup } from '../types/index.ts';
import { padLabels, showPower, touchPads } from '../ui/hud.ts';
import { practiceModal, practiceShell, updatePractice } from '../ui/practice.ts';
import { Stage, TICK } from './stage.ts';

/** Campo de práctica: el mismo motor del partido, sin reloj y repitiendo lo que quieras. */
export class LivePractice extends Stage {
  readonly practice: Practice;
  private readonly st: CareerState;
  private visuals!: MatchVisuals;
  private open_ = true;
  private started = false;
  private slow = false;
  private shown = '';
  constructor(st: CareerState, setup: PracticeSetup, seed: number, controls: Controls, sound: Sound) { super(controls, sound); this.st = st; this.practice = openPractice(st, setup, seed); }

  protected open(root: HTMLElement): boolean {
    root.innerHTML = practiceShell(touchPads());
    this.visuals = practiceVisuals(this.st, this.practice);
    this.panel(true);
    return true;
  }
  override mount(root: HTMLElement): void { super.mount(root); this.controls.onPause = () => this.panel(!this.open_); this.snap(); }
  protected override get held(): boolean { return this.open_; }
  protected override get rate(): number { return this.slow ? PRACTICE.slow : 1; }

  panel(on: boolean): void {
    this.open_ = on;
    if (!on) this.started = true;
    this.controls.clear();
    document.getElementById('overlay')!.innerHTML = on ? practiceModal(practicePanel(this.practice.setup, this.st.player.position === 'POR'), this.started) : '';
    if (on) document.querySelector<HTMLButtonElement>('#overlay .go')?.focus({ preventScroll: true });
    this.refresh();
  }
  set(option: string): PracticeSetup {
    changePractice(this.practice, withOption(this.practice.setup, option));
    this.visuals = practiceVisuals(this.st, this.practice);
    this.snap();
    this.panel(true);
    return this.practice.setup;
  }
  again(): void { placePractice(this.practice); this.controls.clear(); this.snap(); }
  slowly(): void { this.slow = !this.slow; this.refresh(); }
  private refresh(): void { updatePractice(practiceView(this.practice), this.slow); }

  /** Encuadre de cada ejercicio, siempre dentro de la media cancha. */
  private get frame_(): { x: number; y: number; view: number } {
    const { match: m, setup } = this.practice;
    const me = m.players.find((p) => p.id === 'user')!.pos;
    const goal = m.pitch.length / 2;
    if (setup.mode === 'porteria' || setup.mode === 'penales') return { x: -goal + 13, y: 0, view: 40 };
    if (gloved(setup.mode)) return { x: -goal + 21, y: 0, view: 62 };
    if (setup.mode === 'penaltis') return { x: goal - 9, y: 0, view: 32 };
    if (setup.mode === 'faltas') return { x: goal - 13, y: me.y * 0.4, view: 42 };
    if (m.cornerAim) return { x: goal - 16, y: (me.y + m.cornerAim.y) / 2, view: 74 };
    const mid = { x: (me.x + m.ball.x) / 2 + 5, y: (me.y + m.ball.y) / 2 };
    const wide = Math.max(52, (Math.abs(me.y - m.ball.y) + 16) * 1.7, Math.abs(me.x - m.ball.x) + 26);
    return { x: Math.min(goal - 14, mid.x), y: mid.y, view: Math.min(80, wide) };
  }
  private snap(): void { const c = this.scene.camera; c.focus = this.frame_; Object.assign(c, { x: c.focus.x, y: c.focus.y - 1.5, zoom: c.width / c.focus.view }); }
  protected paint(dt: number): void {
    const p = this.practice;
    this.scene.camera.focus = this.frame_;
    this.scene.cheer = p.last === 'gol' ? 0.7 : 0.1;
    this.scene.charge = this.controls.power;
    showPower(this.controls.power);
    this.scene.draw(p.match, this.visuals, this.open_ ? 0 : dt * this.rate, dt);
  }
  step(): void {
    const p = this.practice;
    const m = p.match;
    const before = m.ballOwnerId;
    const tries = p.tries;
    const stage = p.stage;
    const owner = m.players.find((x) => x.id === before);
    const me = m.players.find((x) => x.id === 'user')!;
    const aerial = !owner && !gloved(p.setup.mode);
    // La carga va con el reloj del juego: en cámara lenta también da tiempo.
    const input = this.controls.read(TICK, before === 'user', owner?.side === 'visitante', aerial && m.pass?.toId === 'user' && m.ball.z < 0.4, aerial);
    this.scene.pointing = input.move;
    stepPractice(p, input);
    if (before && !m.ballOwnerId) { const power = Math.min(1, Math.hypot(m.ball.vx, m.ball.vy) / 30); if (m.shot) this.sound.shot(power); else this.sound.pass(power); this.scene.impact(m, power * 0.6); }
    padLabels(m.cornerAim ? 'corner' : before === 'user' ? 'mio' : aerial ? 'aire' : gloved(p.setup.mode) ? 'guante' : owner?.side === 'visitante' ? 'rival' : 'nadie');
    if (p.tries > tries) {
      const end = practiceEnd(p)!;
      this.flash(end.text, !end.ok);
      if (p.last === 'gol' || p.last === 'gol-equipo' || p.last === 'encajado') this.sound.net(); else this.sound.tackle();
      if (end.ok) this.scene.clash(me.pos.x, me.pos.y, 0.4, '#c8f04b', 2);
    }
    if (stage === 'resultado' && p.stage === 'listo') this.snap();
    const key = `${p.tries}${p.stage}${p.serverId}`;
    if (key !== this.shown) { this.shown = key; this.refresh(); }
  }
}
