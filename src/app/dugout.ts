import { CATALOG } from '../data/catalog.ts';
import { dice, dt } from '../engine/manager/core.ts';
import { createManager, type ManagerOptions } from '../engine/manager/create.ts';
import { pinPlayer, release, renew, setSplit } from '../engine/manager/finance.ts';
import { accept, apply, decline, resign } from '../engine/manager/jobs.ts';
import { openDt } from '../engine/manager/season.ts';
import { advanceDt, dtMatch, settleDt } from '../engine/manager/week.ts';
import { currentSlot } from '../engine/career/schedule.ts';
import { applyDifficulty, difficultyDelta, retune } from '../engine/match/difficulty.ts';
import type { CareerState, Difficulty, MatchState, SwitchMode } from '../types/index.ts';

export type { ManagerOptions };
type Result = { ok: true } | { ok: false; reason: string };

/** Órdenes del Modo Mánager. `Game` guarda después de cada una y presta el partido. */
export class Dugout {
  private readonly state: () => CareerState | null;
  private readonly settle: (r: Result) => boolean;
  constructor(state: () => CareerState | null, settle: (r: Result) => boolean) { this.state = state; this.settle = settle; }

  /** ¿La partida abierta es de mánager? */
  get on(): boolean { return this.state()?.manager !== undefined; }
  static create(o: ManagerOptions): CareerState { return createManager(CATALOG, o); }
  private run(act: (st: CareerState) => Result): boolean { const st = this.state(); return st?.manager ? this.settle(act(st)) : false; }
  private done(act: (st: CareerState) => void): boolean { return this.run((st) => { act(st); return { ok: true }; }); }

  split(share: number): boolean { return this.run((st) => setSplit(st, share)); }
  pin(id: string): boolean { return this.run((st) => pinPlayer(st, id)); }
  release(id: string): boolean { return this.run((st) => release(st, id)); }
  renew(id: string): boolean { return this.run((st) => renew(st, id)); }
  apply(clubId: string): boolean { return this.run((st) => apply(st, clubId)); }
  decline(clubId: string): boolean { return this.done((st) => decline(st, clubId)); }
  resign(): boolean { return this.run((st) => resign(st, dice(st))); }
  accept(clubId: string): boolean {
    return this.run((st) => {
      const r = accept(st, clubId, dice(st));
      // Con el curso terminado se abre el siguiente; si no, hasta su próximo partido.
      if (r.ok) { if (!currentSlot(st)) openDt(st); advanceDt(st); }
      return r;
    });
  }

  /** Tu partido, con los ajustes de siempre. */
  match(o: { halfSeconds: number; offside: boolean; difficulty: Difficulty; switching: SwitchMode }): MatchState | null {
    const st = this.state();
    const m = st?.manager && dt(st).phase === 'despacho' ? dtMatch(st, o.halfSeconds, o.offside) : null;
    if (!m) return null;
    applyDifficulty(m, m.humans![0]!, difficultyDelta(o.difficulty, st!.tune ?? 0));
    m.switching = o.switching;
    return m;
  }
  finish(match: MatchState, shootout?: 'local' | 'visitante'): boolean {
    return this.done((st) => {
      const { local, visitante } = match.teams;
      st.tune = retune(st.tune ?? 0, (local.goals - visitante.goals) * (local.clubId === st.player.clubId ? 1 : -1), 6.9);
      settleDt(st, { match, ...(shootout ? { shootout } : {}) });
    });
  }
  simulate(): boolean { return this.done((st) => { if (dt(st).phase === 'despacho' && dt(st).clubId) settleDt(st, null); }); }
  /** Continuar: del informe al despacho, del cierre al curso nuevo, y sin equipo, una fecha más. */
  next(): boolean {
    return this.done((st) => {
      const m = dt(st);
      if (m.phase === 'despido') { m.phase = 'despacho'; return; }
      if (m.phase === 'cierre') { openDt(st); if (!m.clubId) return; } else if (m.phase === 'despacho' && m.clubId) return;
      advanceDt(st);
    });
  }
  /** Varios partidos seguidos; se para si pasa algo que tengas que ver. */
  skip(matches: number): boolean {
    return this.done((st) => {
      const m = dt(st);
      for (let i = 0; i < matches && m.phase === 'despacho' && m.clubId; i++) {
        const calm = m.ultimatum === null && m.offers.length === 0;
        settleDt(st, null);
        if ((m.phase as string) !== 'informe' || i === matches - 1 || (calm && (m.ultimatum || m.offers.length))) break;
        advanceDt(st);
      }
    });
  }
}
