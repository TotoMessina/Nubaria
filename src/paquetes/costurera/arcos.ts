import type { Mundo } from '../../motor/mundo';
import type { Final } from './reglas';

/** Con qué se ve cada final: nada, el hilo de siempre o el de oro. */
export const pideArco = (f: Final | null, hilo: number, oro: number): number => (f === 'descoser' ? 0 : f === 'gobernar' ? oro : hilo);
/** Las celdas de los arcos que siguen como las hizo el mundo. Hay que mirarlo antes de cambiarlas. */
export const propios = (m: Mundo, arcos: readonly number[], hilo: number): number[] => arcos.filter((i) => m.celdas[i] === hilo && !m.cambios.has(i));
/**
 * Cambia los arcos por `pone`, salvo lo que tocó quien juega. No queda anotado como cambio: se vuelve a hacer al abrir
 * la partida, así no pesa en el guardado y se puede deshacer entero.
 */
export function vestir(m: Mundo, arcos: readonly number[], pone: number): number {
  let n = 0;
  for (const i of arcos) {
    if (m.cambios.has(i) || m.celdas[i] === pone) continue;
    m.cambiar(...m.posicion(i), pone);
    m.cambios.delete(i);
    n++;
  }
  return n;
}
