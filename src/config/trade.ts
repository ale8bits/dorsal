/** Mercado de fichajes, ojeadores y cantera. Números propios. */
export const TRADE = {
  /** Fechas que dura cada ventana desde que se abre. */
  open: { summer: 5, winter: 4 }, maxSquad: 30, maxBids: 4, tries: 3, sulk: 8,
  price: {
    base: 1.05, star: [1.4, 1.25], starter: 1.12, spare: 0.92, rival: 1.15, noise: 0.08,
    /** Lo que pide al abrir, sobre lo que aceptaría; y por debajo de qué parte se ofenden. */ open: 1.18, insult: 0.62,
  },
  /** El mercado se mueve: el ánimo del curso, el momento de cada jugador (cambia cada pocas fechas) y lo que se paga por puesto y por club vendedor. */
  heat: { year: 0.08, player: 0.13, every: 5, club: [0.88, 1.16], line: { POR: 0.8, DEF: 0.93, MED: 1, ATA: 1.1 } },
  /** Mesa de negociación. */
  table: {
    patience: [62, 88], shut: 0, /** Lo que cuesta cada oferta según lo lejos que quede, de muy cerca a un insulto. */ steps: [[0.93, 6], [0.82, 14], [0.68, 26], [0.5, 42], [0, 70]],
    /** Lo que baja el que pide en cada ronda. */ give: 0.38, /** Parte del presupuesto de un curso normal que se puede dejar comprometida en cuotas. */ credit: 0.25, /** Aplazar resta valor por plazo; el porcentaje de una venta futura lo suma; llevárselo ya lo encarece. */ parts: 0.03, resale: 0.35, now: 0.12,
    loan: { fee: 0.05, buy: 0.02, option: 1.08, weeks: 40, rank: 8, optionRank: 4 },
    push: { chance: 0.45, give: 0.35, cost: 24 }, rest: 22, ask: 3, bluff: { chance: 0.4, give: 0.5 },
    wage: { bonus: [0, 6, 14], perBonus: 0.05 }, /** Cuánto puede llegar a pagar quien viene a por uno de los tuyos, sobre su primera oferta. */ ceiling: [1.04, 1.42],
  },
  wage: { floor: 1, prestige: 0.012, maxPrestige: 0.5, open: 1.15, insult: 0.6, /** Por cada año de menos o de más respecto a lo que quiere. */ year: 0.05, bonus: 6 },
  /** Cuánto le apetece venir: por debajo de esto, ni se sienta. */
  interest: { refuse: -26, fame: 0.12, starter: 9, step: 1, /** Quien es mucho mejor que tu equipo no baja: desde cuántos puntos y cuánto cuesta cada uno. */ above: 4, gap: 5 },
  loan: { fee: 0.05, wage: 0.75, option: 1.15, /** Los que salen cedidos vuelven mejores. */ grow: [1, 3], until: 23 },
  sale: { listed: 0.6, loaned: 0.65, surprise: 0.07, listedFee: [0.84, 1.12], surpriseFee: [1.1, 1.55], left: 2, push: 1.13, pushChance: 0.55, /** Parte que vuelve a tu presupuesto; el resto, a la caja. */ back: 0.7, upset: 0.22, fans: -5 },
  world: { perRound: 3, free: 26, stock: 16 },
  scouts: { slots: [1, 1, 1, 2, 2, 3], weeks: 3, abroad: 1, cost: 0.35, found: [3, 6], reports: 6, noise: 9, watch: 24 },
  academy: {
    start: [1, 4], max: 5, intake: [3, 6], cap: 14, ages: [15, 17], below: 15, /** Techo respecto al nivel del club. */ ceiling: [-6, 14], perLevel: 1.5, coach: 1,
    /** Aprenden cada fecha: probabilidad de subir un punto. */ grow: 0.16, growLevel: 0.02, out: 19, build: 7, keep: 0.008, /** Margen con el que se conoce su techo. */ blur: 7,
  },
  goals: { /** Parte del valor de la plantilla. */ sales: 0.05, raise: [1, 3] },
} as const;
