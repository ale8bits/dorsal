/** El Parque: una pista de barrio entre partido y partido. */
export const PARK = {
  /** Energía que cuesta un reto y con cuánta hay que llegar. */
  energy: 7, least: 25,
  /** Sin límite propio, a los cuatro minutos se hace de noche y gana quien vaya por delante. */
  seconds: 240,
  /** Segundos que se deja ver cada gol. */
  goal: 1.7,
  /** Ya vencido: el premio es parte del primero. */
  rematch: { wages: 0.15, cash: 60, morale: 2, fans: 1 },
  lost: { morale: -1 },
} as const;
