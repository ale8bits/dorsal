/** Marca cuándo toca dibujar. El partido avanza a 60 pasos por segundo: pintar a 90 o 144 repite la misma imagen y solo calienta. */
export class Pace {
  private due = 0;
  /** `now` en milisegundos. A 60 en una pantalla de 60 no se salta ninguno, aunque lleguen con algo de temblor. */
  ready(now: number, fps = 60): boolean {
    const step = 1000 / fps;
    if (now < this.due - 4) return false;
    this.due = now - this.due > step ? now + step : this.due + step;
    return true;
  }
}
