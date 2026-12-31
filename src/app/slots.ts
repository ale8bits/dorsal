import { BALANCE_CONFIG } from '../config/balance.ts';
import { loadCareer } from '../persistence/migrations.ts';
import { pack, unpack } from '../persistence/pack.ts';
import type { CareerState } from '../types/index.ts';
import { playerView, type ClubView } from './views.ts';

/** Lo que `platform` ofrece para guardar. Escribir vacío es borrar. */
export interface SavePort {
  read(key: string): string | null;
  write(key: string, text: string): boolean;
}
/** Lo que se ve de una carrera sin abrirla. */
export interface SlotCard { name: string; age: number; jersey: number; position: string; ovr: number; year: number; club: ClubView; retired: boolean; /** Carrera de mánager; `jobless`: sin equipo. */ manager?: { jobless: boolean; fame: number } }
interface Index { active: number; cards: (SlotCard | null)[] }

const { key: KEY, legacyKey: LEGACY, slots: COUNT } = BALANCE_CONFIG.save;
const INDEX = `${KEY}_ranuras`;
const cardOf = (st: CareerState): SlotCard => {
  const p = playerView(st);
  const m = st.manager;
  if (m) return { name: m.name, age: 0, jersey: 0, position: 'DT', ovr: Math.round(m.fame), year: st.season.year, club: p.club, retired: false, manager: { jobless: m.clubId === null, fame: Math.round(m.fame) } };
  return { name: p.name, age: p.age, jersey: p.jersey, position: p.position, ovr: p.ovr, year: st.season.year, club: p.club, retired: st.phase === 'retirado' };
};
const readCard = (text: string | null): SlotCard | null => {
  if (!text) return null;
  const r = loadCareer(text);
  try { return r.ok ? cardOf(r.state) : null; } catch { return null; }
};

/**
 * Cinco carreras. La que se juega vive entera en la clave de siempre, para no gastar más al guardar;
 * las otras duermen comprimidas, y una solo se aparta cuando su copia se ha leído entera de vuelta.
 */
export class Slots {
  private readonly save: SavePort;
  private index: Index | null = null;
  private seen = '';
  constructor(save: SavePort) { this.save = save; }

  private at(n: number): string { return `${KEY}_r${n}`; }
  private get data(): Index {
    if (this.index) return this.index;
    try {
      const raw = JSON.parse(this.save.read(INDEX) ?? '') as Index;
      if (Number.isInteger(raw.active) && raw.active >= 0 && raw.active < COUNT && Array.isArray(raw.cards) && raw.cards.length === COUNT) return this.index = raw;
    } catch { /* sin índice, o roto: se rehace mirando lo guardado */ }
    const cards = Array.from({ length: COUNT }, (_, n) => { const t = this.save.read(this.at(n)); return t ? readCard(unpack(t)) : null; });
    const active = Math.max(0, cards.indexOf(null));
    cards[active] = readCard(this.text());
    this.index = { active, cards };
    this.write();
    return this.index;
  }
  private write(): void {
    const text = JSON.stringify(this.index);
    if (text !== this.seen && this.save.write(INDEX, text)) this.seen = text;
  }
  /** La carrera en juego, tal como se guardó. */
  text(): string | null { return this.save.read(KEY) || this.save.read(LEGACY) || null; }
  get active(): number { return this.data.active; }
  busy(n: number): boolean { return n === this.active ? this.text() !== null : Boolean(this.save.read(this.at(n))); }
  /** El primer hueco vacío, o −1. */
  free(): number { return Array.from({ length: COUNT }, (_, n) => n).findIndex((n) => !this.busy(n)); }
  list(): { n: number; active: boolean; busy: boolean; card: SlotCard | null }[] {
    return this.data.cards.map((card, n) => ({ n, active: n === this.active, busy: this.busy(n), card: this.busy(n) ? card : null }));
  }
  keep(st: CareerState, text: string): boolean {
    if (!this.save.write(KEY, text)) return false;
    this.data.cards[this.active] = cardOf(st);
    this.write();
    return true;
  }
  private drop(): void { this.save.write(KEY, ''); this.save.write(LEGACY, ''); }
  /** Aparta la carrera en juego y pasa a otro hueco. Si algo falla, no se toca nada. */
  open(n: number): boolean {
    if (n === this.active) return true;
    const packed = this.save.read(this.at(n));
    const next = packed ? unpack(packed) : '';
    if (next === null || n < 0 || n >= COUNT) return false;
    const now = this.text();
    const home = this.at(this.active);
    if (now) {
      const copy = pack(now);
      if (unpack(copy) !== now || !this.save.write(home, copy) || this.save.read(home) !== copy) { this.save.write(home, ''); return false; }
    }
    this.drop();
    if (next && !this.save.write(KEY, next)) { if (now) this.save.write(KEY, now); this.save.write(home, ''); return false; }
    this.data.active = n;
    this.write();
    if (packed) this.save.write(this.at(n), '');
    return true;
  }
  /** Borra una carrera. Si era la que estaba en juego, pasa a la siguiente que haya. */
  remove(n: number): void {
    if (n === this.active) this.drop(); else this.save.write(this.at(n), '');
    this.data.cards[n] = null;
    this.write();
    const other = this.list().find((s) => s.busy);
    if (n === this.active && other) this.open(other.n);
  }
}
