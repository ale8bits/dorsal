/** Tu gente en el campo y fuera: el socio con el que te entiendes y el juvenil al que aconsejas. */
export const BONDS = {
  partner: {
    /** Puntos por partido juntos y por cada gol de uno con pase del otro. */
    match: 1, link: 5,
    /** Puntos para cada nivel y cuánto más te busca al pasar. */
    levels: [12, 34, 70], pass: [0.05, 0.09, 0.14],
    /** Compañeros que se recuerdan. */
    keep: 30,
    effects: { morale: 2, dressingRoom: 1 },
  },
  /** Tu juvenil: desde qué edad tuya aparece, cada cuántas fechas te necesita y cuánto le vale lo que le dices. */
  protege: {
    from: 28, matches: 60, chance: 0.2, age: 15, debut: 18, every: 7, bond: 40, potential: [76, 88],
    grow: 3.2, perAdvice: 0.8, ceiling: 0.6, loyal: 52, learnsUntil: 23, pro: 0.12, star: 83,
    /** Situaciones de cantera; salen en `data/protege.ts`. */
    daily: ['juvenil-creido', 'juvenil-casa', 'juvenil-banquillo', 'juvenil-regate', 'juvenil-oferta', 'juvenil-lesion', 'juvenil-penalti'],
  },
} as const;
