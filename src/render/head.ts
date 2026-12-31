import type { Look } from '../types/index.ts';

export const INK = '#14161b';
export const SHADE = 'rgba(10,14,20,.2)';
export const LIGHT = 'rgba(255,255,255,.22)';
export type Block = (x: number, y: number, w: number, h: number, c: string) => void;
export interface Head { skin: string; hair: string; away: boolean; tired: number; blink: boolean; fine: boolean; mood: 'alegre' | 'grita' | 'cansado' | 'normal'; /** Barba al azar de quien no la eligió. */ beard: boolean; swing: number }

/** La cara: ojos, cejas, boca y barba. */
function face(r: Block, y: number, look: Look, o: Head): void {
  const { hair, fine, mood } = o;
  r(-2.1, y + 3.1, 1, 1.6, SHADE); // oreja
  const beard = look.beard ?? (o.beard ? 1 : 0);
  if (beard === 1 || beard === 5) { r(-1.6, y + 4.7, 4.8, 2.1, hair); r(-2.2, y + 3.8, 0.9, 3, hair); }
  if (beard === 5) { r(-1.2, y + 6.4, 4.2, 1.9, INK); r(-0.9, y + 6.4, 3.6, 1.5, hair); }
  if (beard === 2) r(0.6, y + 5.9, 2, 1.3, hair);
  if (beard === 4) { r(-2, y + 4.4, 5.2, 2.4, 'rgba(30,22,18,.3)'); }
  if (o.blink) { r(0, y + 4, 1, 0.5, INK); r(2.1, y + 4, 1, 0.5, INK); }
  else {
    if (fine) { r(-0.5, y + 2.9, 1.7, 1.8, '#fbfbf5'); r(1.7, y + 2.9, 1.5, 1.8, '#fbfbf5'); }
    r(0.2, y + 3, 0.9, 1.6, INK); r(2.3, y + 3, 0.9, 1.6, INK);
  }
  if (fine) { const cross = mood === 'grita' ? 0.4 : 0; r(-0.6, y + 2 + cross, 1.8, 0.55, look.hair === 14 ? INK : hair); r(1.8, y + 2 + cross, 1.4, 0.55, look.hair === 14 ? INK : hair); r(1.3, y + 4.3, 0.7, 0.6, SHADE); }
  if (mood === 'alegre') { r(0.2, y + 5, 2.5, 1.2, INK); r(0.4, y + 5.05, 2.1, 0.55, '#fbfbf5'); }
  else if (mood === 'grita') { r(0.6, y + 4.9, 1.8, 1.4, INK); r(0.9, y + 5.7, 1.2, 0.5, '#c0392b'); }
  else r(0.6, y + 5.4, 1.9, 0.6, mood === 'cansado' ? '#8c2f2f' : 'rgba(60,20,15,.6)');
  if (beard === 3) r(0.2, y + 4.8, 2.7, 0.7, hair);
  if (look.extra === 6) { r(-0.9, y + 2.7, 2.2, 2.1, INK); r(1.5, y + 2.7, 1.9, 2.1, INK); r(-0.5, y + 3.1, 1.4, 1.2, '#9ad2ff'); r(1.9, y + 3.1, 1.1, 1.2, '#9ad2ff'); r(-3.2, y + 3.2, 2.4, 0.5, INK); }
}

/** Cabeza y pelo. Dieciocho peinados: cada uno tiene su silueta, que es lo que se reconoce de lejos. */
export function head(r: Block, box: Block, look: Look, o: Head): void {
  const { skin, hair, away, fine, swing } = o;
  const style = look.hair;
  const y = -22.4 + o.tired;
  const sway = Math.abs(swing);
  // Lo que cuelga por detrás va antes que la cara.
  if (style === 8 && !away) { r(-4.6 - sway, y + 0.4, 2.4, 7.2 - sway, INK); for (const [x, h] of [[-4.2, 6.6], [-3, 7.2]] as const) r(x - sway * 0.8, y + 0.6, 0.9, h - sway, hair); }
  if (style === 17 && !away) r(-4 - sway * 0.6, y + 0.6, 1.8 + sway * 0.6, 5, hair);
  box(-3.2, y, 6.4, 6.8, skin);
  r(-3.2, y, 1, 6.8, SHADE); r(-3.2, y + 6.1, 6.4, 0.7, SHADE);
  if (!away) face(r, y, look, o); else r(-1.4, y + 5.6, 2.8, 1.2, SHADE);
  const shine = (x: number, at: number, w: number) => r(x, at, w, 0.6, LIGHT);
  const top = (h: number) => { r(-3.7, y - 1.2, 7.4, h, INK); r(-3.2, y - 0.8, 6.4, h - 0.5, hair); shine(-1.2, y - 0.6, 3.6); };
  const stubble = (h: number) => r(-3.2, y, away ? 6.4 : 1.3, h, 'rgba(20,22,27,.34)');
  const band = () => { if (look.extra === 2) { r(-3.4, y + 1.2, 6.8, 0.9, '#f4f4ee'); r(-4.4 - sway, y + 1.4, 1.2 + sway, 0.6, '#f4f4ee'); } };
  if (style === 14) { if (away) r(-3.2, y + 2.6, 6.4, 2, SHADE); r(-0.6, y + 0.4, 2.4, 0.6, LIGHT); band(); return; } // calvo
  if (style === 0) { r(-3.2, y, 6.4, 1.3, 'rgba(20,22,27,.28)'); if (away) r(-3.2, y, 6.4, 4, 'rgba(20,22,27,.24)'); if (fine) r(-0.6, y + 0.3, 2.6, 0.5, LIGHT); band(); return; } // rapado
  if (style === 16) { r(-3.2, y, 6.4, 1.3, 'rgba(20,22,27,.2)'); if (!away) { r(0.2, y - 0.4, 3.2, 2.3, INK); r(0.5, y - 0.1, 2.7, 1.2, hair); r(1, y + 1, 1.7, 0.7, hair); } return; } // el del 2002
  const shaved = style === 3 || style === 7 || style === 15;
  if (away && !shaved) { r(-3.2, y, 6.4, 4.4, hair); r(-3.2, y + 3.6, 6.4, 0.8, SHADE); }
  else if (away) stubble(4);
  else if (!shaved) r(-3.2, y, 1.1, 2.6, hair); // sien
  if (style === 1) { top(2.4); if (!away) { r(0.4, y + 1.2, 1.1, 0.7, hair); r(2.1, y + 1.2, 1.1, 0.5, hair); } }
  else if (style === 2) { top(2.6); r(-3.2, y + 1, 1.6, 2.8, hair); }
  else if (style === 3) { r(-3.2, y, 6.4, 1.4, 'rgba(20,22,27,.3)'); r(-1.5, y - 3, 3, 3.4, INK); r(-1.1, y - 2.6, 2.2, 3.8, hair); shine(-0.8, y - 2.3, 1.2); }
  else if (style === 4) { r(-4.3, y - 2.6, 8.6, 5, INK); r(-3.9, y - 2.2, 7.8, 4.2, hair); r(-3.9, y - 2.2, 1.4, 4.2, SHADE); shine(-1, y - 1.8, 3.4); if (fine) { r(0.6, y - 0.8, 0.9, 0.8, LIGHT); r(-1.8, y - 0.2, 0.9, 0.8, SHADE); } if (!away) r(-2.4, y + 1.6, 5.6, 1, skin); }
  else if (style === 5) { top(2.4); r(-4.2 - sway * 0.8, y + 0.6, 1.9 + sway * 0.8, 6.2 - sway * 0.8, hair); r(-4.2 - sway * 0.8, y + 0.6, 0.7, 6.2 - sway * 0.8, SHADE); if (away) r(-3.4, y + 3, 6.8, 4, hair); }
  else if (style === 6) { top(3); r(-3.7, y + 1.4, 7.4, 1, '#f4f4ee'); r(-4.6 - sway, y + 1.6, 1.2 + sway, 0.7, '#f4f4ee'); }
  else if (style === 7) { stubble(2.8); r(-3, y - 1.9, 6.4, 2.7, INK); r(-2.6, y - 1.5, 5.6, 2.3, hair); shine(-1, y - 1.3, 3); }
  else if (style === 8) { top(2.8); if (away) for (const x of [-3.4, -2, -0.6, 0.8, 2.2]) { r(x, y + 1, 1.2, 6.6 - sway, INK); r(x + 0.15, y + 1, 0.85, 6.2 - sway, hair); } else for (const x of [-2.2, 0.2, 2.2]) r(x, y + 0.9, 0.9, 0.9, hair); }
  else if (style === 9) { top(2); for (const x of [-2.4, -0.8, 0.8, 2.4]) r(x - 0.2, y - 0.8, 0.45, away ? 4.8 : 2, SHADE); r(-3.9 - sway * 0.5, y + 2, 0.9, 3.4, hair); if (away) for (const x of [-2.6, -0.5, 1.6]) r(x, y + 4, 0.9, 2.4, hair); }
  else if (style === 10) { top(2.2); r(-3.6, y - 3.2, 3.4, 3, INK); r(-3.2, y - 2.8, 2.6, 2.4, hair); shine(-2.6, y - 2.5, 1.2); }
  else if (style === 11) { top(2.2); r(-5 - sway * 1.4, y + 0.6, 2.2 + sway * 1.4, 1.3, INK); r(-5.2 - sway * 1.6, y + 1, 1.5, 4.6 - sway * 1.4, hair); }
  else if (style === 12) { r(-3.9, y - 2, 7.8, 3.8, INK); r(-3.5, y - 1.6, 7, 3, hair); for (const [x, at] of [[-3.7, -0.4], [-1.8, -2.1], [0.4, -2.2], [2.4, -1.6], [-2.6, 0.9], [2.7, 0.4]] as const) r(x, y + at, 1.3, 1.2, hair); if (fine) for (const x of [-2.2, 0, 2]) r(x, y - 1.1, 0.7, 0.6, LIGHT); if (!away) r(-2, y + 1.5, 5.2, 0.6, skin); }
  else if (style === 13) { top(2.4); if (!away) { r(-1.8, y + 1, 5, 1.2, hair); r(1.2, y + 2, 2, 0.5, hair); } }
  else if (style === 15) { stubble(2.6); r(-3, y - 1.4, 6, 2.2, INK); r(-2.6, y - 1, 5.4, 1.9, hair); r(0.2, y - 2.8, 3.6, 3, INK); r(0.6, y - 2.4, 2.8, 2.8, hair); shine(1, y - 2.1, 1.6); }
  else { top(2.6); r(-3.6, y + 0.8, 1.6, 4.4, hair); if (away) r(-3.4, y + 3, 6.8, 2.2, hair); else r(1.8, y + 1, 1.4, 1, hair); }
  band();
}
