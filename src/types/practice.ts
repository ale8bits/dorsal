/** Campo de práctica: media cancha para ti, sin reloj y sin gastar la semana. */
export type PracticeMode = 'libre' | 'centros' | 'faltas' | 'penaltis' | 'corners' | 'mano' | 'porteria' | GuardMode;
/** Con los guantes puestos. */
export type GuardMode = 'salidas' | 'aereos' | 'penales' | 'saque';
export type PracticeKeeper = 'no' | 'suave' | 'normal' | 'crack';
export interface PracticeSetup {
  mode: PracticeMode;
  /** De portero, lo bueno que es quien te tira. */
  keeper: PracticeKeeper;
  /** Defensas, de 0 a 5; en las faltas, los de la barrera. */
  rivals: number;
  mates: number;
  /** Banda desde la que te centran o esquina desde la que sacas. */
  side: 'izq' | 'der' | 'alterna';
  height: 'alto' | 'medio' | 'raso' | 'varia';
  /** Faltas: 0–8, de izquierda a derecha y de cerca a lejos. */
  spot: number;
}
/** Cómo acabó el intento. */
export type PracticeEnd = 'gol' | 'gol-equipo' | 'encajado' | 'parada' | 'palo' | 'robo' | 'fuera' | 'perdido';
