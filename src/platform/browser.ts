import { BALANCE_CONFIG } from '../config/balance.ts';
import type { Mentality, MatchInput, Vec2 } from '../types/index.ts';
import { type ButtonName, LAYOUTS, type Scheme } from './keys.ts';

export type { ButtonName } from './keys.ts';

/** Si el navegador bloquea el almacenamiento, el juego sigue: solo no guarda. */
export const storage = {
  read(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } },
  write(key: string, text: string): boolean { try { if (text) localStorage.setItem(key, text); else localStorage.removeItem(key); return true; } catch { return false; } },
};

/** Lo que ofrece la app de Android; en un navegador no existe. */
export const nativeApp = (globalThis as { BallSZNApp?: { save(name: string, text: string): void; wide(on: boolean): void; netHost?(name: string): void; netSearch?(): void; netJoin?(address: string): void; netSend?(text: string): void; netClose?(): void; say?(text: string, rate: number, pitch: number): void; hush?(): void; canSay?(): boolean } }).BallSZNApp;

export function downloadText(name: string, text: string): void {
  if (nativeApp) { nativeApp.save(name, text); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function pickText(onText: (text: string) => void): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.onchange = () => { void input.files?.[0]?.text().then(onText); };
  input.click();
}

const MENTALITIES: Mentality[] = ['bus', 'defensiva', 'equilibrada', 'ofensiva', 'ultraofensiva'];
/** Ventana tras el último toque de B pidiéndola, y cuánto hay que mantenerlo para que sea un pase. */
const ASK = 0.35;
const HOLD = 0.16;
/** Lo mínimo que hay que mantener B o C con balón: un roce no suelta nada. Con A, menos de esto es el toque suave. */
const LEAST = 0.13;
/** Mando estándar: A pase, X tiro, Y filtrado, B centro, RT correr, LT proteger, RB efecto, LB cambiar, R3 regate. */
const PAD: (ButtonName | null)[] = ['pass', 'cross', 'shoot', 'through', 'switch', 'curl', 'shield', 'sprint', null, null, null, 'skill'];
/** Cuánto recuerda una orden dada un instante antes de recibir. */
const MEMORY = 0.5;
const { seconds: PASS_SECONDS } = BALANCE_CONFIG.match.passPower;

/** Teclado, mando y táctil → un MatchInput por tick. */
export class Controls {
  private readonly keys = new Set<string>();
  /** Pulsaciones tan cortas que empiezan y acaban entre dos lecturas. */
  private readonly taps = new Set<ButtonName>();
  private early: { command: NonNullable<MatchInput['command']>; left: number } | null = null;
  private readonly touch = new Set<ButtonName>();
  private readonly held = new Set<ButtonName>();
  private queue: NonNullable<MatchInput['command']>[] = [];
  touchMove: Vec2 = { x: 0, y: 0 };
  /** 0–1 mientras se mide un pase; null si no se está midiendo. Solo cuenta si empezaste a pulsar con el balón. */
  passCharge: number | null = null;
  /** Igual con el balón alto. */
  loftCharge: number | null = null;
  /** Y con el pase al espacio. */
  throughCharge: number | null = null;
  /** 0–1 mientras se carga el tiro. */
  charge = 0;
  enabled = false;
  /** Hubo un toque demasiado corto para jugar: solo sirve para saltar escenas. */
  brief = false;
  /** Esa pulsación de tiro ya fue una barrida: no carga nada hasta soltarla. */
  private spent = false;
  /** La pulsación de tiro empezó con el balón ya en el pie. */
  private mine = false;
  /** Segundos en los que B sigue siendo «pídela», aunque el balón ya sea tuyo. */
  private asking = 0;
  private asked = false;
  private heldPass = 0;
  private owned = false;
  onPause: () => void = () => {};

  scheme: Scheme;

  constructor(scheme: Scheme = LAYOUTS.wasd) {
    this.scheme = scheme;
    window.addEventListener('keydown', (e) => {
      if (!this.enabled || e.target instanceof HTMLInputElement) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) this.onPause(); return; }
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      if (this.scheme.mentality && !e.repeat && /^Digit[1-5]$/.test(e.code)) this.queue.push({ type: 'mentalidad', value: MENTALITIES[Number(e.code[5]) - 1]! });
      this.keys.add(e.code);
      const name = this.scheme.keys[e.code];
      if (!e.repeat && name) this.taps.add(name);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.clear());
  }
  clear(): void { this.keys.clear(); this.touch.clear(); this.held.clear(); this.taps.clear(); this.early = null; this.asking = this.heldPass = 0; this.asked = false; this.spent = false; this.queue = []; this.charge = 0; this.touchMove = { x: 0, y: 0 }; this.passCharge = this.loftCharge = this.throughCharge = null; }
  /** Lo que se está cargando ahora mismo, para enseñar la barra. */
  get power(): { kind: 'pase' | 'elevado' | 'tiro'; k: number } | null {
    return this.charge > 0 ? { kind: 'tiro', k: this.charge } : this.loftCharge !== null ? { kind: 'elevado', k: this.loftCharge } : this.throughCharge !== null ? { kind: 'pase', k: this.throughCharge } : this.passCharge !== null ? { kind: 'pase', k: this.passCharge } : null;
  }
  press(name: ButtonName, down: boolean): void { if (down) { this.touch.add(name); this.taps.add(name); } else this.touch.delete(name); }
  command(c: NonNullable<MatchInput['command']>): void { this.queue.push(c); }

  /**
   * `loose`: el balón no es de nadie; el botón de tiro carga la barra y remata al llegar.
   * `owns`: tienes el balón. `rivalHas`: lo tiene el rival. `incoming`: te llega un pase.
   * El mismo botón hace lo que toca; con el balón en camino, la orden espera y sale al primer toque.
   */
  read(dt: number, owns: boolean, rivalHas: boolean, incoming = false, loose = false): MatchInput {
    const { keys, move: [left, right, up, down] } = this.scheme;
    const pad = !this.scheme.pad ? null : navigator.getGamepads?.().find((p) => p?.connected) ?? null;
    const now = new Set<ButtonName>([...this.touch, ...this.taps]);
    this.taps.clear();
    for (const code of this.keys) if (keys[code]) now.add(keys[code]);
    pad?.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) now.add(PAD[i]); });

    const key = (codes: string[]) => codes.some((c) => this.keys.has(c));
    const move = {
      x: Number(key(right)) - Number(key(left)) + this.touchMove.x,
      y: Number(key(down)) - Number(key(up)) + this.touchMove.y,
    };
    if (pad && Math.hypot(pad.axes[0] ?? 0, pad.axes[1] ?? 0) > 0.22) { move.x += pad.axes[0]!; move.y += pad.axes[1]!; }
    const size = Math.hypot(move.x, move.y);
    if (size > 1) { move.x /= size; move.y /= size; }

    this.brief = false;
    const long = (charge: number, full: number) => { const ok = charge * full >= LEAST - 1e-6; if (!ok) this.brief = true; return ok; };
    const pressed = (b: ButtonName) => now.has(b) && !this.held.has(b);
    const send = (command: NonNullable<MatchInput['command']>) => { if (owns) this.queue.push(command); else this.early = { command, left: MEMORY }; };
    const ball = owns || incoming;
    // Quien venía pidiéndola a toques no la suelta al recibir: esos toques aún eran para pedir.
    const asked = this.asking > 0;
    this.asking = Math.max(0, this.asking - dt);
    if (pressed('pass')) {
      // El pase se mide con el balón en el pie; antes de recibir, B solo la pide.
      if (owns && asked) { this.asking = ASK; this.asked = true; }
      else if (owns) this.passCharge = 0;
      else { this.queue.push(rivalHas ? { type: 'entrada' } : { type: 'pedir-balon' }); if (!rivalHas) { this.asking = ASK; this.asked = true; } }
    }
    if (owns && !this.owned && this.asking > 0) this.asking = Math.max(this.asking, ASK);
    const got = owns && !this.owned;
    this.owned = owns;
    // Si lo mantienes, ya es un pase de verdad: la barra empieza a cargar.
    if (!now.has('pass')) { this.asked = false; this.heldPass = 0; }
    else if (this.asked && owns && (this.heldPass += dt) > HOLD) { this.asked = false; this.heldPass = 0; this.asking = 0; this.passCharge = 0; }
    if (!owns) this.passCharge = null;
    if (this.passCharge !== null) {
      if (now.has('pass')) this.passCharge = Math.min(1, this.passCharge + dt / PASS_SECONDS);
      else { if (long(this.passCharge, PASS_SECONDS)) send({ type: 'pase', kind: 'raso', power: this.passCharge }); this.passCharge = null; }
    }
    if (pressed('through')) { if (owns) this.throughCharge = 0; else this.queue.push({ type: 'pedir-balon' }); }
    else if (got && now.has('through')) this.throughCharge = 0;
    if (!owns) this.throughCharge = null;
    if (this.throughCharge !== null) {
      if (now.has('through')) this.throughCharge = Math.min(1, this.throughCharge + dt / PASS_SECONDS);
      else { if (long(this.throughCharge, PASS_SECONDS)) send({ type: 'pase', kind: 'filtrado', power: this.throughCharge }); this.throughCharge = null; }
    }
    if (owns && (pressed('cross') || (got && now.has('cross')))) this.loftCharge = 0;
    if (!owns) this.loftCharge = null;
    if (this.loftCharge !== null) {
      if (now.has('cross')) this.loftCharge = Math.min(1, this.loftCharge + dt / PASS_SECONDS);
      else { if (long(this.loftCharge, PASS_SECONDS)) send({ type: 'elevado', power: this.loftCharge }); this.loftCharge = null; }
    }
    if (pressed('skill') && ball) send({ type: 'regate', long: now.has('sprint') });
    if (pressed('switch') && !owns) this.queue.push({ type: 'cambiar' });
    if (pressed('shoot') && loose && !owns) this.queue.push({ type: 'cabezazo', power: 0.3 });
    else if (pressed('shoot') && rivalHas) { this.queue.push({ type: 'barrida' }); this.spent = true; }
    if (pressed('shoot')) this.mine = owns;
    if (this.spent) { this.charge = 0; this.spent = now.has('shoot'); }
    else if (now.has('shoot') && (ball || loose)) this.charge = Math.min(1, this.charge + dt / 0.75);
    else {
      if (this.charge > 0 && ball && long(this.charge, 0.75)) send({ type: 'tiro', power: Math.max(0.2, this.charge), curl: now.has('curl') ? 0.9 * (move.y >= 0 ? -1 : 1) : 0 });
      else if (this.brief && this.charge > 0 && owns && this.mine) this.queue.push({ type: 'tiro', power: 0, curl: 0, tap: true });
      this.charge = 0;
    }
    if (this.early) {
      if (owns) { this.queue.push(this.early.command); this.early = null; }
      else if ((this.early.left -= dt) <= 0) this.early = null;
    }
    this.held.clear();
    now.forEach((b) => this.held.add(b));
    return { move, sprint: now.has('sprint'), shield: now.has('shield'), press: now.has('pass') && !ball, passCharge: this.passCharge ?? 0, throughCharge: this.throughCharge ?? 0, loftCharge: this.loftCharge ?? 0, shotCharge: this.charge, command: this.queue.shift() ?? null };
  }
}
