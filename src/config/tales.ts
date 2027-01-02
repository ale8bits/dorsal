/** Historias con dos decisiones. */
export const TALE = {
  /** Fechas que pasan, como poco, entre una y la siguiente. */
  gap: 5,
  /** En el barrio la temporada es corta. */
  street: 3,
  /** Una estampa que puede volver espera al menos un curso. */
  again: 55, /** Una noticia deja de serlo a las pocas fechas. */ stale: 4,
  /** Con el techo alcanzado aún se aprende, pero menos. */
  capped: 0.5,
  tired: 45, /** Goles por partido por debajo de los que un delantero está seco. */ dry: 0.2, dryFrom: 5,
  /** Parte del curso ya jugada: hasta aquí es el principio, y desde aquí el final. */
  start: 0.16, end: 0.8,
  /** Semanas del año que son invierno. */
  winter: [49, 6] as readonly [number, number],
} as const;
