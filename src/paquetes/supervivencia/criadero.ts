import type { Juego } from '../../motor/juego';
import type { Color, Vec3 } from '../../motor/tipos';
import type { Clase, Monstruo, Rasgos } from './monstruo';

/** En qué se diferencia de los demás de su clase: un jefe, una momia. */
export interface Extra { /** El `id` de su página del cuaderno. */ id: string; rasgos?: Partial<Rasgos>; escala?: number; tono?: Color }
/** Para que otros paquetes pongan monstruos y flechas donde les haga falta. Se arma al cargar cada mundo. */
export interface Criadero {
  nacer(clase: Clase, pos: Vec3, extra?: Extra): Monstruo;
  flecha(pos: Vec3, vel: Vec3, dano: number, causa: string): void;
  /** Una flecha de quien juega. */
  tirar(pos: Vec3, vel: Vec3, dano: number): void;
}
export const criaderos = new WeakMap<Juego, Criadero>();
