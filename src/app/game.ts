import { BALANCE_CONFIG } from '../config/balance.ts';
import { CATALOG } from '../data/catalog.ts';
import { DRAMA_EVENTS } from '../data/events.ts'; import { TALKS } from '../data/talks.ts';
import { acceptOffer, renegotiateClause, type OfferResult } from '../engine/career/contracts.ts';
import { applyEffects, chooseEvent, resolveDecision } from '../engine/career/drama.ts';
import { completeWorld, hydrateCareer } from '../engine/career/hydrate.ts'; import { upgradeManager } from '../engine/manager/upgrade.ts';
import { advance, leaveMarket, performanceOf, prepareMatch, settleMatchday, userRole, isStreet } from '../engine/career/matchday.ts';
import { shop } from '../engine/career/life.ts'; import { equipped, useSkill } from '../engine/career/skills.ts';
import { publish } from '../engine/career/social.ts'; import { askMove, setDream } from '../engine/career/agent.ts';
import { answerCounter, askFor, claimPromise, leaveTable, openTable, signTable } from '../engine/career/bargain.ts';
import { chooseAim } from '../engine/career/aims.ts'; import { askNumber } from '../engine/career/number.ts';
import { endCareer, farewellMatch } from '../engine/career/farewell.ts';
import { checkDare, dareMinute, openDare } from '../engine/match/dare.ts';
import { closeReview, sayGoodbye, startSeason } from '../engine/career/season.ts';
import { openPlot, prepare } from '../engine/career/plot.ts';
import { openWeek, dismissMoment, storyOf } from '../engine/career/story.ts';
import { currentSlot, isKnockout, nextUserFixture, userTeamId, isNational } from '../engine/career/schedule.ts';
import { teamSheet } from '../engine/career/squads.ts';
import { answerTalk, nextTalk, startTalk, type Conversation } from '../engine/career/talk.ts';
import { blocked, doWeekAction, physio, returnEarly, type WeekAction } from '../engine/career/week.ts';
import { drillOf, roleOf } from '../engine/career/roles.ts';
import { beginCareer } from '../engine/career/origin.ts';
import { clubOf, type CareerOptions } from '../engine/career/world.ts';
import { createDrill, drillQuality, stepDrill, type Drill } from '../engine/match/drills.ts';
import { CELEBRATIONS } from '../data/celebrations.ts'; import { ECHO_OF } from '../data/echoes.ts';
import { EVENTS } from './views.ts';
import { plant } from '../engine/career/memory.ts';
import { ACHIEVEMENTS, CLUB_RECORDS, FAME, NATION_RECORDS } from '../data/records.ts';
import { createHeir } from '../engine/career/heir.ts'; import { checkLegacy } from '../engine/career/legacy.ts';
import { applyDifficulty, difficultyDelta, retune } from '../engine/match/difficulty.ts';
import { createShootout, runShootout, stepShootout, type Shootout } from '../engine/match/shootout.ts';
import { runMatch, stepMatch } from '../engine/match/step.ts';
import { loadCareer, serializeCareer } from '../persistence/migrations.ts';
import { quickMatch, quickOptions, quickWorld, type QuickSetup } from './quick.ts';
import { dressUp, waitOnBench } from './enter.ts'; import { extrasOf } from './after.ts';
import { minuteOf } from '../engine/match/kicks.ts';
import { Slots, type SavePort } from './slots.ts'; import { Dugout, type ManagerOptions } from './dugout.ts';
import { makeCaptain } from '../engine/match/captain.ts'; import { answerHalftime } from '../engine/match/halftime.ts';
import type { AskId, CareerState, Dare, MoveRequest, ClausePolicy, Difficulty, DramaEffects, DrillType, Focus, HalftimeId, MatchInput, MatchState, PostKind, TalkKind, SwitchMode, MatchReport } from '../types/index.ts';

/** Fachada del juego: recibe órdenes, llama al motor y guarda. No sabe nada de pantallas. */
export class Game {
  state: CareerState | null = null;
  match: MatchState | null = null;
  drill: Drill | null = null;
  shootout: Shootout | null = null;
  offside = true;
  switching: SwitchMode = 'auto';
  difficulty: Difficulty = 'auto';
  quick: CareerState | null = null;
  talk: Conversation | null = null;
  message = '';
  /** Segundos por parte; 0 no se usa. */
  halfSeconds: number = BALANCE_CONFIG.match.halfSeconds;
  readonly slots: Slots;

  /** Todo lo del Modo Mánager. */
  readonly dt = new Dugout(() => this.state, (r) => this.result(r));
  constructor(save: SavePort) { this.slots = new Slots(save); }
  /** Se juega llevando a todo el equipo: un amistoso o un partido de mánager. */
  get team(): boolean { return this.quick !== null || this.dt.on; }

  /** Reto sorpresa del partido y minuto en el que salta. */
  dare: Dare | null = null;
  private dareAt: number | null = null;
  /** Le diste la camiseta a alguien de la grada. */
  gave = false;
  /** Lo que respondes en el vestuario al descanso. */
  say(id: HalftimeId, fresh: string | null): void { if (this.match) answerHalftime(this.match, id); if (fresh && this.state) this.state.heard = [...(this.state.heard ?? []), fresh]; }
  /** Mundo del que salen clubes y colores de lo que se está jugando. */
  view(): CareerState | null { return this.quick ?? this.state; }
  /** Amistoso suelto: usa un mundo aparte y no toca la carrera. */
  playQuick(q: QuickSetup, seed: number): void {
    this.quick ??= quickWorld(seed);
    this.shootout = null;
    this.match = quickMatch(this.quick, q, seed, this.halfSeconds, this.offside);
    this.match.switching = this.switching;
    if (q.players === 1) applyDifficulty(this.match, 'local', difficultyDelta(this.difficulty, 0));
  }
  /** Partido entre dos celulares: los dos montan el mismo mundo y las mismas reglas. */
  playLinked(d: { home: string; away: string; street: boolean; seed: number; halfSeconds: number; offside: boolean; switching: SwitchMode }): void {
    this.quick = quickWorld(d.seed);
    this.shootout = null;
    this.match = quickMatch(this.quick, { home: d.home, away: d.away, street: d.street, players: 2 }, d.seed, d.halfSeconds, d.offside);
    this.match.switching = d.switching;
  }
  loadMatch(text: string): void { this.match = JSON.parse(text) as MatchState; }
  openQuick(seed: number): ReturnType<typeof quickOptions> { this.quick ??= quickWorld(seed); return quickOptions(this.quick); }
  closeQuick(): void { this.quick = this.match = this.shootout = null; }
  hasSave(): boolean { return this.slots.text() !== null; }

  private persist(): void {
    if (this.state && !this.slots.keep(this.state, serializeCareer(this.state))) this.message = 'No se pudo guardar: exporta la partida desde Ajustes.';
  }
  /** Deja el partido a medias: vuelve a lo guardado, justo antes de jugarlo. */
  abandon(): void { this.match = null; this.resume(); }
  /** Guarda lo que cambió fuera de esta fachada: un reto del parque. */
  keep(): void { this.persist(); }
  private result(r: OfferResult): boolean {
    this.message = r.ok ? '' : r.reason;
    if (r.ok) this.persist();
    return r.ok;
  }

  start(options: CareerOptions): void {
    this.state = beginCareer(CATALOG, options);
    this.persist();
  }
  /** Cambia de hueco. La carrera de antes queda guardada en el suyo. */
  private move(n: number): boolean {
    this.message = n < 0 ? 'Los cinco espacios están ocupados: borra una carrera.' : this.slots.open(n) ? '' : 'No se pudo cambiar de carrera. La tuya sigue igual.';
    return !this.message;
  }
  /** Una carrera nueva va siempre a un hueco vacío. */
  startNew(options: CareerOptions): boolean {
    const ok = this.move(this.slots.free());
    if (ok) this.start(options);
    return ok;
  }
  startManager(o: ManagerOptions): boolean { if (!this.move(this.slots.free())) return false; this.state = Dugout.create(o); this.persist(); return true; }
  openSlot(n: number): boolean { return this.move(n) && this.resume(); }
  dropSlot(n: number): void { if (n === this.slots.active) this.state = this.match = this.drill = this.talk = this.shootout = null; this.slots.remove(n); }
  /** Un archivo entra en un hueco vacío; si no se puede leer, todo sigue donde estaba. */
  bring(text: string): boolean {
    const was = this.slots.active;
    const ok = this.move(this.slots.free()) && this.load(text);
    if (!ok) this.slots.open(was);
    return ok;
  }

  resume(): boolean {
    const text = this.slots.text();
    return text !== null && this.load(text);
  }
  /** Importar pasa por la misma validación que cargar. */
  load(text: string): boolean {
    const r = loadCareer(text);
    if (!r.ok) { this.message = `No se pudo leer la partida (${r.reason}): ${r.detail}`; return false; }
    if (r.state.needsHydration) { hydrateCareer(r.state, CATALOG); advance(r.state); }
    completeWorld(r.state, CATALOG); upgradeManager(r.state);
    this.state = r.state;
    this.match = this.drill = this.talk = this.shootout = null;
    this.openStory();
    this.message = r.warnings.join(' ');
    this.persist();
    return true;
  }
  /** Guardados anteriores a la historia: la empiezan en la semana en la que estén. */
  private openStory(): void {
    const st = this.state!;
    if (st.phase === 'retirado' || st.manager) return;
    storyOf(st);
    const f = nextUserFixture(st);
    const slot = currentSlot(st);
    if (st.phase !== 'semana' || !f || !slot) return;
    openWeek(st, f, userRole(st), userTeamId(st, slot));
    openPlot(st, f, userRole(st), userTeamId(st, slot), !isNational(slot) && isStreet(st));
  }
  exportText(): string { return this.state ? serializeCareer(this.state) : ''; }

  aim(i: number): void { if (this.state && chooseAim(this.state, i)) this.persist(); }
  askMove(kind: MoveRequest): void { if (this.state) this.result(askMove(this.state, kind)); }
  dream(id: string): void { if (this.state) this.result(setDream(this.state, id)); }
  askNumber(n: number): void { if (this.state) { this.result(askNumber(this.state, n)); this.persist(); } }
  /** Mesa de negociación: con tu club (`null`) o con quien te hizo la oferta. */
  sit(offerId: string | null, mode: 'agente' | 'tu'): void { if (this.state) this.result(openTable(this.state, offerId, mode)); }
  demand(ask: AskId): void { if (this.state) this.result(askFor(this.state, ask)); }
  counter(yes: boolean, late = false): void { if (this.state) this.result(answerCounter(this.state, yes, late)); }
  signDeal(): void { if (this.state) this.result(signTable(this.state)); }
  leaveDeal(): void { if (this.state) { leaveTable(this.state); this.persist(); } }
  claim(how: 'dinero' | 'salida'): void { if (this.state) this.result(claimPromise(this.state, how)); }
  /** Tu último partido. No cuenta para nada, salvo para ti. */
  playFarewell(): boolean {
    if (this.state?.phase !== 'despedida') return false;
    this.match = farewellMatch(this.state, this.halfSeconds, this.offside);
    this.dare = null;
    this.dareAt = null;
    return true;
  }
  skipFarewell(): void { if (this.state) { endCareer(this.state, null); this.honour(); this.persist(); } }

  weekAction(action: WeekAction): boolean { return this.state?.phase === 'semana' && this.result(doWeekAction(this.state, action)); }
  /** Abre la actividad de un hueco. Cada una se juega de una forma. */
  beginDrill(focus: Focus): boolean {
    const st = this.state;
    if (!st || st.phase !== 'semana') return false;
    const reason = blocked(st, 'entrenar');
    if (reason) { this.message = reason; return false; }
    this.openDrill(drillOf(st, focus), focus);
    return true;
  }
  tutorial(): void { if (this.state) this.openDrill(roleOf(this.state) === 'POR' ? 'tutorial-portero' : 'tutorial'); }
  private openDrill(type: DrillType, focus?: Focus): void {
    const st = this.state!;
    const club = clubOf(st, st.player.clubId);
    this.drill = createDrill(type, teamSheet(st, club, 'titular', false), teamSheet(st, club, null, false), st.seed + st.season.year * 900 + st.season.cursor * 9 + st.season.actionsLeft, club.tier === 5);
    if (focus) this.drill.focus = focus;
    this.drill.match.perks = equipped(st);
  }
  tickDrill(input: MatchInput): void { if (this.drill) stepDrill(this.drill, input); }
  /** Cierra el ejercicio y cobra lo entrenado; lo que quedó a medias cuenta como fallo. */
  finishDrill(): void {
    const d = this.drill;
    this.drill = null;
    if (!d?.focus) return;
    this.weekAction({ type: 'entrenar', focus: d.focus, quality: drillQuality(d) });
  }
  rest(quality: number): boolean { return this.weekAction({ type: 'descansar', quality }); }
  beginTalk(kind: TalkKind): boolean {
    const st = this.state;
    if (!st || st.phase !== 'semana') return false;
    const reason = blocked(st, kind);
    if (reason) { this.message = reason; return false; }
    this.talk = startTalk(st, kind, TALKS);
    return true;
  }
  answer(option: number): void {
    const [st, c] = [this.state, this.talk];
    if (!st || !c || !answerTalk(st, c, option)) return;
    // El hueco se gasta con la primera respuesta: levantarse antes no cuesta nada.
    if (c.step === 0) { st.season.actionsLeft--; prepare(st, c.kind); }
    this.persist();
  }
  nextTalk(): void { if (this.talk && !nextTalk(this.talk)) this.talk = null; }
  /** Lo que dices en la gala también cuenta. */
  react(effects: DramaEffects): void { if (this.state) { applyEffects(this.state, effects); this.persist(); } }
  dismissMoment(): void { if (this.state) { dismissMoment(this.state); this.persist(); } }
  shop(id: string): boolean { return this.state !== null && this.state.phase !== 'retirado' && this.result(shop(this.state, id)); }
  celebrate(id: string): boolean {
    const c = CELEBRATIONS.find((x) => x.id === id);
    if (!this.state || !c) return false;
    this.state.player.celebration = c.id;
    return this.result({ ok: true });
  }
  skill(id: string): boolean { return this.state !== null && this.state.phase !== 'retirado' && this.result(useSkill(this.state, id)); }
  post(kind: PostKind): boolean { return this.state !== null && this.state.phase !== 'retirado' && this.result(publish(this.state, kind)); }
  physio(): boolean { return this.state !== null && this.result(physio(this.state)); }
  returnEarly(): boolean { return this.state !== null && this.result(returnEarly(this.state)); }
  clause(policy: ClausePolicy): boolean { return this.state !== null && this.result(renegotiateClause(this.state, policy)); }

  /** Entra al campo. Si empiezas en el banquillo, se juega solo hasta que te llaman. */
  play(watch = false): boolean {
    const st = this.state;
    if (this.dt.on) return this.direct(watch);
    if (!st || st.phase !== 'semana') return false;
    const role = userRole(st);
    const m = prepareMatch(st, this.halfSeconds, this.offside);
    if (!m) { this.message = 'Hoy no estás convocado.'; return false; }
    if (role === 'banquillo') waitOnBench(st, m);
    dressUp(st, m);
    const mine = [...m.players, ...m.teams.local.bench].some((p) => p.id === m.userId && p.side === 'local') ? 'local' : 'visitante';
    applyDifficulty(m, mine, difficultyDelta(this.difficulty, st.tune ?? 0));
    if (st.player.squadStatus === 'capitan') makeCaptain(m, st.player.relationships.dressingRoom / 100);
    this.match = m;
    this.gave = false;
    this.dare = null;
    this.dareAt = m.players.some((p) => p.id === m.userId) ? dareMinute(m) : null;
    if (this.dareAt !== null && this.dareAt <= minuteOf(m)) this.dareAt = null;
    return true;
  }
  private direct(watch: boolean): boolean {
    this.match = this.dt.match(this, watch);
    this.shootout = this.dare = this.dareAt = null;
    return this.match !== null;
  }
  /** Empate en una eliminatoria: falta la tanda. */
  needsShootout(): boolean {
    const m = this.match;
    if (this.quick) return m?.phase === 'final' && !this.shootout && m.teams.local.goals === m.teams.visitante.goals;
    const slot = this.state && currentSlot(this.state);
    const f = this.state && nextUserFixture(this.state);
    return Boolean(slot && m && f && isKnockout(slot, f) && m.phase === 'final' && m.teams.local.goals === m.teams.visitante.goals);
  }
  beginShootout(): boolean {
    if (!this.needsShootout() || !this.match) return false;
    this.shootout = createShootout(this.match);
    return true;
  }
  tickShootout(input: MatchInput, second?: MatchInput): void { if (this.shootout) stepShootout(this.shootout, input, second); }
  skipShootout(): void { if (this.shootout) runShootout(this.shootout); }
  tick(input: MatchInput, second?: MatchInput): void {
    const m = this.match;
    if (!m) return;
    stepMatch(m, input, second);
    if (!this.quick && this.dareAt !== null && m.tick % 20 === 0) {
      if (this.dare) checkDare(m, this.dare);
      else if (m.phase === 'en-juego' && minuteOf(m) >= this.dareAt) this.dare = openDare(m);
    }
  }

  /** La IA termina el partido, también por ti. */
  fastForward(): void {
    if (!this.match) return;
    this.match.controlledPlayerId = this.match.secondPlayerId = null;
    delete this.match.humans;
    runMatch(this.match);
  }
  finishMatch(): void {
    if (this.quick) { this.match = this.shootout = null; return; }
    if (!this.state || this.match?.phase !== 'final') return;
    if (this.dt.on) { this.dt.finish(this.match, this.shootout?.winner ?? undefined); this.match = this.shootout = null; return; }
    if (this.state.phase === 'despedida') {
      const { score, goals } = performanceOf(this.match, this.state.player.id);
      endCareer(this.state, { score, goals });
      this.match = null;
      this.honour();
      this.persist();
      return;
    }
    if (this.dare) checkDare(this.match, this.dare, true);
    const dare = this.dare ? { dare: { id: this.dare.id, done: this.dare.state === 'hecho' } } : {};
    this.dare = null;
    const extras = extrasOf(this.match, this.gave);
    const winner = this.shootout?.winner;
    const played = performanceOf(this.match, this.state.player.id);
    const me = [...this.match.players, ...this.match.teams.local.replaced].find((p) => p.id === this.match!.userId);
    const diff = (played.score[0] - played.score[1]) * (me?.side === 'local' ? 1 : -1);
    if (played.minutes > 20) this.state.tune = retune(this.state.tune ?? 0, diff, played.rating, played.goals);
    settleMatchday(this.state, { ...played, ...dare, ...(extras.length ? { extras } : {}), ...(winner ? { shootout: winner } : {}) });
    this.match = this.shootout = null;
    this.afterMatch();
  }
  simulate(): void {
    if (this.state?.phase !== 'semana') return;
    settleMatchday(this.state, null);
    this.afterMatch();
  }
  /** Récords, estatuas y logros tras cada fecha. */
  private honour(): void {
    const st = this.state;
    if (st) st.lastReport?.notes.push(...checkLegacy(st, { achievements: ACHIEVEMENTS, clubs: CLUB_RECORDS, nations: NATION_RECORDS, fame: FAME }));
  }
  /** Sigue la familia: mismo mundo, otra generación. */
  startHeir(options: CareerOptions, child: 'hijo' | 'hija'): boolean {
    if (this.state?.phase !== 'retirado') return false;
    this.state = createHeir(this.state, CATALOG, options, child);
    startSeason(this.state);
    advance(this.state);
    this.persist();
    return true;
  }
  private afterMatch(): void {
    this.honour();
    if (this.state) chooseEvent(this.state, DRAMA_EVENTS);
    this.persist();
  }

  decide(option: number): void {
    const st = this.state;
    const event = EVENTS.find((e) => e.id === st?.pendingDecision?.eventId);
    if (!st || !event) return;
    const { who } = st.pendingDecision!;
    this.message = resolveDecision(st, event, option) ?? '';
    if (this.message) plant(st, ECHO_OF[event.id]?.[option], who);
    this.persist();
  }
  /** Botón "Continuar" de cualquier pantalla de paso. */
  next(): void {
    const st = this.state;
    if (!st || st.pendingDecision) return;
    this.message = '';
    if (st.phase === 'informe') advance(st);
    else if (st.phase === 'fin-temporada') { this.honour(); closeReview(st); }
    else if (st.phase === 'mercado' && !leaveMarket(st)) this.message = 'Tu contrato ha terminado: elige una oferta.';
    if (st.toPlay && st.phase === 'semana') { this.skip(st.toPlay); return; } // lo que quedaba de «Simular 5»
    this.persist();
  }
  /** Simula descansando y entrenando con cabeza. Son `matches` de verdad: lo que pase se te cuenta al final. Solo lo cortan el mercado, que al salir sigue, y el fin de temporada. */
  skip(matches: number): void {
    const st = this.state;
    if (!st) return;
    const run: MatchReport[] = [];
    delete st.toPlay; let drama = false;
    for (let i = 0; i < matches; i++) {
      if (st.phase !== 'semana') break;
      for (let k = 0; k < BALANCE_CONFIG.energy.actionsPerWeek; k++) {
        doWeekAction(st, st.player.energy > 72 && !st.player.injury ? { type: 'entrenar', focus: k ? 'tactica' : 'tecnica' } : { type: 'descansar' });
      }
      settleMatchday(st, null);
      this.honour();
      if (st.lastReport) run.push(st.lastReport);
      // Un suceso a mitad de camino espera al último partido.
      drama ||= st.pendingDecision !== null;
      st.pendingDecision = i === matches - 1 && drama ? { eventId: '', who: '' } : null;
      if (i === matches - 1) { chooseEvent(st, DRAMA_EVENTS); break; }
      advance(st);
      if ((st.phase as string) === 'mercado') st.toPlay = matches - 1 - i;
    }
    if (run.length > 1) st.run = structuredClone(run);
    this.persist();
  }
  closeRun(): void { if (this.state) { delete this.state.run; this.persist(); } }
  accept(offerId: string): boolean { return this.state !== null && this.result(acceptOffer(this.state, offerId)); }
  retire(): boolean {
    const ok = this.state !== null && (this.state.phase === 'mercado' || this.state.phase === 'fin-temporada') && sayGoodbye(this.state, 'voluntario');
    if (ok) this.persist();
    return ok;
  }
}
