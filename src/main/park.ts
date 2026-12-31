import { looseFor, padFor } from '../app/live.ts';
import { finishPark, openPark, parkHud, parkVisuals, stepPark } from '../app/park.ts';
import type { Controls } from '../platform/browser.ts';
import type { Sound } from '../platform/sound.ts';
import type { CareerState, MatchVisuals, Park, ParkChallenge } from '../types/index.ts';
import { padLabels, showPower, touchPads } from '../ui/hud.ts';
import { parkEnd, parkShell, updatePark } from '../ui/park.ts';
import { Stage, TICK } from './stage.ts';

/** Un reto en la pista del parque. `paid`: guarda la partida cuando ya se ha cobrado. */
export class LivePark extends Stage {
  readonly park: Park;
  private readonly st: CareerState;
  private readonly rules: ParkChallenge;
  private readonly paid: () => void;
  private visuals!: MatchVisuals;
  private hud = 0;
  constructor(st: CareerState, rules: ParkChallenge, seed: number, controls: Controls, sound: Sound, paid: () => void) { super(controls, sound); this.st = st; this.rules = rules; this.paid = paid; this.park = openPark(st, rules, seed); }

  protected open(root: HTMLElement): boolean {
    root.innerHTML = parkShell(touchPads());
    this.visuals = parkVisuals(this.st, this.rules);
    updatePark(parkHud(this.park, this.rules));
    return true;
  }
  override mount(root: HTMLElement): void { super.mount(root); this.flash(this.rules.name, false); this.sound.whistle(); }
  quit(): void { if (!this.ended) { this.park.state = 'perdido'; this.finish(); } }
  private finish(): void {
    const end = finishPark(this.st, this.park, this.rules);
    this.paid();
    if (end.won) this.sound.roar();
    this.close(parkEnd(end));
  }
  step(): void {
    const p = this.park;
    const m = p.match;
    const before = m.ballOwnerId;
    const phase = m.phase;
    const owner = m.players.find((x) => x.id === before);
    const me = m.players.find((x) => x.id === 'user')!;
    const incoming = !owner && (m.pass?.toId === 'user' || (m.pass?.side !== 'local' && Math.hypot(m.ball.x - me.pos.x, m.ball.y - me.pos.y) < 2.5 && m.ball.z < 1.5));
    const input = this.controls.read(TICK, before === 'user', owner !== undefined && owner.side !== 'local', incoming, looseFor(m, me));
    this.scene.pointing = input.move;
    stepPark(p, input);
    if (before && !m.ballOwnerId && phase === 'en-juego') { const power = Math.min(1, Math.hypot(m.ball.vx, m.ball.vy) / 30); if (m.shot) this.sound.shot(power); else this.sound.pass(power); this.scene.impact(m, power * 0.6); }
    if (phase !== 'gol' && m.phase === 'gol') { const mine = m.events.findLast((e) => e.type === 'gol')?.side === 'local'; this.flash(mine ? '¡GOOOL!' : 'Gol suyo', !mine); this.sound.net(); }
    if (p.state !== 'juego') this.finish();
  }
  protected paint(dt: number): void {
    const { match: m } = this.park;
    this.scene.cheer = m.phase === 'gol' ? 0.8 : 0.15;
    this.scene.charge = this.controls.power;
    showPower(this.controls.power);
    this.scene.draw(m, this.visuals, this.ended ? 0 : dt, dt);
    if ((this.hud -= dt) > 0) return;
    this.hud = 0.1;
    updatePark(parkHud(this.park, this.rules));
    padLabels(padFor(m, 'user'));
  }
}
