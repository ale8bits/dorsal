/** Lo que puede hacer quien lleva el brazalete dentro del campo. */
export const CAPTAIN = {
  /** Veces que el árbitro te escucha por partido. */
  talks: 2,
  /** Energía que pierde quien arranca con el sol de cara. */
  sun: 6,
  /** Hablar con respeto: qué tan fácil es que afloje y cuánto afloja con los tuyos (tarjetas y faltas). */
  respect: { base: { normal: 0.6, dialogante: 0.85, estricto: 0.4, tarjetero: 0.5, casero: 0.45 }, voice: 0.2, cards: 0.55, fouls: 0.88 },
  /** Protestar: si cuela, compensa contra el rival; si no, la amarilla es tuya. */
  protest: { base: { normal: 0.35, dialogante: 0.45, estricto: 0.18, tarjetero: 0.15, casero: 0.3 }, card: 0.65, cards: 1.7, fouls: 1.2 },
  /** Riña: sujetar a tu compañero le quita la tarjeta; encararte enciende a los tuyos. */
  brawl: { calm: 0.7, voice: 0.2, risk: 0.08, fire: 9, trust: 8, card: 0.45 },
  calmed: { dressingRoom: 3, coach: 2, reputation: 1 },
} as const;
