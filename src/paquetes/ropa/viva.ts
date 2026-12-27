import type { Juego } from '../../motor/juego';

/** Lo que comparte la ropa con otros paquetes, en `juego.datos.ropa`. */
export interface RopaViva {
  /** Cuánta fama suma lo que se lleva puesto. */
  readonly estilo: number;
  /** Algo elegante de lo puesto, para que lo comenten: "ese saco". */
  lindo(): string | null;
  /** Los ids de lo puesto, para saber cuánto abriga. */
  puestas(): string[];
  /** El probador en la tienda, o el ropero en casa. */
  abrir(tienda: boolean): void;
  /** La presentación, al empezar un mundo. */
  crear(): void;
}
export const ropaDe = (j: Juego): RopaViva | undefined => j.datos.ropa as RopaViva | undefined;
