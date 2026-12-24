import type { Herramienta } from './tipos';

/** Puntos para pasar del nivel cero al uno, y cuántos más pide cada nivel siguiente. */
const BASE = 7, POR_NIVEL = 2;

/** Lo que se aprende jugando. Los paquetes suman puntos con el evento `experiencia` y deciden para qué sirven los niveles. */
export class Experiencia {
  /** false si ningún paquete la usa: entonces no se muestra. */
  activa = false;
  nivel = 0;
  /** Los que ya se juntaron hacia el nivel siguiente. */
  puntos = 0;
  /** Herramientas mejoradas, por número de bloque: reemplazan a la original cuando están en la mano. */
  readonly mejoradas = new Map<number, { herramienta: Herramienta; encantos: string[] }>();

  get pide(): number { return BASE + this.nivel * POR_NIVEL; }
  /** Avance hacia el nivel siguiente, de 0 a 1. */
  get parte(): number { return this.puntos / this.pide; }

  reiniciar(nivel = 0, puntos = 0): void { this.nivel = nivel; this.puntos = puntos; this.mejoradas.clear(); }
  /** Devuelve cuántos niveles se subieron. */
  sumar(k: number): number {
    const antes = this.nivel;
    this.puntos += k;
    while (this.puntos >= this.pide) { this.puntos -= this.pide; this.nivel++; }
    return this.nivel - antes;
  }
  /** Gasta niveles enteros y conserva el avance de la barra. Devuelve false, sin gastar, si no alcanzan. */
  gastar(niveles: number): boolean {
    if (this.nivel < niveles) return false;
    const { parte } = this;
    this.nivel -= niveles;
    this.puntos = Math.floor(parte * this.pide);
    return true;
  }
}
