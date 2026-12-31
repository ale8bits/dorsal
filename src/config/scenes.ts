import type { Effect } from './press.ts';
import type { DramaEffects, Tone } from '../types/index.ts';

/** Lo que mueven las respuestas de las escenas. Poco: son la primera impresión, no un atajo. */
export const SCENE_EFFECTS = {
  /** Mánager, en su presentación ante la prensa. */
  hello: { calma: { board: 3, team: 1 }, ambicion: { fans: 4, board: -1 }, pulla: { fans: 5, board: -4, fame: 1 } } satisfies Record<Tone, Effect> as Record<Tone, Effect>,
  /** Y en su primera charla con la plantilla. */
  firstTalk: { calma: { team: 4 }, ambicion: { team: 2, board: 2 }, pulla: { team: -2, board: 3, known: 6 } } satisfies Record<Tone, Effect> as Record<Tone, Effect>,
  /** Mánager: cómo contestas a una despedida, a un título o a un ultimátum. */
  party: { calma: { board: 2, team: 2 }, ambicion: { fans: 3, team: 1 }, pulla: { fans: 4, board: -2 } } satisfies Record<Tone, Effect> as Record<Tone, Effect>,
  /** Jugador, el día de su presentación. */
  signing: { calma: { dressingRoom: 3, coach: 2 }, ambicion: { fans: 5, press: 2 }, pulla: { fans: 6, press: 3, dressingRoom: -3 } } satisfies Record<Tone, DramaEffects> as Record<Tone, DramaEffects>,
} as const;
/** Una de cada tantas simulaciones sin nada especial trae comentario al final. */
export const REMARK_EVERY = 3;
