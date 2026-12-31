/** Cuándo te cambia el DT. Avisa antes, salvo si es por rotar. Los porteros no salen. */
export const COACHING = {
  /** Por la nota: desde qué minuto, por debajo de cuánto y cuánto margen da llevarse bien con el DT. */
  rating: { from: 58, limit: 5.6, trust: 0.5 },
  tired: { from: 62, energy: 14 },
  /** Minutos de partido entre el aviso y el cambio. */
  notice: 7,
  /** Rotar: probabilidad base y lo que suma cada motivo. No te quita si vas perdiendo o lo estás haciendo muy bien. */
  rest: { base: 0.06, bigGame: 0.14, tired: 0.08, tiredBelow: 65, captain: 0.4, from: 66, to: 82, great: 7.6, energyBack: 5 },
  /** En un partido simulado: un día así de malo o acabar con menos de esta energía. */
  sim: { bad: -0.62, energy: 24 },
  morale: { nota: -3, cansancio: 0, rotacion: -1, despedida: 0 },
} as const;
