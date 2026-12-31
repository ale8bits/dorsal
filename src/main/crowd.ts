import { CrowdBrain, type Shout } from '../app/crowd.ts';
import type { Sound } from '../platform/sound.ts';
import type { MatchState } from '../types/index.ts';

/** Pone voz a la grada: lo que decide `CrowdBrain`, con el volumen de la gente que cabe en ese campo. */
export class Crowd {
  private readonly brain: CrowdBrain;
  private readonly sound: Sound;
  private readonly size: number;
  private rest = 0;
  constructor(sound: Sound, m: MatchState, size: number) { this.sound = sound; this.size = size; this.brain = new CrowdBrain(m); }

  update(m: MatchState, tension: number, dt: number, paused: boolean): void {
    const mood = this.brain.read(m, tension, paused ? 0 : dt);
    if (paused) { this.sound.excitement(0); return; }
    this.sound.excitement(mood.level * this.size);
    for (const s of mood.shouts) this.shout(s);
    this.rest = Math.max(0, this.rest - dt);
    if (m.phase !== 'en-juego') return;
    // En un campo de barrio no hay fondo que cante: solo palmas y voces sueltas.
    if (mood.humor === 'canto' && this.size > 0.5) this.sound.chant(m.teams.local.clubId, mood.heat);
    else if (mood.humor === 'palmas' && this.rest === 0) { this.sound.push(this.size); this.rest = 6.5; }
    else if (mood.humor !== 'canto') this.sound.hushChant();
  }
  private shout(s: Shout): void {
    const k = this.size;
    if (s === 'gol') this.sound.roar(k);
    else if (s === 'gol-visita') this.sound.groan(k);
    else if (s === 'uy') this.sound.gasp(k);
    else if (s === 'alivio') this.sound.relief(k);
    else if (s === 'aplauso') this.sound.applause(k);
    else if (s === 'pitos') this.sound.jeer(k, false);
    else if (s === 'bronca') this.sound.jeer(k, true);
    else if (k > 0.5) this.sound.ole(k);
  }
}
