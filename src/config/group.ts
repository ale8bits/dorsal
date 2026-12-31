import type { GroupPlanId } from '../types/index.ts';
import type { Option } from './press.ts';

/** Planes con la plantilla: uno por fecha. Repetir pronto rinde la mitad. */
export const GROUP = {
  again: 8,
  plans: {
    asado: { team: 5, legs: -4 }, video: { known: 9, team: -2 }, libre: { legs: 10, team: 2, board: -2 }, montana: { team: 9, legs: -2, pot: -0.4 },
    reto: { team: 3, known: 4, legs: -4 }, hinchada: { fans: 6, legs: -2 }, verdades: { odds: 0.62, good: { team: 9 }, bad: { team: -6 } }, cantera: { board: 3, fans: 2, legs: -1 },
  } satisfies Record<GroupPlanId, Option> as Record<GroupPlanId, Option>,
} as const;
/** Cada cuántas fechas hay una escena del día a día. */
export const DAILY_EVERY = 3;
