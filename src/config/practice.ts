/** Campo de práctica. */
export const PRACTICE = {
  keepers: { no: 0, suave: 30, normal: 68, crack: 93 },
  /** Lo que se queda el resultado en pantalla antes de volver a colocar a todos. */
  resultSeconds: 1.25,
  /** Segundos que se espera un balón suelto antes de dar el intento por acabado. */
  loose: 3.2,
  /** Centros: espera antes de ponerla y, por altura, a qué altura llega y cuánto tarda. */
  cross: { wait: 2.4, x: 13, y: 6.5, reach: [3, 23, 17], heights: { alto: [2.35, 1.55], medio: [1.05, 1.15], raso: [0, 1] }, spread: 0.5 },
  /** Faltas: metros a la línea de fondo y a cada lado. */
  freeKick: { depth: [18, 21, 24], side: [-11, 0, 11] },
  /** De portero: desde dónde te tiran y con cuánta fuerza. */
  shooter: { from: [12, 22], wide: 12, wait: 1.1, power: { no: 0.3, suave: 0.3, normal: 0.52, crack: 0.78 } },
  /** Los demás ejercicios de portero: por dónde van de difíciles. */
  guard: { no: 0, suave: 0, normal: 2, crack: 5 },
  chase: 4.5,
  slow: 0.4,
} as const;
