import { chantOf } from './chants.ts';

/** Sonido sintetizado: nada que descargar. */
export class Sound {
  private ctx: AudioContext | null = null;
  private crowd: GainNode | null = null;
  private tense: BiquadFilterNode | null = null;
  private white: AudioBuffer | null = null;
  private nextChant = 0;
  muted = false;

  start(): void {
    if (this.muted) return;
    this.ctx ??= new AudioContext();
    void this.ctx.resume();
    if (this.crowd) return;
    const { ctx } = this;
    const make = (seconds: number, brown: boolean) => {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i++) {
        const n = Math.random() * 2 - 1;
        last = last * 0.96 + n * 0.04;
        data[i] = brown ? last * 5 : n;
      }
      return buffer;
    };
    this.white = make(2, false);
    const src = ctx.createBufferSource();
    src.buffer = make(3, true); src.loop = true;
    this.tense = ctx.createBiquadFilter();
    this.tense.type = 'bandpass'; this.tense.frequency.value = 620; this.tense.Q.value = 0.5;
    this.crowd = ctx.createGain();
    this.crowd.gain.value = 0;
    src.connect(this.tense).connect(this.crowd).connect(ctx.destination);
    src.start();
  }
  /** Rumor de la grada, 0–1. Sube de volumen y de tono, como la gente. */
  excitement(level: number): void {
    if (!this.ctx || !this.crowd || !this.tense) return;
    this.crowd.gain.setTargetAtTime(this.muted ? 0 : 0.02 + level * 0.18, this.ctx.currentTime, 0.3);
    this.tense.frequency.setTargetAtTime(520 + level * 420, this.ctx.currentTime, 0.3);
  }
  silence(): void { if (this.ctx && this.crowd) this.crowd.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2); }

  private tone(freq: number, to: number, length: number, volume: number, type: OscillatorType, delay = 0): void {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(this.ctx.destination);
    o.start(t); o.stop(t + length);
  }
  /** Ráfaga de ruido filtrado: césped, red, golpes, aire, público. `attack` en segundos. */
  private noise(freq: number, to: number, length: number, volume: number, attack = 0.002, delay = 0, q = 0.8): void {
    if (!this.ctx || !this.white || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    src.buffer = this.white; src.loop = true;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t, Math.random()); src.stop(t + length);
  }

  /** Toque corto y seco. */
  pass(power: number): void { this.tone(210, 90, 0.07, 0.1 + power * 0.12, 'sine'); this.noise(1500, 700, 0.05, 0.05); }
  /** Golpe hondo con chasquido y aire detrás. */
  shot(power: number): void {
    this.tone(170 + power * 50, 38, 0.17, 0.25 + power * 0.25, 'sine');
    this.noise(2600, 500, 0.08, 0.16 + power * 0.14);
    if (power > 0.55) this.noise(700, 260, 0.45, 0.07 * power, 0.08, 0.04);
  }
  tackle(): void { this.tone(120, 50, 0.12, 0.24, 'triangle'); this.noise(480, 200, 0.16, 0.16); }
  swerve(): void { this.noise(500, 1700, 0.17, 0.1, 0.05); }
  save(): void { this.tone(190, 80, 0.13, 0.26, 'triangle'); this.noise(900, 400, 0.1, 0.14); }
  post(): void { this.tone(1180, 1120, 0.6, 0.15, 'triangle'); this.tone(1870, 1800, 0.4, 0.07, 'sine'); this.tone(140, 60, 0.1, 0.2, 'sine'); }
  net(): void { this.noise(3400, 1300, 0.38, 0.14, 0.02); }
  /** «Uuuy» del público. */
  gasp(k = 1): void { this.noise(760, 380, 1.2, 0.16 * k, 0.16, 0.05, 1.8); this.noise(1150, 560, 1.1, 0.08 * k, 0.2, 0.05, 2.4); }
  roar(k = 1): void { this.noise(620, 1000, 3.4, 0.3 * k, 0.22, 0, 0.6); this.noise(1500, 1150, 2.6, 0.12 * k, 0.35, 0.05, 0.9); }
  /** Gol en contra: un «ooh» que se apaga, y al fondo lo celebran los que viajaron. */
  groan(k = 1): void { this.noise(430, 210, 2.1, 0.2 * k, 0.12, 0, 1.6); this.noise(1000, 1250, 2.2, 0.035 * k, 0.3, 0.35, 1.4); }
  /** Se salvó tu portería: aire que se suelta y algún aplauso. */
  relief(k = 1): void { this.noise(900, 420, 0.9, 0.1 * k, 0.08, 0, 1.4); this.applause(k * 0.5, 0.5); }
  applause(k = 1, delay = 0): void { for (let i = 0; i < 16; i++) this.noise(1500 + Math.random() * 900, 1000, 0.07, (0.075 - i * 0.003) * k, 0.003, delay + i * 0.085 + Math.random() * 0.06, 0.9); this.noise(2100, 1500, 1.6, 0.05 * k, 0.15, delay, 0.5); }
  /** Pitos; con `angry`, además, abucheo. */
  jeer(k = 1, angry = false): void {
    for (let i = 0; i < (angry ? 6 : 4); i++) { const f = 2300 + Math.random() * 900; this.tone(f, f * (1.06 + Math.random() * 0.12), 0.45 + Math.random() * 0.5, 0.014 * k, 'sine', Math.random() * 0.7); }
    if (angry) { this.noise(300, 230, 2.2, 0.22 * k, 0.25, 0, 2.2); this.noise(560, 430, 2, 0.08 * k, 0.25, 0.05, 2.6); }
  }
  /** «O-lé», uno por pase. */
  ole(k = 1): void { this.noise(420, 440, 0.2, 0.09 * k, 0.05, 0, 2.4); this.noise(650, 780, 0.42, 0.15 * k, 0.05, 0.17, 2); this.noise(1500, 1700, 0.36, 0.06 * k, 0.05, 0.19, 2.4); }
  /** Palmas a compás que se van acelerando, para empujar. */
  push(k = 1): void { let t = 0; for (let i = 0; i < 12; i++) { this.noise(1700, 1100, 0.1, (0.07 + i * 0.006) * k, 0.003, t); this.tone(82, 48, 0.12, 0.07 * k, 'sine', t); t += 0.55 - i * 0.03; } }
  /** Lo que sonaba termina y no se arranca otro cántico enseguida. */
  hushChant(): void { if (this.ctx) this.nextChant = Math.max(this.nextChant, this.ctx.currentTime + 2.5); }
  /** La grada canta lo suyo; con poca tensión, solo de vez en cuando. */
  chant(clubId: string, heat: number): void {
    const { ctx } = this;
    if (!ctx || this.muted || ctx.currentTime < this.nextChant) return;
    const c = chantOf(clubId);
    const volume = 0.35 + heat * 0.65;
    let t = 0.05;
    for (const [note, beats] of c.notes) { this.voices(c.root + note, t, beats * c.beat, volume); t += beats * c.beat; }
    for (const at of c.claps) { this.tone(82, 48, 0.16, 0.1 * volume, 'sine', at * c.beat); this.noise(1700, 1100, 0.12, 0.11 * volume, 0.003, at * c.beat); }
    this.nextChant = ctx.currentTime + c.length * c.beat + (heat > 0.5 ? 0 : 9);
  }
  /** Muchas gargantas: voces desafinadas pasadas por dos vocales. */
  private voices(midi: number, delay: number, length: number, volume: number): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.055 * volume, t + 0.07);
    g.gain.setValueAtTime(0.055 * volume, t + length * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    for (const [freq, q] of [[620, 3], [1080, 4]] as const) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      f.connect(g);
      for (const cents of [-22, -6, 11, 25]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
        o.detune.value = cents + (Math.random() - 0.5) * 10;
        o.connect(f); o.start(t); o.stop(t + length);
      }
    }
    g.connect(ctx.destination);
  }
  /** Latido: dos golpes graves, más fuertes con la tensión (0–1). */
  heart(k: number): void { this.tone(62, 40, 0.13, 0.1 + k * 0.16, 'sine'); this.tone(54, 36, 0.16, 0.07 + k * 0.12, 'sine', 0.2); }
  door(slam = false): void { this.noise(slam ? 300 : 700, 120, slam ? 0.3 : 0.45, slam ? 0.4 : 0.1, 0.01); this.tone(slam ? 90 : 140, 50, 0.2, slam ? 0.3 : 0.08, 'sine', slam ? 0 : 0.35); }
  ring(): void { for (let i = 0; i < 4; i++) this.tone(i % 2 ? 1180 : 1480, i % 2 ? 1180 : 1480, 0.11, 0.05, 'square', i * 0.13); }
  /** Con el juego en segundo plano, el sonido se apaga del todo. */
  sleep(on: boolean): void { if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume()); }
  context(): AudioContext | null { return this.ctx; }
  /** Golpe de ruido en un momento exacto, para la percusión de la música. */
  hiss(to: AudioNode, t: number, freq: number, length: number, volume: number): void {
    if (!this.ctx || !this.white) return;
    const src = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    src.buffer = this.white; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.7;
    g.gain.setValueAtTime(volume, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(f).connect(g).connect(to);
    src.start(t, Math.random()); src.stop(t + length);
  }
  whistle(times = 1): void { for (let i = 0; i < times; i++) { this.tone(2350, 2250, 0.24, 0.05, 'square', i * 0.34); this.tone(2420, 2300, 0.24, 0.05, 'square', i * 0.34); } }
  /** `crowd`: también se oye a la gente. En el partido de esto se encarga la grada. */
  goal(mine: boolean, crowd = true): void {
    this.net();
    if (mine) { if (crowd) this.roar(); [392, 523, 659, 784].forEach((f, i) => this.tone(f, f, 0.28, 0.07, 'square', 0.15 + i * 0.12)); }
    else { if (crowd) this.gasp(); [330, 294, 247].forEach((f, i) => this.tone(f, f, 0.28, 0.06, 'square', 0.15 + i * 0.12)); }
  }
}
