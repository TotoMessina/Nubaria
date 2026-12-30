import type { Juego } from '../../motor/juego';
import type { Niveles } from './reglas';

/** Lo que se comparte con otros paquetes, en `juego.datos.fisico`. */
export interface FisicoVivo {
  readonly niveles: Readonly<Niveles>;
  /** «Atlética»: concuerda con «contextura». */
  readonly nombre: string;
  /** Lo que ayuda ese cuerpo: 1 es lo de siempre, y `abrigo` es la parte del frío que frena. */
  readonly ayuda: { pica: number; paso: number; abrigo: number };
}
export const fisicoDe = (j: Juego): FisicoVivo | undefined => j.datos.fisico as FisicoVivo | undefined;
