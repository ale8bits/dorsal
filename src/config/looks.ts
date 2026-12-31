/** Colores y nombres del aspecto: los comparten el campo, las escenas y los menús. */
export const SKINS = ['#f6d3b3', '#e8b48a', '#c98a5b', '#a5683d', '#7c4a2a', '#54311f', '#fbe3cf', '#d9a06f'] as const;
/** Los seis primeros son los naturales; el resto, de peluquería (y las canas). */
export const HAIRS = ['#1d1512', '#3b2417', '#6d4526', '#a8752f', '#dcb75e', '#b8402a', '#f1e9d2', '#8f9096', '#3f7ad8', '#e0559a', '#3aa566', '#8a4fc4'] as const;
export const HAIR_NAMES = ['Rapado', 'Corto', 'Patillas', 'Cresta', 'Afro', 'Melena', 'Cinta', 'Degradado', 'Rastas', 'Trenzas', 'Moño', 'Coleta', 'Rizos', 'Flequillo', 'Calvo', 'Tupé', 'Flequillo del 2002', 'Media melena'] as const;
export const BEARD_NAMES = ['Sin barba', 'Barba', 'Perilla', 'Bigote', 'Barba de tres días', 'Barba larga'] as const;
export const BUILD_NAMES = ['Normal', 'Bajito', 'Alto', 'Fuerte', 'Delgado'] as const;
/** Ancho y alto del muñeco. */
export const BUILDS = [[1, 1], [0.97, 0.92], [1, 1.07], [1.1, 1.01], [0.92, 1.02]] as const;
export const EXTRA_NAMES = ['Nada', 'Manga larga', 'Cinta en el pelo', 'Muñequeras', 'Venda en la muñeca', 'Guantes', 'Gafas'] as const;
/** Cuántos peinados se reparten al azar: el del 2002 solo lo lleva quien se atreve. */
export const COMMON_HAIRS = 16;
