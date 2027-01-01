/** Lo que rodea al juego: quién arbitra, la ventaja, los remates en el aire, la rabia, la charla y el final. */
export const MATCHDAY = {
  /** `fouls`, `cards`, `advantage` y `heat` multiplican; `home`: cuánto barre para el equipo de casa. */
  referees: {
    normal: { fouls: 1, cards: 1, advantage: 1, heat: 1, home: 0 },
    dialogante: { fouls: 0.72, cards: 0.55, advantage: 1.35, heat: 0.7, home: 0 },
    estricto: { fouls: 1.22, cards: 1.15, advantage: 0.6, heat: 0.8, home: 0 },
    tarjetero: { fouls: 1, cards: 1.75, advantage: 0.9, heat: 1, home: 0 },
    casero: { fouls: 1, cards: 1, advantage: 1, heat: 1.35, home: 0.28 },
  },
  /** Ley de la ventaja: segundos que se espera, desde qué parte del campo y qué hace falta para dejar seguir. */
  advantage: { chance: 0.38, strength: 0.25, slide: 0.6, seconds: 2.6, from: -0.1, mate: 11, space: 2.6, slow: 0.75, immune: 0.7, lock: 0.75 },
  /**
   * Remates en el aire. `high`: por encima de esa altura, solo la cabeza o la chilena. `back`: cuánto hay que tirar
   * de la palanca hacia atrás para la chilena. `time` es la animación entera y `hit` lo que le queda al golpear.
   */
  acrobatics: {
    high: 1.5, back: 0.4,
    volea: { range: 27, space: 2.6, lead: 0.18, time: 0.5, hit: 0.3, pace: [20, 8], error: 1.25, xg: 0.85, keeper: 0.08 },
    chilena: { range: 21, lead: 0.3, time: 1.25, hit: 0.92, pace: [17.5, 5], error: 1.75, xg: 0.6, keeper: 0.1, skill: 4, ai: 0.3, from: 74 },
  },
  /** Ocasión clara: desde qué peligro duele y cuánto se queda la cámara con quien la falló. */
  rue: { xg: 0.2, linger: 1.5, seconds: 3.2 },
  /** Casillas del mapa de tu partido y cada cuántos pasos se apunta dónde estás. */
  track: { cols: 27, rows: 18, every: 15 },
  /** Mejor del partido: lo que pesa ganar. Y lo que da serlo o regalar la camiseta. */
  star: { win: 0.35, effects: { reputation: 1, morale: 4, fans: 2, coach: 1 } },
  shirt: { rating: 7.6, effects: { fans: 4, reputation: 1, morale: 2, innerCircle: 1 } },
  /** Charla del descanso: qué deja en el segundo tiempo cada respuesta. */
  halftime: {
    animar: { energy: 9, trust: 4 },
    balon: { trust: 26 },
    calma: { own: 14, energy: 3 },
    atacar: { trust: 8, mentality: 'ofensiva' },
    cerrar: { energy: 5, mentality: 'defensiva' },
    aceptar: { coach: 22, own: 5 },
    contestar: { coach: -22, trust: 10, own: 6 },
    promesa: { trust: 18, own: 4 },
  },
  /** Además de los atributos, hablar siempre acerca un poco. */
  found: { trust: 5, energy: 2 },
  pledge: { done: { coach: 4, dressingRoom: 4, fans: 2, morale: 4 }, failed: { coach: -3, dressingRoom: -3 } },
} as const;
