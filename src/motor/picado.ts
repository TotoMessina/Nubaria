/** Cuánto más se tarda en sacar cualquier bloque que lo que dice su `dureza`. Es la perilla general del ritmo del juego. */
export const CALMA = 1.35;
/** Segundos que lleva, como mínimo, un bloque firme, por más mejoras que se junten. */
export const MINIMO_PICADO = 0.15;

/** Qué parte de un bloque se saca por segundo. `herramienta` y `mejora` multiplican la velocidad de la mano. */
export function ritmo({ dureza }: { dureza: number }, herramienta: number, mejora: number): number {
  const mano = dureza * CALMA;
  return 1 / Math.max(Math.min(MINIMO_PICADO, mano), mano / (herramienta * mejora));
}
