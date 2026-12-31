import type { KitColors, Look } from './match.ts';
import type { TitleId } from './story.ts';

/** Una pieza de tu museo. `x`: metros desde la puerta. */
export type Piece = { x: number; title: string; text: string } & (
  | { kind: 'copa'; trophy: TitleId; count: number; tone: string }
  | { kind: 'premio'; award: 'oro' | 'bota' | 'premio'; count: number }
  | { kind: 'camiseta'; kit: KitColors; number: number }
  | { kind: 'botas'; color: string }
  | { kind: 'record'; big: string }
  | { kind: 'estatua'; kit: KitColors; number: number; look: Look; keeper: boolean }
  | { kind: 'retrato'; kit: KitColors; look: Look; number: number }
  | { kind: 'vacio' });
export interface Hall { pieces: Piece[]; /** Rótulos de sala. */ rooms: { from: number; name: string }[]; length: number; me: { look: Look; kit: KitColors; jersey: number; keeper: boolean }; tone: string }
