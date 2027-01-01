import type { Game } from '../app/game.ts';
import { brawlFilm } from '../app/brawl.ts';
import { aimedPads, capture, hudView, linkedView, looseFor, newEvents, penaltyArrow, nextHint, offsideHint, padFor, replayState, zoneHint, type Frame } from '../app/live.ts';
import { cardFilm, changeFilm, HOOK_TEXT, HOOK_WARNING, lineupView, offsideFilm, openingFilm, type Film } from '../app/films.ts';
import { competitionName } from '../app/labels.ts';
import { dareView, liveGoal } from '../app/story.ts';
import { matchVisuals } from '../app/views.ts';
import { BALANCE_CONFIG } from '../config/balance.ts';
import type { Controls } from '../platform/browser.ts';
import type { Sound } from '../platform/sound.ts';
import { Crowd } from './crowd.ts';
import { crowdSize } from '../app/crowd.ts';
import { Scene } from '../render/scene.ts';
import type { MatchEvent, MatchInput, MatchState, MatchVisuals } from '../types/index.ts';
import { CaptainDesk } from './captain.ts';
import { Cinema } from './cinema.ts';
import { afterView } from '../app/after.ts';
import { halftimeDue, halftimeView } from '../app/halftime.ts';
import { LiveAfter } from './after.ts';
import { direct } from './director.ts';
import { LiveTalk } from './locker.ts';
import { hint } from '../ui/touch.ts';
import type { Lockstep } from './lockstep.ts';
import type { Room } from './net.ts';
import { Pace } from './pace.ts';
import { bindTouch, goWide, hasGamepad, isTouch } from './touch.ts';
import { lineupPanel } from '../ui/lineups.ts';
import { plotLine } from '../ui/plot.ts';
import { MatchNotes } from '../app/plot.ts';
import { endPanel, showBanner, matchShell, padLabels, pausePanel, showPower, updateGoal, updateHud } from '../ui/hud.ts';

const { tickDt: TICK, maxTicksPerFrame, goalSeconds: GOAL } = BALANCE_CONFIG.match;
const FADE = BALANCE_CONFIG.match.setPiece;
const REPLAY_SECONDS = 4;
/** Lo que se graba después de que entre el balón. */
const REPLAY_TAIL = 0.8;

/** Bucle del partido: tiempo real → ticks fijos → dibujo. Une motor, controles, render y HUD. */
export class LiveMatch {
  private scene!: Scene;
  private visuals!: MatchVisuals;
  private raf = 0;
  private readonly pace = new Pace();
  /** En pausa, la imagen ya está pintada y no cambia. */
  private still = false; /** Modo Mánager: su menú de pausa y a qué velocidad se ve el partido. */ panel: (() => string) | null = null; speed = 1;
  private last = 0;
  private pending = 0;
  private paused = false;
  private ended = false;
  private seen = 0;
  private goalDone = false;
  private frames: Frame[] = [];
  private replay = -1;
  /** Charla del descanso y panel del final, mientras están. */
  private talk: LiveTalk | null = null;
  after: LiveAfter | null = null;
  /** Último remate en el aire que ya sonó. */
  private struck: unknown = null;
  private hudTimer = 0;
  private toastTimer = 0;
  /** Segundos que el partido se queda clavado en un impacto. */
  private freeze = 0;
  /** Saque pendiente: la cámara se queda con el balón. */
  private spot: { x: number; y: number } | null = null;
  /** Negro que se abre tras una repetición o el descanso, 0–1. */
  private dark = 0;
  private cinema!: Cinema;
  /** Se están viendo las alineaciones: el partido aún no arranca. */
  private waiting = false;
  /** Tarjetas y cambios que se enseñarán en el próximo negro. */
  private news: MatchEvent[] = [];
  /** La repetición del fuera de juego se monta al pitarlo, antes de que se borren los fotogramas. */
  private call: Film | null = null;
  /** Alterna las animaciones de los cambios. */
  private turn = 0;
  private readonly game: Game;
  private readonly controls: Controls;
  private readonly sound: Sound;
  private readonly onResize = () => this.resize();

  private readonly desk: CaptainDesk;
  private readonly rival: Controls | null;
  /** Dos personas con los dedos en la misma pantalla. */
  private readonly duo: boolean;

  /** Una llamada o cambiar de pestaña pausa el partido. */
  private readonly onHide = () => { if (document.hidden && !this.ended) this.setPaused(true); };

  /** `net`: la otra persona juega en su celular. */
  private readonly net: Room | null;
  private sync: Lockstep | null = null;
  private stalled = 0;
  private crowd!: Crowd;
  constructor(game: Game, controls: Controls, sound: Sound, rival: Controls | null = null, net: Room | null = null) { this.net = net; this.game = game; this.desk = new CaptainDesk(game, { hold: (on) => { this.waiting = on; if (!on) { this.pending = 0; this.controls.clear(); } }, toast: (text) => this.toast(text), whistle: () => this.sound.whistle(2) }); this.controls = controls; this.sound = sound; this.rival = rival; this.duo = rival !== null && isTouch() && !hasGamepad(); }

  mount(root: HTMLElement): void {
    const { match } = this.game;
    const state = this.game.view();
    if (!state || !match) return;
    this.sync = this.net?.begin({ step: (a, b) => this.game.tick(a, b), save: () => JSON.stringify(this.game.match), load: (text) => this.game.loadMatch(text) }) ?? null;
    const h = hudView(state, match);
    root.innerHTML = matchShell(h, this.duo);
    this.scene = new Scene(document.getElementById('pitch') as HTMLCanvasElement);
    this.scene.captainId = state.player.squadStatus === 'capitan' ? state.player.id : null;
    this.visuals = matchVisuals(state, match);
    this.resize();
    window.addEventListener('resize', this.onResize);
    this.controls.clear();
    this.controls.enabled = true; if (this.rival) { this.rival.clear(); this.rival.enabled = true; }
    this.controls.onPause = () => this.setPaused(!this.paused);
    bindTouch(this.controls, this.rival);
    void goWide();
    document.addEventListener('visibilitychange', this.onHide);
    this.sound.start();
    this.crowd = new Crowd(this.sound, match, crowdSize(match.pitch.boundary === 'muros' ? 5 : state.clubs.find((c) => c.id === match.teams.local.clubId)?.tier ?? 2), { local: h.home.name, visitante: h.away.name });
    this.cinema = new Cinema(this.scene, () => this.sound.whistle());
    this.turn = match.seed % 5;
    if (match.tick === 0) this.wait(true); else this.sound.whistle(); this.seen = match.events.length;
    if (match.half === 2) {
      // Entras desde el banquillo: tu cambio también se ve.
      this.toast('Te llaman: entras al campo');
      const mine = match.events.findLast((e) => e.type === 'cambio' && e.playerId === match.userId);
      if (mine) this.show([mine]);
    }
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }
  /** El partido desde los ojos de quien mira: en el celular invitado, el suyo es el segundo jugador. */
  private get mine(): MatchState { return this.net ? linkedView(this.game.match!, this.net.host) : this.game.match!; }
  private wait(on: boolean): void {
    this.waiting = on;
    document.querySelector('.match')!.classList.toggle('waiting', on);
    document.getElementById('overlay')!.innerHTML = on ? lineupPanel(lineupView(this.game.view()!, this.game.match!), this.cup(), this.game.team ? '' : plotLine(this.game.view()!)) : '';
  }
  private cup(): string { const m = this.game.match!; return this.game.quick ? 'Amistoso' : competitionName(this.game.view()!, m.competitionId, m.teams.local.clubId); }
  /** De las alineaciones al campo: con la salida de los equipos o directo al saque. */
  begin(walk: boolean): void {
    if (!this.waiting) return;
    this.wait(false);
    if (this.desk.toss(() => { this.waiting = false; this.begin2(walk); })) { this.waiting = true; return; }
    this.begin2(walk);
  }
  private begin2(walk: boolean): void {
    const m = this.game.match!;
    const h = hudView(this.game.view()!, m);
    this.cinema.play(walk ? [openingFilm(m, h.home.name, h.away.name, this.cup())] : [], () => { this.resume(); this.sound.whistle(); });
  }
  /** Respuesta de quien lleva el brazalete. */
  captain(id: string): void { const left = this.desk.answer(id); if (left) { this.news = left; this.seen = this.game.match!.events.length; } }
  skipFilm(): void { this.cinema.skip(); }
  /** Se vuelve al partido desde negro. */
  private resume(): void { this.dark = 1; this.pending = 0; this.last = performance.now(); this.controls.clear(); this.rival?.clear(); }
  /** Tarjetas primero; después, los cambios de cada equipo juntos. */
  private show(events: MatchEvent[]): void {
    const m = this.game.match!;
    const fight = events.find((e) => e.type === 'rina');
    if (fight) { this.sound.whistle(2); this.sound.gasp(); }
    // Tras una riña, solo las tarjetas que más pesan: si no, sería un desfile.
    const shown = events.filter((e) => e.type === 'amarilla' || e.type === 'roja').sort((a, b) => (fight ? Number(b.type === 'roja') - Number(a.type === 'roja') : 0)).slice(0, fight ? 2 : 9);
    const cards = [fight ? brawlFilm(m, fight) : null, ...shown.map((e) => cardFilm(m, e))];
    const changes = (['local', 'visitante'] as const).map((side) => { const list = events.filter((e) => e.type === 'cambio' && e.side === side); return list.length ? changeFilm(m, list, this.turn++) : null; });
    const call = this.call;
    this.call = null;
    this.cinema.play([call, ...cards, ...changes].filter((f) => f !== null), () => this.resume());
  }
  unmount(): void {
    cancelAnimationFrame(this.raf);
    this.talk?.stop();
    this.after?.stop();
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onHide);
    this.controls.enabled = false;
    if (this.rival) this.rival.enabled = false;
    this.controls.clear();
    this.sound.silence(); this.crowd?.leave();
  }
  private resize(): void {
    const el = document.querySelector('.match');
    if (el) this.scene.resize(el.clientWidth, el.clientHeight, window.devicePixelRatio || 1, isTouch());
    this.still = false;
  }

  private frame(now: number): void {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    // Detrás de un panel basta con la mitad de dibujos.
    if (!this.pace.ready(now, this.waiting || this.ended ? 30 : 60)) return;
    const state = this.game.view();
    if (!state || !this.game.match) return;
    let match = this.mine;
    const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000));
    this.last = now;
    if (this.replay >= 0) { this.drawReplay(dt); return; }
    if (this.talk) return;
    if (match.phase === 'descanso' && !this.paused && match.phaseTimer < 0.9 && !this.net && !this.game.team && halftimeDue(state, match)) { this.locker(state, match); return; }
    if (this.cinema.on) {
      if (this.controls.read(TICK, true, false).command || this.controls.brief) this.cinema.skip();
      if (this.cinema.on) { this.cinema.frame(match, this.visuals, dt); return; }
    }
    const running = !this.paused && !this.ended && !this.waiting;
    const held = this.freeze > 0;
    this.freeze = Math.max(0, this.freeze - dt);
    const flow = !running || held ? 0 : dt;
    if (running) {
      this.pending = Math.min(this.pending + flow * this.speed, TICK * maxTicksPerFrame * this.speed);
      while (this.pending >= TICK && this.freeze <= 0 && this.sync?.ready !== false) { this.pending -= TICK; this.stalled = 0; this.step(); }
      match = this.mine;
      if (this.sync?.ready === false) this.stalled += dt;
      if (this.stalled > 0.6) this.toast('Esperando al otro celular…');
    }
    // Las escenas entran cuando la pantalla ya está en negro.
    if ((this.news.length || this.call) && !this.ended && this.replay < 0 && ((match.phase === 'balon-parado' && match.staged) || match.phase === 'saque-centro')) {
      const news = this.news;
      this.news = [];
      this.show(news);
      if (this.cinema.on) return;
    }
    this.spot = direct(this.scene, match, dt, this.spot);
    this.scene.fade = this.dark; this.scene.charge = this.controls.power;
    showPower(this.controls.power);
    if (this.duo) showPower(this.rival!.power, '2');
    if (!this.paused || !this.still) this.scene.draw(match, this.visuals, this.paused ? 0 : this.ended ? dt : flow, this.paused ? 0 : dt);
    this.still = this.paused;
    if (!this.paused) this.dark = Math.max(0, this.dark - dt / FADE.fadeIn);
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.1;
      this.scene.zone = zoneHint(match);
      this.scene.offside = offsideHint(match);
      this.scene.nextId = nextHint(match);
      updateHud(hudView(state, match), aimedPads(match, match.controlledPlayerId, this.scene.pointing ?? { x: 0, y: 0 }));
      if (this.duo) padLabels(padFor(match, match.secondPlayerId ?? null), true, '2');
      const goal = this.game.team || state?.phase === 'despedida' ? null : liveGoal(state, match);
      updateGoal(dareView(this.game.dare) ?? goal);
      if (this.game.dare && this.game.dare.state !== this.dared) this.dareTurn(this.game.dare.state);
      if (goal?.done && goal.sure && !this.goalDone) { this.goalDone = true; this.toast('🎯 Objetivo cumplido'); }
      const note = this.game.team ? null : this.notes.next(match);
      if (note?.title) this.banner(note.title, note.text); else if (note) this.toast(note.text);
      this.scene.minimap(document.getElementById('minimap') as HTMLCanvasElement, match, this.visuals);
      const heat = this.scene.camera.tension;
      this.crowd.update(match, heat, dt, this.paused);
      document.querySelector('.board')?.classList.toggle('tense', heat > 0.5);
    }
    if (this.toastTimer > 0 && (this.toastTimer -= dt) <= 0) document.getElementById('toast')!.className = '';
    if (match.phase === 'final' && !this.ended) this.finish('Final del partido');
  }

  private step(): void {
    const m = this.game.match!;
    const me = m.players.find((p) => p.id === (this.net && !this.net.host ? m.secondPlayerId : m.controlledPlayerId));
    const owner = m.players.find((p) => p.id === m.ballOwnerId);
    const phase = m.phase;
    const doing = me?.action;
    const staged = m.staged;
    const added = m.added ?? null;
    let kick: MatchInput['command'] = null;
    const read = (c: Controls, p: typeof me) => {
      const incoming = p !== undefined && !owner && (m.pass?.toId === p.id || (m.pass?.side !== p.side && Math.hypot(m.ball.x - p.pos.x, m.ball.y - p.pos.y) < 2.5 && m.ball.z < 1.5));
      return c.read(TICK, p !== undefined && owner?.id === p.id, owner !== undefined && owner.side !== p?.side, incoming, looseFor(m, p));
    };
    const mine = read(this.controls, me);
    kick = mine.command;
    this.scene.pointing = penaltyArrow(this.mine) ?? mine.move;
    if (this.sync) this.sync.advance(mine);
    else this.game.tick(mine, this.rival ? read(this.rival, m.players.find((p) => p.id === m.secondPlayerId)) : undefined);
    if (phase === 'en-juego' && kick && owner && owner.id === me?.id && !m.ballOwnerId) this.kicked(m, kick);
    if (phase === 'en-juego') this.feel(m, owner?.id ?? null, me?.id ?? null);
    // Los remates en el aire no salen de los pies de nadie: suenan aparte.
    if (m.shot?.how && m.shot !== this.struck) {
      this.struck = m.shot;
      this.sound.shot(m.shot.how === 'cabezazo' ? 0.4 : 0.85);
      this.scene.impact(m, m.shot.how === 'cabezazo' ? 0.4 : 0.9);
      if (m.shot.how === 'chilena') { this.toast('¡Chilena!'); this.sound.gasp(); }
    }
    if (me && doing !== 'regate' && me.action === 'regate') { this.sound.swerve(); this.scene.clash(me.pos.x, me.pos.y, 0.1, '#c8f04b', 1.1); }
    if (m.added && added === null) { this.toast(`Tiempo añadido: +${m.added}`, 'added'); this.sound.whistle(); }
    // La repetición no cruza un fundido.
    if (m.staged && !staged) this.frames = [];
    const tail = m.phase === 'gol' && m.phaseTimer < GOAL - REPLAY_TAIL;
    if (m.tick % 2 === 0 && !tail) { this.frames.push(capture(m)); if (this.frames.length > REPLAY_SECONDS * 30) this.frames.shift(); }
    if (phase !== m.phase) {
      if (m.phase === 'descanso') { this.sound.whistle(2); this.banner('DESCANSO', ''); }
      else if (m.phase === 'saque-centro') { this.sound.whistle(); if (phase === 'descanso') this.dark = 1; }
      if (phase === 'gol') this.startReplay();
    }
    this.announce();
  }

  /** Tu golpeo: aro y estela del color del botón. */
  private kicked(m: MatchState, c: NonNullable<MatchInput['command']>): void {
    if (c.type !== 'pase' && c.type !== 'elevado' && c.type !== 'tiro') return;
    this.scene.juice.kick(m.ball, c.type, c.power ?? 0.3);
  }

  /** Respuesta de cada contacto: pausa, sonido y partículas según la fuerza. */
  private feel(m: MatchState, before: string | null, meId: string | null): void {
    const after = m.ballOwnerId;
    const speed = Math.hypot(m.ball.vx, m.ball.vy, m.ball.vz);
    const mine = before === meId || after === meId;
    if (before && !after) {
      const power = Math.min(1, Math.max(0.1, (speed - 8) / 24));
      if (m.shot?.shooterId === before) {
        this.sound.shot(power);
        this.scene.impact(m, power);
      } else { this.sound.pass(power); this.scene.impact(m, power * 0.35); }
    } else if (before && after && before !== after) {
      this.sound.tackle();
      this.scene.clash(m.ball.x, m.ball.y, 0.3, '#fff6dd');
      if (mine) this.freeze = 0.05;
    }
  }

  private warned = -1;
  private readonly notes = new MatchNotes();
  private dared = '';
  /** Salta un reto, o se resuelve. */
  private dareTurn(state: string): void {
    this.dared = state;
    if (state === 'vivo') this.banner('¡RETO!', dareView(this.game.dare)!.text.replace(/^Reto: ./, (t) => t.slice(-1).toUpperCase()));
    else this.toast(state === 'hecho' ? '⚡ ¡Reto superado!' : 'El reto se te escapó');
  }
  private announce(): void {
    const m = this.mine;
    const mySide = hudView(this.game.view()!, m).side;
    const fresh = m.events.slice(this.seen).filter((e) => e.type === 'amarilla' || e.type === 'roja' || e.type === 'cambio' || e.type === 'rina');
    this.news.push(...fresh);
    const flag = m.events.slice(this.seen).findLast((e) => e.type === 'fuera-de-juego');
    if (flag) { this.frames.push(capture(m)); this.call = offsideFilm(m, flag, this.frames); }
    for (const e of newEvents(m, this.seen)) {
      if (e.duo) this.toast('🤝 ¡Gol de los socios!');
      if (e.type === 'gol') { this.banner(e.side !== mySide ? 'Gol rival' : e.how === 'chilena' ? '¡GOLAZO DE CHILENA!' : e.how === 'volea' ? '¡GOLAZO!' : '¡GOOOL!', `${e.who} ${hudView(this.game.view()!, m).clock}'`, false, e.side !== mySide); this.sound.goal(e.side === mySide, false); }
      else if (e.type === 'poste') { this.toast(e.text); this.sound.post(); this.scene.clash(m.ball.x, m.ball.y, m.ball.z, '#ffd166', 2.2); }
      else if (e.type === 'parada') { this.toast(`${e.text} · ${e.who}`, e.type); this.sound.save(); this.scene.clash(m.ball.x, m.ball.y, m.ball.z, '#ffffff', 2); }
      else if (e.type === 'falta' || e.type === 'fuera-de-juego') { this.sound.whistle(); this.toast(e.text); }
      else if (e.text) this.toast(`${e.text} · ${e.who}`, e.type);
    }
    this.seen = m.events.length; if (fresh.length) this.desk.call(fresh);
    if (m.coach?.warned && m.coach.warned.at !== this.warned) { this.warned = m.coach.warned.at; this.toast(HOOK_WARNING[m.coach.warned.why]); }
    if (m.userId && !m.controlledPlayerId && !this.ended && !this.news.length) {
      // Expulsado o sustituido: el resto se juega solo.
      const off = !m.players.some((p) => p.id === m.userId);
      const why = m.events.findLast((e) => e.type === 'cambio' && e.outId === m.userId)?.why;
      if (off) { this.game.fastForward(); this.finish(why ? `El DT te cambió: ${HOOK_TEXT[why].toLowerCase()}` : 'Te vas al vestuario antes de tiempo'); }
    }
  }

  /** Al vestuario: el partido espera hasta que vuelves. */
  private locker(state: NonNullable<Game['state']>, m: MatchState): void {
    this.controls.enabled = false;
    this.talk = new LiveTalk(document.getElementById('overlay')!, halftimeView(state, m), {
      say: (id, fresh) => this.game.say(id, fresh), door: () => this.sound.door(), cheer: () => this.sound.roar(),
      done: () => { this.talk = null; this.controls.enabled = true; m.phaseTimer = Math.min(m.phaseTimer, 0.05); this.resume(); },
    });
  }
  giveShirt(): void { if (!this.after || this.game.gave) return; this.game.gave = true; this.after.shirt(); this.sound.roar(); }
  private startReplay(): void { if (this.frames.length > 40) { this.replay = 0; this.banner('REPETICIÓN', isTouch() ? 'Toca Pase para saltar' : hint('Espacio para saltar'), true); } }
  private drawReplay(dt: number): void {
    const m = this.game.match!;
    // La repetición corre a media velocidad y casi se para cuando el balón llega a puerta.
    const strike = this.frames.length - (REPLAY_TAIL + 0.5) * 30;
    this.scene.zone = this.scene.offside = this.scene.nextId = this.scene.charge = null;
    const speed = this.replay > strike ? 0.28 : 0.6;
    this.replay += dt * 30 * speed;
    const f = this.frames[Math.floor(this.replay)];
    const skip = this.controls.read(TICK, true, false).command !== null || this.controls.brief;
    // El final de la repetición se va a negro, y se abre con el balón en el centro.
    const left = (this.frames.length - this.replay) / (30 * speed);
    if (!f || skip) { this.dark = 1; this.replay = -1; this.frames = []; this.scene.camera.focus = null; document.getElementById('banner')!.className = ''; this.controls.clear(); return; }
    this.scene.camera.focus = { x: f.ball.x, y: f.ball.y, view: 27 };
    this.scene.fade = Math.max(0, 1 - left / FADE.fadeOut);
    this.scene.draw(replayState(m, f), this.visuals, dt * speed, dt);
  }

  setPaused(on: boolean): void {
    if (this.talk || this.ended || this.waiting || this.cinema.on || this.replay >= 0) return;
    this.paused = on;
    this.controls.clear();
    document.getElementById('overlay')!.innerHTML = on ? this.panel?.() ?? pausePanel(hudView(this.game.view()!, this.mine), this.net !== null) : '';
  }
  finishNow(): void { if (this.net || this.talk) return; this.game.fastForward(); this.paused = false; this.replay = -1; this.finish('Final del partido'); }
  private finish(title: string): void {
    this.ended = true;
    this.sound.whistle(3);
    updateHud(hudView(this.game.view()!, this.mine));
    document.getElementById('banner')!.className = '';
    const [state, m, overlay] = [this.game.view()!, this.mine, document.getElementById('overlay')!];
    this.talk?.stop(); this.talk = null;
    if (this.game.needsShootout()) overlay.innerHTML = endPanel(hudView(state, m), title, true);
    else this.after = new LiveAfter(overlay, hudView(state, m), afterView(state, m, this.game.team), m.pitch, title);
    overlay.querySelector<HTMLButtonElement>('.btn.go')?.focus();
  }

  private toast(text: string, kind = ''): void {
    const el = document.getElementById('toast')!;
    el.textContent = text;
    el.className = `on ${kind}`;
    this.toastTimer = 1.8;
  }
  private readonly banner = showBanner;
}
