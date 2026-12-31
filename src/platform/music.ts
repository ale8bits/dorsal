import type { Sound } from './sound.ts';

/** Acordes como semitonos sobre la tónica. */
interface Track { bpm: number; root: number; chords: number[][]; bass: number[]; kick: number[]; snare: number[]; hat: number[]; scale: number[]; swing: number }
const TRACKS: Track[] = [
  { bpm: 88, root: 45, swing: 0.16, chords: [[0, 3, 7, 10], [5, 8, 12, 15], [10, 14, 17, 20], [3, 7, 10, 14]], bass: [0, 6, 8, 14], kick: [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], scale: [0, 3, 5, 7, 10, 12, 15] },
  { bpm: 102, root: 43, swing: 0, chords: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], bass: [0, 3, 6, 8, 11, 14], kick: [0, 6, 8, 14], snare: [4, 12], hat: [2, 6, 10, 14], scale: [0, 2, 4, 7, 9, 12, 14] },
  { bpm: 76, root: 41, swing: 0.1, chords: [[0, 7, 10, 15], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 22]], bass: [0, 10], kick: [0, 10], snare: [8], hat: [0, 4, 8, 12, 14], scale: [0, 3, 7, 10, 12, 15, 19] },
];
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Música de los menús, compuesta sobre la marcha: base, bajo, acordes y una melodía que cambia cada vuelta. */
export class Music {
  private readonly sound: Sound;
  private timer = 0;
  private bus: GainNode | null = null;
  private track = TRACKS[Math.floor(Math.random() * TRACKS.length)]!;
  private step = 0;
  private at = 0;
  private phrase: (number | null)[] = [];
  off = false;

  constructor(sound: Sound) { this.sound = sound; }
  play(): void {
    const ctx = this.sound.context();
    if (!ctx || this.off || this.sound.muted) { this.stop(); return; }
    if (this.timer) return;
    this.bus ??= ctx.createGain();
    this.bus.disconnect();
    this.bus.connect(ctx.destination);
    this.bus.gain.cancelScheduledValues(ctx.currentTime);
    this.bus.gain.setTargetAtTime(0.5, ctx.currentTime, 0.6);
    this.at = ctx.currentTime + 0.08;
    this.step = 0;
    this.timer = window.setInterval(() => this.schedule(ctx), 120);
  }
  stop(): void {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = 0;
    const ctx = this.sound.context();
    if (ctx && this.bus) this.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.18);
    this.track = TRACKS[(TRACKS.indexOf(this.track) + 1) % TRACKS.length]!;
  }

  private schedule(ctx: AudioContext): void {
    // Pestaña dormida: se retoma desde ahora, sin amontonar notas.
    if (this.at < ctx.currentTime - 0.5) this.at = ctx.currentTime + 0.05;
    const beat = 60 / this.track.bpm / 4;
    while (this.at < ctx.currentTime + 0.4) {
      this.beat(ctx, this.step, this.at + (this.step % 2 ? beat * this.track.swing : 0), beat);
      this.at += beat;
      this.step++;
    }
  }
  private beat(ctx: AudioContext, step: number, t: number, beat: number): void {
    const k = this.track;
    const s = step % 16;
    const bar = Math.floor(step / 16);
    const chord = k.chords[bar % k.chords.length]!;
    if (step % 128 === 0) this.phrase = Array.from({ length: 16 }, (_, i) => (Math.random() < (i % 4 === 0 ? 0.7 : 0.25) ? k.scale[Math.floor(Math.random() * k.scale.length)]! : null));
    if (k.kick.includes(s)) this.note(ctx, t, 110, 0.22, 0.5, 'sine', 40);
    if (k.snare.includes(s)) this.sound.hiss(this.bus!, t, 1900, 0.14, 0.16);
    if (k.hat.includes(s)) this.sound.hiss(this.bus!, t, 8200, 0.04, s % 4 ? 0.05 : 0.08);
    if (k.bass.includes(s)) this.note(ctx, t, hz(k.root - 12 + chord[0]!), beat * 2.4, 0.26, 'triangle');
    if (s === 0 || s === 10) for (const c of chord) this.note(ctx, t, hz(k.root + 12 + c), beat * (s ? 5 : 9), 0.042, 'triangle');
    const melody = bar % 8 >= 2 ? this.phrase[s] : null;
    if (melody !== null && melody !== undefined) this.note(ctx, t, hz(k.root + 24 + melody), beat * 3, 0.05, 'sine');
  }
  private note(ctx: AudioContext, t: number, freq: number, length: number, volume: number, type: OscillatorType, to = freq): void {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + length * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(this.bus!);
    o.start(t); o.stop(t + length + 0.02);
  }
}
