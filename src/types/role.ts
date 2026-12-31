/** Tu oficio: agrupa los puestos que se entrenan y se cuentan igual. */
export type RoleId = 'POR' | 'DFC' | 'LAT' | 'MCD' | 'MC' | 'MCO' | 'EXT' | 'DC';
/** Los cuatro huecos de entrenamiento. Qué se hace en cada uno depende de tu oficio. */
export type Focus = 'fisico' | 'tecnica' | 'tactica' | 'balon-parado';
/** Lo que haces en un partido además de marcar: paradas, balones robados, pases que hacen daño y regates. */
export interface Deeds { saves: number; steals: number; made: number; beats: number }
export type DeedId = keyof Deeds;
