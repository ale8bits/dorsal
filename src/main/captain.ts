import { callResult, callView, captainMove, flipCoin, pickSide, tossDue, tossView } from '../app/captain.ts';
import type { Game } from '../app/game.ts';
import type { CaptainMove, CoinFace, MatchEvent, TossPick } from '../types/index.ts';
import { callPanel, tossPanel } from '../ui/captain.ts';

interface Hooks { hold(on: boolean): void; toast(text: string): void; whistle(): void }
/** El brazalete durante el partido: abre el sorteo y las charlas, y aplica lo que elijas. */
export class CaptainDesk {
  private events: MatchEvent[] = [];
  private then: (() => void) | null = null;
  private readonly game: Game;
  private readonly hooks: Hooks;
  constructor(game: Game, hooks: Hooks) { this.game = game; this.hooks = hooks; }

  private put(html: string): void { document.getElementById('overlay')!.innerHTML = html; }
  /** Antes de salir: la moneda. Devuelve si había sorteo. */
  toss(then: () => void): boolean {
    const m = this.game.match!;
    if (!this.game.state || !tossDue(m)) return false;
    this.then = then;
    this.put(tossPanel(tossView(this.game.state, m)));
    return true;
  }
  /** Tarjeta o bronca: ¿hablas? */
  call(events: MatchEvent[]): void {
    const m = this.game.match!;
    const view = this.game.quick || !this.game.state ? null : callView(this.game.state, m, events);
    if (!view) return;
    this.events = events;
    this.hooks.hold(true);
    if (view.kind === 'rina') this.hooks.whistle();
    this.put(callPanel(view));
  }
  /** Botón pulsado. Devuelve los sucesos que quedan en pie tras una charla. */
  answer(id: string): MatchEvent[] | null {
    const m = this.game.match!;
    if (this.then) {
      if (id === 'cara' || id === 'cruz') flipCoin(m, id satisfies CoinFace);
      else if (id === 'saque' || id === 'campo') pickSide(m, id satisfies TossPick);
      else { const go = this.then; this.then = null; this.put(''); go(); return null; }
      this.put(tossPanel(tossView(this.game.state!, m)));
      return null;
    }
    if (!this.events.length) return null;
    const [list, count, calmed] = [this.events, m.events.length, m.captain?.calmed ?? 0];
    this.events = [];
    const ok = captainMove(m, id as CaptainMove, list);
    const saved = (m.captain?.calmed ?? 0) > calmed;
    const text = callResult(id as CaptainMove, ok, saved, !saved && m.events.length > count);
    this.put('');
    this.hooks.hold(false);
    if (text) this.hooks.toast(text);
    // Lo que se borró no se enseña; lo nuevo, sí.
    return [...list.filter((e) => m.events.includes(e)), ...(saved ? [] : m.events.slice(count))];
  }
}
