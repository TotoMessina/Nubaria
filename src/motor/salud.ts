/** Todo se cuenta en medios corazones. */
export const VIDA_INICIAL = 10;
/** Segundos de protección después de un golpe. */
const PROTECCION = 0.7;
/** Segundos sin daño para empezar a curarse, y segundos por cada medio corazón. */
const CALMA = 6, RITMO = 4, CALMA_EN_LUZ = 2, RITMO_EN_LUZ = 1.2;
/** Velocidad de caída que no lastima (unos 4 bloques) y daño por cada m/s de más. */
const CAIDA_SEGURA = 13.8, POR_VELOCIDAD = 0.6;

export function danoPorCaida(velocidad: number, amortigua = 0): number {
  return velocidad <= CAIDA_SEGURA ? 0 : Math.round(Math.ceil((velocidad - CAIDA_SEGURA) * POR_VELOCIDAD) * (1 - amortigua));
}

export class Salud {
  /** Puede crecer durante la partida. */
  max = VIDA_INICIAL;
  vida = VIDA_INICIAL;
  private calma = 0;
  private cura = 0;
  private protegida = 0;

  /** Sin valor, o con 0, arranca con la vida completa. */
  reiniciar(vida?: number): void {
    this.vida = Math.min(this.max, vida || this.max);
    this.calma = this.cura = this.protegida = 0;
  }
  /** Un golpe lo iba a vencer y queda con un corazón. */
  resistir(): void { this.vida = Math.min(this.max, 2); }
  /** Recién lo golpearon: el próximo golpe no cuenta. */
  get aSalvo(): boolean { return this.protegida > 0; }
  proteger(): void { this.protegida = PROTECCION; }
  herir(dano: number, siempre = false): boolean {
    if (dano <= 0 || !this.vida || (this.protegida > 0 && !siempre)) return false;
    this.vida = Math.max(0, this.vida - dano);
    this.protegida = PROTECCION;
    this.calma = this.cura = 0;
    return true;
  }
  curar(puntos: number): boolean {
    if (!this.vida || this.vida === this.max) return false;
    this.vida = Math.min(this.max, this.vida + puntos);
    return true;
  }
  /** Devuelve true si se curó algo. Cerca de una luz fuerte es más rápido. */
  actualizar(dt: number, enLuz: boolean, prisa = 1): boolean {
    this.protegida = Math.max(0, this.protegida - dt);
    this.calma += dt * prisa;
    if (this.vida === this.max || this.calma < (enLuz ? CALMA_EN_LUZ : CALMA)) return false;
    this.cura += (dt * prisa) / (enLuz ? RITMO_EN_LUZ : RITMO);
    if (this.cura < 1) return false;
    this.cura = 0;
    return this.curar(1);
  }
}
