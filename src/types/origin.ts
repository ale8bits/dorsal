/** Cómo empieza una carrera. */
export type OriginId = 'barrio' | 'familia' | 'humilde' | 'regreso' | 'cero' | 'propia' | 'real' | 'leyenda';
/** En qué momento del curso: al principio, en el mercado de invierno o en la recta final. */
export type StartWhen = 'agosto' | 'enero' | 'marzo';
export interface StartPlan {
  id: OriginId; when: StartWhen;
  /** Solo en `propia` y `leyenda`; los demás los traen de serie. */
  age?: number; ovr?: number; potential?: number;
  /** Solo en `real`: a quién sustituyes, por su id en la plantilla. */
  real?: string;
}
