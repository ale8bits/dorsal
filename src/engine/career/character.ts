import { CHARACTERS } from '../../config/characters.ts';
import type { GameDate, Percent, Relationships, SquadPlayer, Temper, Trait } from '../../types/index.ts';
import { ageAt } from '../core/calendar.ts';
import { clamp } from '../core/math.ts';

export interface Character { /** Puesto a mano porque todo el mundo lo conoce. */ known: boolean; traits: Record<Trait, Percent>; relations: Relationships }
let book: Map<string, string> | null = null;
const known = (name: string): string | undefined => {
  book ??= new Map(CHARACTERS.trim().split(/[;\n]+/).filter(Boolean).map((row) => row.split('=') as [string, string]));
  return book.get(name);
};
export const knownCount = (): number => { known(''); return book!.size; };
const hash = (text: string, salt: number): number => { let h = 2166136261 ^ salt; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const pct = (v: number): number => Math.round(clamp(v, 4, 99));

/** Carácter y relaciones de un jugador. De los conocidos, lo que son; del resto, lo que pide su edad y su nivel, siempre igual para el mismo nombre. */
export function characterOf(q: Pick<SquadPlayer, 'name' | 'ovr' | 'birth'>, date: GameDate): Character {
  const code = known(q.name);
  const age = ageAt(q.birth, date);
  // Dos personas con la misma cifra no salen clavadas.
  const near = (i: number) => (hash(q.name, i) - 0.5) * 9;
  const roll = (i: number, mid: number, spread: number) => mid + (hash(q.name, i) + hash(q.name, i + 20) - 1) * spread;
  const [lead, humble, star, rebel, room, fans, press] = code ? [...code].map((c, i) => Number(c) * 10.5 + 2 + near(i))
    : [roll(0, 20 + (age - 18) * 3, 38), roll(1, 55, 42), roll(2, 12 + (q.ovr - 60) * 1.7, 34), roll(3, 42 - (age - 18), 40), roll(4, 58, 26), roll(5, 48 + (q.ovr - 65) * 0.9, 24), roll(6, 54, 24)];
  return {
    known: code !== undefined,
    traits: { lider: pct(lead!), humilde: pct(humble!), estrella: pct(star!), rebelde: pct(rebel!) },
    relations: {
      coach: pct(52 + humble! * 0.3 + lead! * 0.18 - rebel! * 0.28), dressingRoom: pct(room!), fans: pct(fans!), press: pct(press!),
      board: pct(50 + lead! * 0.25 + humble! * 0.15 + (q.ovr - 75) * 0.5 - rebel! * 0.25), innerCircle: pct(70 + humble! * 0.15 + near(9)),
    },
  };
}
export const topTrait = (c: Character): Trait => (Object.keys(c.traits) as Trait[]).reduce((a, b) => (c.traits[b] > c.traits[a] ? b : a));
/** Cómo te escucha según su carácter. */
export const TEMPER_OF: Record<Trait, Temper> = { lider: 'exigente', humilde: 'cercano', estrella: 'orgulloso', rebelde: 'orgulloso' };
