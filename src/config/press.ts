import type { EventId, QuestionId, Tone } from '../types/index.ts';

/** Lo que cambia una decisión. El dinero va en semanas de sueldos del club. */
export interface Effect {
  board?: number; fans?: number; fame?: number; cash?: number; pot?: number;
  /** Ánimo y energía de todos, del implicado y del segundo implicado. */
  team?: number; legs?: number; who?: number; other?: number; rest?: number;
  /** Fechas que se pierde el implicado. */
  leave?: number; ill?: number; hurt?: number;
  /** Suben su sueldo, en parte; dominio del dibujo; minutos prometidos. */
  /** Nivel que gana el implicado, sin pasar de su techo. */
  grow?: number;
  raise?: number; known?: number; promise?: true; post?: 'gesto' | 'polemica';
}
export interface Option extends Effect { /** Puede salir bien (`good`) o mal (`bad`): con qué probabilidad sale bien. */ odds?: number; good?: Effect; bad?: Effect }
export type Need = 'estrella' | 'titular' | 'joven' | 'suplente' | 'veterano' | 'cansado' | 'dos' | 'libre' | 'capitan';
export interface EventRule { need?: Need; when?: 'grada-mal' | 'grada-bien' | 'derrota' | 'racha' | 'derbi'; weight: number; options: readonly Option[]; /** La que se toma sola si no contestas. */ quiet: number }

export const EVENTS: Record<EventId, EventRule> = {
  fiesta: { need: 'titular', weight: 3, quiet: 2, options: [{ who: -10, team: 2, board: 2 }, { odds: 0.6, good: { who: 4, team: 1 }, bad: { who: -2, team: -3 } }, { team: -3, board: -2, rest: -12 }] },
  pelea: { need: 'dos', weight: 3, quiet: 2, options: [{ who: -7, other: -7, team: 3 }, { odds: 0.55, good: { who: 5, other: 5, team: 3 }, bad: { who: -6, other: -6, team: -2 } }, { team: -4 }] },
  patrocinio: { weight: 3, quiet: 1, options: [{ pot: 1.6, board: 2, legs: -9 }, { team: 2, board: -2 }] },
  aumento: { need: 'estrella', weight: 3, quiet: 2, options: [{ raise: 0.2, who: 16, team: -1 }, { odds: 0.5, good: { who: 3 }, bad: { who: -10 } }, { who: -15, board: 1 }] },
  nostalgia: { need: 'joven', weight: 2, quiet: 2, options: [{ leave: 1, who: 18, rest: 20 }, { who: 8, team: 1 }, { who: -10 }] },
  puertas: { weight: 2, quiet: 1, options: [{ fans: 5, known: -4, post: 'gesto' }, { fans: -3, known: 3 }] },
  virus: { need: 'dos', weight: 2, quiet: 1, options: [{ ill: 1 }, { odds: 0.4, good: {}, bad: { legs: -16 } }] },
  filtracion: { weight: 2, quiet: 2, options: [{ odds: 0.5, good: { team: 3, board: 2 }, bad: { team: -5 } }, { known: -6 }, { fans: 2, fame: 0.5 }] },
  familia: { need: 'titular', weight: 2, quiet: 0, options: [{ leave: 1, who: 20, team: 2 }, { who: -16, team: -3 }] },
  enchufe: { need: 'joven', weight: 2, quiet: 1, options: [{ promise: true, board: 5, team: -3, who: 10 }, { board: -4, team: 3 }] },
  cesped: { weight: 2, quiet: 1, options: [{ pot: -0.8, team: 2 }, { odds: 0.55, good: {}, bad: { legs: -10, fans: -2 } }] },
  hospital: { weight: 2, quiet: 2, options: [{ fans: 4, fame: 1, legs: -3, post: 'gesto' }, { pot: -0.4, fans: 5, board: 1, post: 'gesto' }, { fans: -2 }] },
  redes: { need: 'titular', weight: 3, quiet: 1, options: [{ who: -9, board: 3, post: 'polemica' }, { fans: -3, post: 'polemica' }, { who: 11, team: 2, fans: -2, board: -3, post: 'polemica' }] },
  leyenda: { weight: 1, quiet: 1, options: [{ pot: -0.5, team: 5, fans: 4 }, { fans: -2 }] },
  concentracion: { need: 'capitan', weight: 2, quiet: 1, options: [{ team: 5, board: -2 }, { team: -3, board: 1, known: 4 }] },
  cena: { need: 'capitan', weight: 2, quiet: 1, options: [{ pot: -0.1, team: 5, legs: -4 }, { team: -1 }] },
  ultras: { when: 'grada-mal', weight: 5, quiet: 1, options: [{ odds: 0.6, good: { fans: 9, team: 1 }, bad: { fans: -4 } }, { fans: -5 }, { board: 2, fans: -3 }] },
  pique: { when: 'derbi', weight: 6, quiet: 1, options: [{ fans: 5, team: 2, board: -1, post: 'polemica' }, { board: 2 }] },
  arbitro: { when: 'derrota', weight: 3, quiet: 1, options: [{ fans: 5, team: 2, cash: -0.25, board: -2, post: 'polemica' }, { board: 2, fame: 0.5 }] },
  abonos: { when: 'grada-bien', weight: 3, quiet: 1, options: [{ cash: -1.2, fans: 8, post: 'gesto' }, { cash: 1.2, fans: -4, board: 2 }] },
  riesgo: { need: 'cansado', weight: 4, quiet: 0, options: [{ leave: 1, rest: 35, who: -2 }, { odds: 0.6, good: { who: 4 }, bad: { hurt: 3, who: -6 } }] },
  estadio: { weight: 1, quiet: 1, options: [{ pot: 4, board: 5, fans: -9 }, { fans: 4, board: -3 }] },
  veterano: { need: 'veterano', weight: 2, quiet: 1, options: [{ who: 14, team: 3 }, { who: -6 }] },
  agente: { need: 'libre', weight: 2, quiet: 1, options: [{ fame: 0.3 }, {}] },
  documental: { weight: 1, quiet: 1, options: [{ pot: 1.2, fans: 4, fame: 1.5, team: -4 }, { team: 2 }] },
  capitan: { need: 'capitan', when: 'derrota', weight: 3, quiet: 1, options: [{ odds: 0.65, good: { team: 8 }, bad: { team: -4 } }, { team: -2 }, { team: 3, legs: -5, known: 4 }] },
};
export const PRESS = {
  /** Por fecha con partido: probabilidad de imprevisto y de rueda de prensa. */
  event: 0.3, press: 0.55, wait: 2, again: 22, inbox: 18, feed: 24, world: 24, letterEvery: 8,
  tones: {
    calma: { previa: { team: 1 }, despues: { board: 1.5, team: 1 } }, ambicion: { previa: { team: 2, fans: 2 }, despues: { fans: 1.5, team: 2, board: -0.5 } }, pulla: { previa: { fans: 3, board: -1.5 }, despues: { fans: 2.5, board: -2, team: -2 } },
  } satisfies Record<Tone, Record<'previa' | 'despues', Effect>> as Record<Tone, Record<'previa' | 'despues', Effect>>,
  /** Lo que prometiste, tras el partido: si ganas y si pierdes. */
  vow: { calma: [{ board: 1 }, {}], ambicion: [{ fans: 2, team: 2, fame: 0.5 }, { fans: -3, team: -1 }], pulla: [{ fans: 5, fame: 1 }, { fans: -6, team: -2, board: -1 }] } satisfies Record<Tone, readonly [Effect, Effect]> as Record<Tone, readonly [Effect, Effect]>,
  /** Hay preguntas donde un tono toca al jugador. */
  about: ['suplente', 'fichaje', 'figura'] as readonly QuestionId[], whoTone: { calma: 4, ambicion: 7, pulla: -8 } satisfies Record<Tone, number> as Record<Tone, number>,
  rout: 3, likes: [40, 9000],
} as const;
