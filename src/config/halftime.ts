import type { AttributeKey, HalftimeId } from '../types/index.ts';

type Gain = Partial<Record<AttributeKey, number>>;
/** Lo que cambia cada frase del descanso hasta el final del partido: `me` en tus atributos, `team` en los de todos. */
export const HALFTIME_GAIN: Partial<Record<HalftimeId, { me?: Gain; team?: Gain }>> = {
  punteria: { me: { finishing: 7 } }, encarar: { me: { dribbling: 7 } }, pausa: { me: { passing: 5, vision: 5 } }, zancada: { me: { pace: 5 } },
  choque: { me: { strength: 8 } }, falta: { me: { setPieces: 10 } }, espacios: { me: { positioning: 7 } }, aguante: { me: { stamina: 9 } },
  apretar: { team: { tackling: 4 } }, toque: { team: { passing: 4 } }, vertical: { team: { pace: 3 } }, ayudas: { team: { positioning: 4 } },
  rabia: { team: { strength: 4, finishing: 3, passing: -2 } }, colmillo: { team: { finishing: 4 } }, abrazo: { team: { dribbling: 2, passing: 2 } }, video: { me: { vision: 7, positioning: 3 } },
  silencio: { me: { dribbling: 3, finishing: 3 } }, historia: { team: { stamina: 4, strength: 2 } }, broma: { team: { dribbling: 3 } }, capitan: { team: { tackling: 2, passing: 2, finishing: 2 } },
  marcaje: { me: { tackling: 8 } }, anticipar: { me: { positioning: 6, pace: 3 } }, salida: { me: { passing: 8 } }, linea: { team: { positioning: 5 } },
  reflejos: { me: { goalkeeping: 6 } }, achique: { me: { goalkeeping: 3, positioning: 7 } }, saque: { me: { passing: 9, setPieces: 5 } }, mandar: { me: { goalkeeping: 2 }, team: { positioning: 3, tackling: 2 } }, guantes: { me: { goalkeeping: 4, strength: 4 } },
};
/** Las que se descubren con el tiempo, según dónde juegas. */
export const HALFTIME_FOUND: Record<'POR' | 'DEF' | 'ATA', HalftimeId[]> = {
  ATA: ['punteria', 'encarar', 'apretar', 'pausa', 'broma', 'zancada', 'toque', 'choque', 'colmillo', 'falta', 'abrazo', 'espacios', 'vertical', 'silencio', 'video', 'rabia', 'aguante', 'historia', 'ayudas', 'capitan'],
  DEF: ['marcaje', 'linea', 'anticipar', 'apretar', 'salida', 'ayudas', 'broma', 'choque', 'abrazo', 'zancada', 'toque', 'video', 'aguante', 'rabia', 'silencio', 'historia', 'falta', 'capitan'],
  POR: ['reflejos', 'mandar', 'achique', 'broma', 'saque', 'ayudas', 'guantes', 'abrazo', 'linea', 'historia', 'apretar', 'rabia', 'toque', 'video', 'capitan'],
};
