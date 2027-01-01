import { CATALOG } from '../data/catalog.ts';
import { dice, dt } from '../engine/manager/core.ts';
import { createManager, type ManagerOptions } from '../engine/manager/create.ts';
import { pinPlayer, release, renew, setSplit } from '../engine/manager/finance.ts';
import { accept, apply, decline, resign } from '../engine/manager/jobs.ts';
import { openDt } from '../engine/manager/season.ts';
import { advanceDt, dtMatch, settleDt } from '../engine/manager/week.ts';
import { currentSlot } from '../engine/career/schedule.ts';
import { applyDifficulty, difficultyDelta, retune } from '../engine/match/difficulty.ts';
import { buildAcademy, promoteKid, releaseKid } from '../engine/manager/academy.ts';
import { cancelBid, keepLoan, offerFee, offerWage, openBid, toggleWatch } from '../engine/manager/bids.ts';
import { answerMail, readMail, waiting } from '../engine/manager/events.ts';
import { answerPress, skipPress } from '../engine/manager/press.ts';
import { questionOf } from '../data/press.ts';
import { acceptBuyer, listPlayer, pushBuyer, rejectBuyer } from '../engine/manager/sales.ts';
import { sendScout } from '../engine/manager/scouts.ts';
import { sit } from '../engine/manager/table.ts';
import { chat } from '../engine/manager/shape.ts';
import { groupPlan } from '../engine/manager/group.ts';
import { hireStaff } from '../engine/manager/staff.ts';
import { placePlayer, setPlan, setTaker } from '../engine/manager/tactics.ts';
import { orderSub, reshape, retune as setLive } from '../engine/match/touchline.ts';
import type { GroupPlanId, CareerState, ChatTone, Difficulty, Formation, MatchState, Mentality, PlayStyle, ScoutLine, ScoutProfile, SwitchMode, TakerId, Tone, TradeKind } from '../types/index.ts';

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

  plan(change: Parameters<typeof setPlan>[1]): boolean { return this.run((st) => setPlan(st, change)); }
  place(slot: number, id: string): boolean { return this.run((st) => placePlayer(st, slot, id)); }
  taker(role: TakerId, id: string | null): boolean { return this.run((st) => setTaker(st, role, id)); }
  hire(id: string): boolean { return this.run((st) => hireStaff(st, id)); }
  chat(id: string, tone: ChatTone): boolean { return this.run((st) => chat(st, id, tone)); }
  /** Un plan con toda la plantilla; dice cómo salió. */
  group(id: GroupPlanId): 'bien' | 'mal' | 'repe' | undefined { let luck: ReturnType<typeof groupPlan>['luck']; this.run((st) => { const r = groupPlan(st, id, dice(st)); luck = r.luck; return r; }); return luck; }
  /** Todo lo del mercado, los ojeadores y la cantera. */
  readonly deal = {
    open: (id: string, kind: TradeKind): boolean => this.run((st) => openBid(st, id, kind)),
    /** Sentarse a la mesa: lo demás se habla allí. */
    sit: (id: string, kind: TradeKind): boolean => this.run((st) => sit(st, id, kind)),
    fee: (id: string, amount: number): boolean => this.run((st) => offerFee(st, id, amount)),
    wage: (id: string, amount: number, years: number): boolean => this.run((st) => offerWage(st, id, amount, years, dice(st))),
    drop: (id: string): boolean => this.done((st) => cancelBid(st, id)),
    keep: (id: string): boolean => this.run((st) => keepLoan(st, id)),
    watch: (id: string): boolean => this.run((st) => toggleWatch(st, id)),
    list: (id: string, how: 'venta' | 'cesion' | 'no'): boolean => this.run((st) => listPlayer(st, id, how)),
    accept: (id: string, clubId: string): boolean => this.run((st) => acceptBuyer(st, id, clubId)),
    push: (id: string, clubId: string): boolean => this.run((st) => pushBuyer(st, id, clubId, dice(st))),
    reject: (id: string, clubId: string): boolean => this.done((st) => rejectBuyer(st, id, clubId)),
    scout: (region: string, line: ScoutLine, profile: ScoutProfile): boolean => this.run((st) => sendScout(st, region, line, profile)),
    raise: (id: string): boolean => this.run((st) => promoteKid(st, id)),
    let: (id: string): boolean => this.run((st) => releaseKid(st, id)),
    build: (): boolean => this.run((st) => buildAcademy(st)),
  };
  mail(key: string, n: number): boolean { return this.run((st) => answerMail(st, key, n, dice(st))); }
  read(key: string): boolean { return this.done((st) => readMail(st, key)); }
  press(tone: Tone): boolean { return this.run((st) => { const p = dt(st).press.press; return answerPress(st, tone, p ? questionOf(p).say[tone].replace(/\{(\w+)\}/g, (_, k: string) => p.vars[k] ?? '') : '', dice(st)); }); }
  silence(): boolean { return this.done((st) => skipPress(st)); }
  /** Órdenes desde la banda. Valen para este partido; la pizarra del despacho no cambia. Devuelve por qué no se puede. */
  order(m: MatchState, o: { sub?: [string, string]; formation?: Formation; mentality?: Mentality; style?: PlayStyle }): string | null {
    const side = m.teams.local.clubId === dt(this.state()!).clubId ? 'local' : 'visitante';
    if (o.sub) return orderSub(m, side, ...o.sub);
    if (o.formation) reshape(m, side, o.formation);
    setLive(m, side, o);
    return null;
  }

  /** Tu partido, con los ajustes de siempre. `watch`: lo diriges desde la banda y juegan solos, sin ayudas para nadie. */
  match(o: { halfSeconds: number; offside: boolean; difficulty: Difficulty; switching: SwitchMode }, watch = false): MatchState | null {
    const st = this.state();
    const m = st?.manager && dt(st).phase === 'despacho' ? dtMatch(st, o.halfSeconds, o.offside) : null;
    if (!m) return null;
    if (watch) { delete m.humans; m.watched = true; return m; }
    applyDifficulty(m, m.humans![0]!, difficultyDelta(o.difficulty, st!.tune ?? 0));
    m.switching = o.switching;
    return m;
  }
  finish(match: MatchState, shootout?: 'local' | 'visitante'): boolean {
    return this.done((st) => {
      const { local, visitante } = match.teams;
      if (match.watched !== true) st.tune = retune(st.tune ?? 0, (local.goals - visitante.goals) * (local.clubId === dt(st).clubId ? 1 : -1), 6.9);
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
  /** Varios partidos seguidos, los que sean: lo que pase espera al final. Solo se corta si te echan o acaba el curso. */
  skip(matches: number): boolean {
    return this.done((st) => {
      const m = dt(st);
      m.rush = true;
      for (let i = 0; i < matches && m.phase === 'despacho' && m.clubId; i++) {
        if (i === matches - 1) delete m.rush;
        settleDt(st, null);
        if ((m.phase as string) !== 'informe' || i === matches - 1) break;
        advanceDt(st);
      }
      delete m.rush;
    });
  }
}
