import type { SceneLevel } from '../types/index.ts';
import type { Game } from './game.ts';
import { afterMove, before, decisionScene, momentScene, talkScene } from './scenes.ts';
import { afterDt, beforeDt, pressRoom, urgentScene } from './scenes-dt.ts';
import type { Scene } from './stage.ts';

/** Decide qué escena toca: mira la partida antes y después de cada orden. El juego no sabe que existe. */
export class Director {
  level: SceneLevel = 'todas';
  private readonly game: Game;
  private queue: Scene[] = [];
  private later: Scene[] = [];
  constructor(game: Game) { this.game = game; }

  /** La que se está viendo. */
  get now(): Scene | null { return this.queue[0] ?? null; }
  /** Las decisiones y los micrófonos se viven dentro de una escena, no en una ficha. */
  get full(): boolean { return this.level === 'todas'; }
  clear(): void { this.queue = []; this.later = []; }
  private add(...list: (Scene | null)[]): void { for (const s of list) if (s?.beats.length && (this.full || (this.level === 'clave' && s.big))) this.queue.push(s); }

  /** Ejecuta una orden y apunta lo que haya que ver después. */
  run(cmd: string, arg: string, act: () => void): void {
    const { game } = this;
    if (this.level === 'no') { act(); return; }
    const st = game.state;
    if (st?.manager) {
      if (cmd === 'pr-room') { this.add(pressRoom(game)); return; }
      if (cmd === 'ml-scene') { this.add(urgentScene(game, arg)); return; }
    } else if (st && this.full && cmd === 'next' && st.phase === 'informe' && st.pendingDecision) {
      // Primero se decide; luego se sigue.
      this.add(decisionScene(game, () => this.run(cmd, arg, act)));
      return;
    }
    const wasDt = st?.manager ? beforeDt(st) : null;
    const was = st && !st.manager ? before(st) : null;
    act();
    const now = game.state;
    if (!now) return;
    // Otra partida: lo de antes ya no cuenta.
    if (now !== st) this.clear();
    if (now.manager) {
      const r = afterDt(game, now === st ? wasDt : null, cmd, arg);
      const waited = cmd === 'dt-next' ? this.later.splice(0) : [];
      this.add(...r.now, ...waited);
      this.later.push(...r.later);
    } else if (was && now === st) this.add(...afterMove(game, was, cmd, arg).now);
  }
  /** Lo que la partida pide enseñar por sí sola: un momento, una charla o una decisión. */
  wake(): void {
    const st = this.game.state;
    if (this.now || this.level === 'no' || !st || st.manager || st.phase === 'retirado' || st.phase === 'despedida') return;
    if (momentPending(this.game)) this.add(momentScene(this.game));
    else if (this.game.talk) this.add(talkScene(this.game));
    else if (st.pendingDecision && st.phase !== 'informe' && !st.run) this.add(decisionScene(this.game));
  }
  finish(): void { const s = this.queue.shift(); s?.done?.(); }
  /** Cierra la escena sin su final: la orden que viene ya se encarga. */
  drop(): void { this.queue.shift(); }
}
const momentPending = (game: Game): boolean => { const st = game.state!; return Boolean(st.story?.moments[0]) && st.phase !== 'informe' && !st.pendingDecision; };
