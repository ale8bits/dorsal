/** Mesa de negociación: fuerza, probabilidades y lo que vale cada cosa. */
export const BARGAIN = {
  patience: 4,
  /** Con menos fuerza que `sit` tu club no se sienta; con menos que `cut` empieza pidiéndote una rebaja. */
  sit: 20, cut: 34,
  power: { base: 42, rating: 22, normal: 6.7, aim: 5, title: 6, rival: 5, board: 0.25, fame: 0.12, gap: 2.5, minutes: -14, agent: 5, broken: 12 },
  chance: {
    base: { sueldo: 0.34, prima: 0.42, gol: 0.46, titulo: 0.55, papel: 0.3, dorsal: 0.3, anos: 0.5, clausula: 0.32, traspaso: 0.28, cesion: 0.42, opcion: 0.38 },
    power: 0.9, perWin: 0.07, again: 0.12, min: 0.03, max: 0.92, counter: 0.45,
  },
  gain: { wage: 1.1, signing: 4, goal: 1.4, goalFloor: 0.08, title: 3, clause: 0.8 },
  cap: { wage: 1.6, draft: 1.25, signing: 16, goal: 0.6, title: 12, years: 5, veteranYears: 2, clause: 0.7 },
  /** Precio de cada contraoferta. */
  cost: { wage: 0.85, small: 0.95, years: 2, clause: 1.35 },
  cut_: { wage: 0.88, years: 1 },
  /** Tu agente solo: un acuerdo normal y sin riesgo. */
  agent: { wage: 1.04, perPower: 0.12, signing: 3, power: 60 },
  walkAway: 0.3, rivalRaise: 0.25, rivalWage: 1.08,
  loan: { maxAge: 26, hosts: 3, option: 1.15, rating: 6.8, share: 0.45 },
  sale: { clubs: 2, fee: 0.9 },
  /** Promesa rota: menos de esta parte de los minutos con papel de titular pactado. */
  promise: { titular: 0.5, estrella: 0.6, wages: 10, clause: 0.5, board: -4 },
} as const;
