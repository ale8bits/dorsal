import type { Game } from '../app/game.ts';
import { breakView } from '../app/half.ts';
import { halftimeView } from '../app/halftime.ts';
import { hudView } from '../app/live.ts';
import { speechView } from '../app/teamtalk.ts';
import type { Sound } from '../platform/sound.ts';
import { breakPanel } from '../ui/half.ts';
import { LiveTalk } from './locker.ts';

/** Lo que pasa entre los dos tiempos: el resumen, la charla y los cambios. El partido espera. */
export class LiveBreak {
  private talking: LiveTalk | null = null;
  private readonly o: { game: Game; sound: Sound; root: HTMLElement; /** Cambios y pizarra, si llevas al equipo. */ bench: (() => string) | null; done(): void };
  constructor(o: LiveBreak['o']) { this.o = o; this.show(); }
  get busy(): boolean { return this.talking !== null; }
  show(): void {
    const { game, root } = this.o;
    const [st, m] = [game.view()!, game.match!];
    root.innerHTML = breakPanel(hudView(st, m), breakView(st, m, game.quick !== null));
    root.querySelector<HTMLButtonElement>('.btn.go')?.focus();
  }
  bench(): void { if (this.o.bench && !this.busy) this.o.root.innerHTML = this.o.bench(); }
  talk(): void {
    if (this.busy) return;
    const { game, sound, root } = this.o;
    const [st, m] = [game.view()!, game.match!];
    const boss = st.manager !== undefined;
    root.innerHTML = '';
    this.talking = new LiveTalk(root, boss ? speechView(st, m) : halftimeView(st, m, (id, fresh) => game.say(id, fresh)), {
      door: () => sound.door(), cheer: () => sound.roar(),
      // Quien entrena vuelve al resumen y decide los cambios; quien juega, al campo.
      done: () => { this.talking = null; if (boss) this.show(); else this.go(); },
    });
  }
  go(): void { this.stop(); this.o.done(); }
  stop(): void { this.talking?.stop(); this.talking = null; this.o.root.innerHTML = ''; }
}
