import type { MatchState, Side } from '../types/index.ts';

/** Lo que hace la grada en un momento dado. */
export type Shout = 'gol' | 'gol-visita' | 'uy' | 'alivio' | 'aplauso' | 'pitos' | 'bronca' | 'ole';
/** `canto`: canta; `palmas`: empuja con palmas; `murmullo`: nervios; `silencio`: ni eso. */
export type Humor = 'canto' | 'palmas' | 'murmullo' | 'silencio';
export interface CrowdMood { level: number; humor: Humor; heat: number; shouts: Shout[] }

const HUSH = 5;
const PARTY = 25;

/** La grada es del equipo local y reacciona a lo que pasa: marcador, minuto, quién la tiene y dónde. No sabe nada de sonido. */
export class CrowdBrain {
  private seen: number;
  private owner: string | null = null;
  private side: Side | null = null;
  /** Segundos que lleva seguidos con el balón el visitante, y pases seguidos de los de casa. */
  private away = 0;
  private passes = 0;
  private hush = 0;
  private party = 0;
  private lastBoo = 0;

  constructor(m: MatchState) { this.seen = m.events.length; }

  read(m: MatchState, tension: number, dt: number): CrowdMood {
    const shouts: Shout[] = [];
    const lead = m.teams.local.goals - m.teams.visitante.goals;
    const minute = (m.half - 1) * 45 + Math.min(45, m.clock / m.halfSeconds * 45);
    const late = minute > 75;
    this.hush = Math.max(0, this.hush - dt);
    this.party = Math.max(0, this.party - dt);
    this.lastBoo += dt;

    for (const e of m.events.slice(this.seen)) {
      const home = e.side === 'local';
      if (e.type === 'gol') { shouts.push(home ? 'gol' : 'gol-visita'); this.hush = home ? 0 : HUSH; this.party = home ? PARTY : 0; }
      else if (e.type === 'poste') shouts.push(home ? 'uy' : 'alivio');
      else if (e.type === 'parada') shouts.push(home ? 'aplauso' : 'uy');
      else if (e.type === 'roja' || e.type === 'amarilla') shouts.push(home ? 'bronca' : 'aplauso');
      else if (e.type === 'falta' && !home) shouts.push('pitos');
      else if (e.type === 'cambio' && home) shouts.push('aplauso');
      else if (e.type === 'rina') shouts.push('bronca');
    }
    this.seen = m.events.length;

    const owner = m.players.find((p) => p.id === m.ballOwnerId);
    if (owner && owner.id !== this.owner) {
      const kept = this.side === owner.side;
      this.passes = owner.side === 'local' ? (kept ? this.passes + 1 : 0) : 0;
      // Con el partido ganado, cada pase se canta.
      if (lead >= 2 && this.passes >= 4) shouts.push('ole');
      if (!kept) this.away = 0;
      this.owner = owner.id;
      this.side = owner.side;
    }
    const playing = m.phase === 'en-juego';
    if (playing && this.side === 'visitante') this.away += dt;
    // Si el rival la esconde, o si vas perdiendo de mucho, la gente pita.
    if (playing && this.lastBoo > 9 && ((this.side === 'visitante' && this.away > 9) || (lead <= -2 && this.side === 'local' && late))) { shouts.push('pitos'); this.lastBoo = 0; }

    // Cuánto se acerca el peligro y a qué portería.
    const near = Math.min(1, Math.abs(m.ball.x) / (m.pitch.length / 2)) ** 3;
    const attack = m.ball.x > 0 ? near : 0;
    const fear = m.ball.x < 0 ? near : 0;
    const penalty = m.penalty && m.penalty.stage !== 'tirado';
    const humor: Humor = this.hush > 0 || penalty ? 'silencio'
      : this.party > 0 || (lead > 0 && !fear) ? 'canto'
        : lead <= -2 ? 'murmullo'
          : late && lead <= 0 ? 'palmas'
            : lead < 0 || fear > 0.45 ? 'murmullo' : 'canto';
    const base = { canto: 0.2, palmas: 0.24, murmullo: 0.1, silencio: 0.03 }[humor];
    const level = Math.min(1, base + attack * 0.55 + fear * 0.22 + tension * 0.25 + (m.phase === 'gol' && this.party > 0 ? 0.4 : 0));
    return { level: humor === 'silencio' ? Math.min(level, 0.1) : level, humor, heat: this.party > 0 ? 1 : Math.min(1, tension * 0.6 + (late ? 0.35 : 0) + attack * 0.3), shouts };
  }
}
/** Cuánta gente hay: de unos padres en la banda a un estadio lleno. */
export const crowdSize = (tier: number): number => ({ 1: 1, 2: 0.9, 3: 0.75, 4: 0.6, 5: 0.28 }[tier] ?? 0.8);
