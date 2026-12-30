/** Un aviso más largo que esto cuenta o enseña algo; uno más corto contesta lo que se acaba de hacer. */
export const CORTO = 3500;
/** Segundos de silencio después de un aviso, y entre un consejo y el siguiente. */
const RESPIRO = 6, ENTRE = 25;

/**
 * Quién puede hablar. Lo que pasa se dice siempre; lo que sólo enseña espera a que no haya nada más,
 * y si no es momento, quien lo iba a decir lo intenta la próxima vez que venga a cuento.
 */
export class Calma {
  private falta = 0;
  /** Hay algo entre manos (una escena, un paso recién empezado): no se enseña nada más. */
  ocupada = false;
  get hay(): boolean { return !this.ocupada && this.falta <= 0; }
  pasar(dt: number): void { this.falta = Math.max(0, this.falta - dt); }
  dicho(ms: number): void { if (ms > CORTO) this.falta = Math.max(this.falta, ms / 1000 + RESPIRO); }
  consejo(ms: number): boolean {
    if (!this.hay) return false;
    this.falta = ms / 1000 + ENTRE;
    return true;
  }
  limpiar(): void { this.falta = 0; this.ocupada = false; }
}
