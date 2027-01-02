import type { SceneLevel } from '../types/index.ts';
import { dailyDt, dailyMe, groupScene } from './daily.ts';
import { episodeDt, episodeMe } from './episodes.ts';
import type { Game } from './game.ts';
import { coachNews, playerNews, snap, type Item } from './news.ts';
import { afterMove, before, decisionScene, momentScene, myDraw, talkScene } from './scenes.ts';
import { afterDt, beforeDt, pressRoom, urgentScene } from './scenes-dt.ts';
import type { Scene } from './stage.ts';
import { taleDt, taleMe } from './tales.ts';
import { buyScene, interestScene, saleable, sellScene } from './table.ts';
import type { GroupPlanId, TradeKind } from '../types/index.ts';

/** Botones que te sientan a una mesa de negociación. */
const SEATS: Record<string, TradeKind> = { 'tr-buy': 'compra', 'tr-loan': 'cesion', 'tr-free': 'libre' };

/** Decide qué escena toca: mira la partida antes y después de cada orden. El juego no sabe que existe. */
export class Director {
  level: SceneLevel = 'todas';
  private readonly game: Game;
  private queue: Scene[] = [];
  private later: Scene[] = [];
  /** Carrera nueva: falta ver el sorteo, después de la bienvenida. */
  private gala = false;
  /** Lo que acaba de pasarte y aún no se ha contado. */
  private news: Item[] = [];
  constructor(game: Game) { this.game = game; }

  /** La que se está viendo. */
  get now(): Scene | null { return this.queue[0] ?? null; }
  /** Las decisiones y los micrófonos se viven dentro de una escena, no en una ficha. */
  get full(): boolean { return this.level === 'todas'; }
  clear(): void { this.queue = []; this.later = []; this.news = []; }
  private add(...list: (Scene | null)[]): void { for (const s of list) if (s?.beats.length && (this.full || (this.level === 'clave' && s.big))) this.queue.push(s); }

  /** Ejecuta una orden y apunta lo que haya que ver después. */
  run(cmd: string, arg: string, act: () => void): void {
    const { game } = this;
    if (this.level === 'no') { act(); return; }
    const st = game.state;
    if (st?.manager) {
      if (cmd === 'pr-room') { this.add(pressRoom(game)); return; }
      const kind = SEATS[cmd] ?? (cmd === 'tr-sit' ? st.manager.trade.bids.find((b) => b.playerId === arg)?.kind : undefined);
      if (kind) { const s = buyScene(game, arg, kind); if (s) this.queue.push(s); return; }
      if (cmd === 'tr-meet') { const cut = arg.lastIndexOf(':'); const s = sellScene(game, arg.slice(0, cut), arg.slice(cut + 1)); if (s) this.queue.push(s); return; }
      if (cmd === 'dt-group' && this.full) { this.add(groupScene(game, arg as GroupPlanId)); return; }
      if (cmd === 'ml-scene') { this.add(urgentScene(game, arg)); return; }
    } else if (st && this.full && cmd === 'next' && st.phase === 'informe' && st.pendingDecision) {
      // Primero se decide; luego se sigue.
      this.add(decisionScene(game, () => this.run(cmd, arg, act)));
      return;
    }
    const wasDt = st?.manager ? beforeDt(st) : null;
    const was = st && !st.manager ? before(st) : null;
    const old = st ? snap(st) : null;
    act();
    const now = game.state;
    if (!now) return;
    // Otra partida: lo de antes ya no cuenta.
    if (now !== st) { this.clear(); this.gala = !now.manager && cmd === 'start'; }
    if (old && now === st) this.hear(now.manager ? coachNews(now, old) : playerNews(now, old), (now.manager ? now.manager.clubId : now.player.clubId) !== old.clubId);
    if (now.manager) {
      const r = afterDt(game, now === st ? wasDt : null, cmd, arg);
      const waited = cmd === 'dt-next' ? this.later.splice(0) : [];
      this.add(...r.now, ...waited);
      this.later.push(...r.later);
      // Alguien pregunta por uno de los tuyos: te avisan cuando vuelves al despacho.
      const caller = cmd === 'dt-next' && now.manager.phase === 'despacho' ? saleable(now) : undefined;
      if (caller) this.add(interestScene(game, caller));
      // Con nada mejor que contar, un rato del día a día.
      else if (cmd === 'dt-next' && !this.now) this.add(this.turn(episodeDt, taleDt) ?? dailyDt(game));
    } else if (was && now === st) {
      this.add(...afterMove(game, was, cmd, arg).now);
      if (cmd === 'next' && !this.now && !now.pendingDecision && !momentPending(game)) this.add(this.turn(episodeMe, taleMe) ?? dailyMe(game));
    }
  }
  private hear(more: Item[], moved: boolean): void { this.news = [...(moved ? [] : this.news.filter((n) => !more.some((m) => m.id === n.id))), ...more]; }
  /** Primero, la noticia. Si no hay, se turnan las estampas y las historias largas. */
  private turn(episode: typeof episodeMe, tale: typeof taleMe): Scene | null {
    const { game, news } = this;
    this.news = news.map((n) => ({ ...n, left: n.left - 1 })).filter((n) => n.left > 0);
    const hot = this.full ? episode(game, news, true) : null;
    if (hot) return hot;
    const first = Object.keys(game.state!.told ?? {}).length % 3 === 2;
    return first ? tale(game) ?? episode(game, news, false) : episode(game, news, false) ?? tale(game);
  }
  /** Lo que la partida pide enseñar por sí sola: un momento, una charla o una decisión. */
  wake(): void {
    const st = this.game.state;
    if (this.now || this.level === 'no' || !st || st.manager || st.phase === 'retirado' || st.phase === 'despedida') return;
    if (momentPending(this.game)) this.add(momentScene(this.game));
    else if (this.gala) { this.gala = false; this.add(myDraw(this.game)); }
    else if (this.game.talk) this.add(talkScene(this.game));
    else if (st.pendingDecision && st.phase !== 'informe' && !st.run) this.add(decisionScene(this.game));
  }
  finish(): void { const s = this.queue.shift(); s?.done?.(); }
  /** Cierra la escena sin su final: la orden que viene ya se encarga. */
  drop(): void { this.queue.shift(); }
}
const momentPending = (game: Game): boolean => { const st = game.state!; return Boolean(st.story?.moments[0]) && st.phase !== 'informe' && !st.pendingDecision; };
