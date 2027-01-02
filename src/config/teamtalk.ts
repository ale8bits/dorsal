import type { AttributeKey, HalftimeId, SpeechId } from '../types/index.ts';

type Gain = Partial<Record<AttributeKey, number>>;
export interface SpeechEffect { /** En los atributos de todos, hasta el final del partido. */ team?: Gain; /** En los de quien peor está. */ one?: Gain; energy?: number }
/** Lo que puede pasar con cada charla del entrenador. `odds`: probabilidad de que salga bien ganando, empatando y perdiendo. */
export const SPEECH: Record<SpeechId, { odds: readonly [gana: number, empata: number, pierde: number]; good: SpeechEffect; bad: SpeechEffect }> = {
  bronca: { odds: [0.3, 0.5, 0.64], good: { team: { tackling: 5, strength: 4, stamina: 3 }, energy: 6 }, bad: { team: { passing: -4, finishing: -3 } } },
  aplauso: { odds: [0.74, 0.6, 0.36], good: { team: { dribbling: 4, passing: 3, finishing: 2 } }, bad: { team: { tackling: -4, stamina: -3 } } },
  calma: { odds: [0.76, 0.7, 0.5], good: { team: { passing: 4, positioning: 3 }, energy: 4 }, bad: { team: { pace: -3, strength: -2 } } },
  pizarra: { odds: [0.68, 0.72, 0.66], good: { team: { positioning: 4, vision: 4 } }, bad: { team: { positioning: -3, vision: -2 } } },
  reto: { odds: [0.5, 0.62, 0.54], good: { team: { finishing: 5, pace: 2 } }, bad: { team: { finishing: -4 } } },
  grada: { odds: [0.52, 0.64, 0.6], good: { team: { stamina: 4 }, energy: 10 }, bad: { team: { passing: -3 }, energy: -4 } },
  confianza: { odds: [0.72, 0.68, 0.64], good: { one: { finishing: 8, passing: 8, dribbling: 8, tackling: 8, goalkeeping: 4, positioning: 6 } }, bad: { one: { finishing: -5, passing: -5, dribbling: -5, tackling: -5 } } },
  silencio: { odds: [0.4, 0.45, 0.5], good: { team: { finishing: 3, passing: 3, tackling: 3, pace: 2 } }, bad: { team: { finishing: -2, passing: -2, tackling: -2 } } },
};
/** Repetir la misma charla de los últimos partidos cansa; un equipo que juega bien escucha mejor. */
export const SPEECH_RULES = { repeat: 0.18, mood: 0.12, recent: 3, limits: [0.12, 0.92] } as const;
/** En tu carrera: probabilidad de que lo que dices caiga bien. Lo que no está aquí, la de siempre. */
export const HALFTIME_ODDS: Partial<Record<HalftimeId, number>> & { base: number } = {
  base: 0.74, aceptar: 1, calma: 0.84, abrazo: 0.84, ayudas: 0.8, contestar: 0.45, rabia: 0.52, atacar: 0.68, promesa: 0.66, broma: 0.58, silencio: 0.6, capitan: 0.68, encarar: 0.64,
};
