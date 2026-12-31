/** Metas de temporada, agente, dorsales, personalidad, capítulos y retos. */
export const JOURNEY = {
  aims: {
    choose: 3, autoAfter: 4,
    goals: { DC: 9, EXT: 6, MC: 4, MCD: 2, DFC: 2, POR: 0 } as Record<string, number>, assists: { DC: 3, EXT: 6, MC: 7, MCD: 4, DFC: 2, POR: 0 } as Record<string, number>,
    /** Cuánto pide cada nivel respecto a lo normal en ti. */
    scale: [0.75, 1.05, 1.4], sheets: [4, 6, 8], games: [14, 18, 22], rating: [6.8, 7.1, 7.5], tasks: [6, 9, 12],
    wages: 2.5, reputation: 1,
  },
  agent: { board: -12, fans: -10, coach: -4, loanBoard: -3, extraOffers: 2, feeCut: 0.85, dreamChance: 0.8, dreamGap: 5, dreamFame: 38, loanMaxAge: 23 },
  number: { first: 21, last: 49, minGames: 8, coach: 55, gap: 2, tenFans: 6, tenFame: 2, tenMorale: 6, mateMood: -4 },
  persona: { ranks: [6, 16, 32], share: 0.34, lider: { dressingRoom: 0.35 }, humilde: { coach: 0.35 }, estrella: { reputation: 0.06, fans: 0.15 }, rebelde: { fans: 0.45, coach: -0.15 } },
  chapters: { games: 30, ovr: 85, caps: 10, age: 33 },
  dare: { chance: 0.6, wages: 1.2, fans: 2, morale: 3, early: [8, 25], late: [58, 74], rating: 7.6 },
  farewellMinute: 80,
} as const;
