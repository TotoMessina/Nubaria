import type { Juego } from '../../motor/juego';
import type { Color } from '../../motor/tipos';
import type { Tela } from '../../render/brazo';
import type { Persona, Postura, Ropa } from '../habitantes/persona';
import type { Talle } from '../habitantes/talle';

/** Un traje que tapa la ropa, de otro paquete. No es una prenda: ni se compra ni suma estilo. */
export interface Traje { /** De quién es: «Hilandera». */ readonly nombre: string; readonly puesto: boolean; /** El cuerpo de quien lo lleva puesto, y cómo se planta. */ readonly talle?: Talle; readonly postura?: Postura; /** Deja ver la cara de la nariz para abajo. */ readonly abierto?: boolean; armar(): Ropa; tela(): Tela & { piel: Color }; cambiar(): void }

/** Lo que comparte la ropa con otros paquetes, en `juego.datos.ropa`. */
export interface RopaViva {
  /** Cuánta fama suma lo que se lleva puesto. */
  readonly estilo: number;
  /** Algo elegante de lo puesto, para que lo comenten: "ese saco". */
  lindo(): string | null;
  /** Los ids de lo puesto, para saber cuánto abriga. */
  puestas(): string[];
  /** El traje del rol que está usando quien juega, si se ganó uno. */
  traje: Traje | null;
  /** Los que se puede poner ahora: en casa, cualquiera de los que ganó. */
  trajes: ((casa: boolean) => Traje[]) | null;
  /** Vuelve a pintar los brazos con lo que se ve puesto. */
  abrigar(): void;
  /** Sube cada vez que cambia lo que se ve de quien juega. */
  readonly version: number;
  /** Quien juega, de cuerpo entero, con lo que lleva puesto ahora. */
  figura(): Persona;
  /** El probador en la tienda, o el ropero en casa. */
  abrir(tienda: boolean): void;
  /** La presentación, al empezar un mundo. */
  crear(): void;
}
export const ropaDe = (j: Juego): RopaViva | undefined => j.datos.ropa as RopaViva | undefined;
