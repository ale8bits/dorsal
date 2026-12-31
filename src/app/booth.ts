import { surname } from '../config/names.ts';
import { CALLS, SPOKEN, type CallId } from '../data/commentary.ts';
import type { MatchEvent, MatchPlayer, MatchState, Side } from '../types/index.ts';

/** Una frase lista para decirse. `weight`: cuánto importa; `ttl`: segundos que sigue teniendo sentido; `heat`: 0 calma, 1 grito. */
export interface Call { id: CallId; text: string; weight: number; ttl: number; heat: number }
/** Peso, segundos de vida y calor de cada tipo de frase. */
const RULE: Partial<Record<CallId, readonly [number, number, number]>> = {
  inicio: [6, 5, 0.3], segunda: [5, 4, 0.2], descanso: [8, 9, 0.2], final: [10, 12, 0.5], 'final-empate': [10, 12, 0.3], asiste: [8, 9, 0.4], doblete: [8.5, 9, 0.6], 'hat-trick': [8.8, 9, 0.9],
  parada: [6, 2.4, 0.8], 'parada-penalti': [9, 4, 1], 'parada-racha': [6.5, 3, 0.8], poste: [7, 2.6, 0.9], fuera: [3, 2, 0.4], 'clara-fallada': [5, 2.4, 0.7], 'falta-peligro': [6, 4, 0.4], 'falta-lejos': [2, 2, 0.1], penalti: [9, 5, 1], corner: [3, 3, 0.2],
  amarilla: [6, 6, 0.3], 'segunda-amarilla': [8.4, 8, 0.8], roja: [8.6, 8, 0.9], 'fuera-de-juego': [5, 3, 0.2], rina: [7, 5, 0.6], lesion: [5, 5, 0.1], cambio: [4, 6, 0.1], anadido: [5, 5, 0.2],
  toca: [1.5, 1.1, 0.15], 'toca-area': [4, 0.9, 0.7], regate: [3, 1.2, 0.5], dominio: [1, 3, 0.1], apretado: [2, 5, 0.3], goleada: [2, 5, 0.2],
};
const GOAL = [9.5, 6, 1] as const;
const NUMBERS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
const word = (n: number): string => NUMBERS[n] ?? String(n);
/** Partículas que van con el apellido. */

/** El nombre como lo diría una voz: el apellido, con sus partículas. */
export function spoken(name: string): string {
  return SPOKEN[name] ?? surname(name);
}

/** Decide qué merece contarse. No sabe de voces: entrega la mejor frase cuando se la piden y olvida las que ya no vienen a cuento. */
export class Booth {
  private queue: Call[] = [];
  private seen: number;
  private clock = 0;
  private quiet = 0;
  private phase: MatchState['phase'];
  private half: number;
  private owner: string | null = null;
  private piece: MatchState['setPiece'] = null;
  private shot: MatchState['shot'] = null;
  private lead = 0;
  private readonly told = new Set<string>();
  private readonly last = new Map<CallId, number>();
  private readonly stars: ReadonlySet<string>;
  private readonly names: Record<Side, string>;
  constructor(m: MatchState, names: Record<Side, string>) {
    this.names = names;
    this.seen = m.events.length;
    this.phase = m.phase; this.half = m.half;
    this.lead = m.teams.local.goals - m.teams.visitante.goals;
    // Se nombra a quien la gente ha venido a ver: tú y los dos mejores de cada lado.
    const level = (p: MatchPlayer): number => Object.values(p.skill).sort((a, b) => b - a).slice(0, 5).reduce((n, v) => n + v, 0) / 5 + (['DC', 'EI', 'ED', 'MCO'].includes(p.position) ? 4 : 0);
    const best = (side: Side) => m.players.filter((p) => p.side === side && p.position !== 'POR').sort((a, b) => level(b) - level(a)).slice(0, 2).map((p) => p.id);
    this.stars = new Set([...best('local'), ...best('visitante'), ...(m.userId ? [m.userId, 'nemesis'] : [])]);
    if (m.tick === 0) this.say('inicio', { team: names.local, other: names.visitante });
  }

  /** La frase que toca ahora; sale de la cola. */
  next(): Call | null {
    if (!this.queue.length) return null;
    const best = this.queue.reduce((a, b) => (b.weight > a.weight ? b : a));
    this.queue = this.queue.filter((c) => c !== best && c.weight > 4);
    this.quiet = 0;
    return best;
  }

  /** Mira el partido y apunta lo que ha pasado desde la última vez. */
  watch(m: MatchState, dt: number): void {
    this.clock += dt; this.quiet += dt;
    for (const c of this.queue) c.ttl -= dt;
    this.queue = this.queue.filter((c) => c.ttl > 0);
    for (const e of m.events.slice(this.seen)) this.event(m, e);
    this.seen = m.events.length;
    if (m.phase !== this.phase) this.turn(m);
    this.phase = m.phase; this.half = m.half;
    this.pieces(m);
    if (m.phase === 'en-juego') this.play(m);
    this.owner = m.ballOwnerId;
  }

  private say(id: CallId, fill: Record<string, string> = {}, rule: readonly [number, number, number] = RULE[id] ?? GOAL): void {
    const list = CALLS[id];
    // La siguiente de la lista: así ninguna se repite hasta que han salido todas.
    const turn = (this.last.get(id) ?? Math.floor((this.names.local.length * 7 + this.names.visitante.length * 3 + id.length) % list.length)) + 1;
    this.last.set(id, turn);
    const text = list[turn % list.length]!.replace(/\{(\w+)\}/g, (_, k: string) => fill[k] ?? '');
    this.queue.push({ id, text: text[0]!.toUpperCase() + text.slice(1), weight: rule[0], ttl: rule[1], heat: rule[2] });
  }
  /** ¿Queda poco? */
  private late(m: MatchState, from: number): boolean { return m.half === 2 && m.clock / Math.max(1, m.halfSeconds) > from; }
  private once(key: string): boolean { if (this.told.has(key)) return false; this.told.add(key); return true; }
  private score(m: MatchState): string { return `${this.names.local}, ${word(m.teams.local.goals)}. ${this.names.visitante}, ${word(m.teams.visitante.goals)}`; }

  private event(m: MatchState, e: MatchEvent): void {
    const people = [...m.players, ...m.teams.local.replaced, ...m.teams.visitante.replaced];
    const of = (id: string | null | undefined): string => { const p = people.find((x) => x.id === id); return p ? spoken(p.name) : ''; };
    const who = of(e.playerId);
    const other: Side = e.side === 'local' ? 'visitante' : 'local';
    const fill = { who: who || `el jugador de ${this.names[e.side]}`, team: this.names[e.side], other: this.names[other] };
    const minutes = this.late(m, 0.88);
    if (e.type === 'gol') {
      const lead = m.teams.local.goals - m.teams.visitante.goals;
      const mine = e.side === 'local' ? lead : -lead;
      const count = m.events.filter((x) => x.type === 'gol' && x.playerId === e.playerId && x.side === e.side).length;
      const behind = this.told.has(`atras-${e.side}`);
      this.queue = [];
      this.say(e.how === 'chilena' ? 'gol-chilena' : e.how === 'volea' ? 'gol-volea' : m.penalty || this.piece?.type === 'penalti' ? 'gol-penalti' : mine === 0 ? 'gol-empata' : mine === 1 && minutes ? 'gol-tarde' : mine === 1 && behind ? 'gol-remonta' : e.how === 'cabezazo' ? 'gol-cabeza' : 'gol', fill, GOAL);
      if (mine > 0) this.told.add(`atras-${other}`);
      if (count === 3) this.say('hat-trick', fill);
      else if (count === 2) this.say('doblete', { ...fill, score: this.score(m) });
      else if (e.assistId && of(e.assistId)) this.say('asiste', { help: of(e.assistId), score: this.score(m) });
      if (Math.abs(lead) === 4 && this.once('goleada')) this.say('goleada', fill, [2, 14, 0.2]);
      this.lead = lead;
    } else if (e.type === 'parada') {
      const n = m.events.filter((x) => x.type === 'parada' && x.playerId === e.playerId).length;
      if (m.penalty || this.piece?.type === 'penalti') this.say('parada-penalti', fill);
      else if (n >= 4 && this.once(`paradas-${e.playerId}-${n >> 1}`)) this.say('parada-racha', { ...fill, n: word(n) });
      else this.say('parada', fill);
    } else if (e.type === 'poste') this.say('poste', fill);
    else if (e.type === 'amarilla') this.say('amarilla', fill);
    else if (e.type === 'roja') this.say(e.second ? 'segunda-amarilla' : 'roja', fill);
    else if (e.type === 'fuera-de-juego') this.say('fuera-de-juego', fill);
    else if (e.type === 'rina') this.say('rina');
    else if (e.type === 'lesion') this.say('lesion', fill);
    else if (e.type === 'cambio' && who) this.say('cambio', fill);
  }
  private turn(m: MatchState): void {
    const { local, visitante } = m.teams;
    if (m.phase === 'descanso') this.say('descanso', { score: this.score(m) });
    else if (m.phase === 'final') {
      this.queue = [];
      if (local.goals === visitante.goals) this.say('final-empate', { score: this.score(m) });
      else this.say('final', { team: this.names[local.goals > visitante.goals ? 'local' : 'visitante'], score: this.score(m) });
    } else if (this.phase === 'descanso' || m.half !== this.half) this.say('segunda');
  }
  /** Faltas, córners y penaltis: se cuentan al colocarse, con quien va a sacar. */
  private pieces(m: MatchState): void {
    const k = m.setPiece;
    if (k && (k.type !== this.piece?.type || k.at.x !== this.piece.at.x || k.at.y !== this.piece.at.y)) {
      const goal = k.side === 'local' ? 1 : -1;
      const far = Math.hypot(m.pitch.length / 2 * goal - k.at.x, k.at.y);
      const taker = m.players.find((p) => p.id === (m.takerId ?? m.penalty?.takerId));
      const fill = { team: this.names[k.side], who: taker ? spoken(taker.name) : this.names[k.side] };
      if (k.type === 'penalti') this.say('penalti', fill);
      else if (k.type === 'falta') this.say(far < 30 ? 'falta-peligro' : 'falta-lejos', fill);
      else if (k.type === 'corner') this.say('corner', fill);
      else if (k.type === 'puerta' && this.shot && this.shot.side !== k.side) {
        const shooter = m.players.find((p) => p.id === this.shot!.shooterId);
        if (shooter) this.say(this.shot.xg > 0.3 ? 'clara-fallada' : 'fuera', { who: spoken(shooter.name) });
      }
      this.shot = null;
    }
    if (k || m.phase === 'en-juego' && m.ballOwnerId) this.piece = k;
    if (m.shot) this.shot = m.shot;
    if (m.added && this.once(`anadido-${m.half}`)) this.say('anadido', { n: m.added === 1 ? 'un minuto' : `${word(m.added)} minutos` });
  }
  /** Con el balón rodando: quién la tiene, si es de los que importan, y algún comentario cuando hay silencio. */
  private play(m: MatchState): void {
    const p = m.players.find((x) => x.id === m.ballOwnerId);
    if (p && p.id !== this.owner && this.stars.has(p.id)) {
      const goal = p.side === 'local' ? 1 : -1;
      const near = m.pitch.length / 2 - p.pos.x * goal;
      if (near < 17 && Math.abs(p.pos.y) < 20 && this.quiet > 3) this.say('toca-area', { who: spoken(p.name) });
      else if (this.quiet > 7 && near < m.pitch.length * 0.6) this.say('toca', { who: spoken(p.name) });
    }
    if (this.quiet < 16) return;
    const late = this.late(m, 0.8);
    const side: Side = m.teams.local.stats.possessionSeconds > m.teams.visitante.stats.possessionSeconds ? 'local' : 'visitante';
    const total = m.teams.local.stats.possessionSeconds + m.teams.visitante.stats.possessionSeconds;
    const other: Side = side === 'local' ? 'visitante' : 'local';
    if (late && Math.abs(this.lead) <= 1 && this.once('apretado')) this.say('apretado');
    else if (total > 40 && m.teams[side].stats.possessionSeconds / total > 0.58 && this.once(`dominio-${m.half}`)) this.say('dominio', { team: this.names[side], other: this.names[other] });
  }
}
