import type { MatchStory, SheetEvent, Side } from '../../types/index.ts';

/** Desde aquí un gol es de última hora. */
const LATE = 86;
const ROUT = 4;
export interface Told { /** `null`: la ficha no cuadra y solo se sabe el resultado. */ id: MatchStory | null; /** «en el minuto 88», «en el descuento». */ when: string; minute: number; /** El gol que decidió. */ key: SheetEvent | null }
/** Qué partido ha sido: no solo cuánto quedó, también cómo y cuándo llegaron los goles. `pens`: la tanda, si la hubo. */
export function matchStory(sheet: readonly SheetEvent[], score: readonly [number, number], side: Side, pens: boolean | null = null): Told {
  const [mine, theirs] = side === 'local' ? score : [score[1], score[0]];
  const gap = mine - theirs;
  const goals = sheet.filter((e) => e.type === 'gol').sort((a, b) => a.minute - b.minute);
  // Si la ficha no cuadra con el marcador, solo se mira el resultado.
  const sure = goals.filter((g) => g.side === 'local').length === score[0] && goals.filter((g) => g.side === 'visitante').length === score[1];
  let lead = 0, most = 0, least = 0;
  let key: SheetEvent | null = null;
  if (sure) for (const g of goals) {
    const was = lead;
    lead += g.side === side ? 1 : -1;
    most = Math.max(most, lead); least = Math.min(least, lead);
    // Decide el último que puso delante a quien gana, o el último que igualó.
    if (gap > 0 ? was === 0 && lead === 1 : gap < 0 ? was === 0 && lead === -1 : lead === 0) key = g;
  }
  const late = key !== null && key.minute >= LATE;
  const minute = key?.minute ?? 0;
  const when = !key ? 'cuando menos se esperaba' : minute > 90 ? 'en el descuento' : `en el minuto ${minute}`;
  const id = ((): MatchStory | null => {
    if (pens !== null) return pens ? 'penales-gana' : 'penales-cae';
    if (!sure) return null;
    if (gap > 0) {
      if (late) return 'ultimo';
      if (least < 0) return 'remontada';
      if (gap >= ROUT) return 'goleada';
      if (mine + theirs >= 6) return 'locura';
      if (gap === 1 && most >= 2) return 'susto';
      return mine === 1 ? 'minima' : theirs === 0 ? 'solida' : 'gana';
    }
    if (gap === 0) {
      if (mine === 0) return 'ceros';
      if (late) return key?.side === side ? 'rescate' : 'robado';
      if (mine >= 3) return 'empate-loco';
      return key?.side === side ? 'rescata' : 'escapa';
    }
    if (late) return 'cae-final';
    if (most > 0) return 'remontado';
    if (gap <= -ROUT) return 'paliza';
    if (gap === -1 && least <= -2) return 'casi-cae';
    return theirs === 1 ? 'minima-cae' : mine === 0 ? 'seca' : 'cae';
  })();
  return { id, when, minute, key };
}
