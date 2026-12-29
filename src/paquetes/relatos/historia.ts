import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';
import type { Dialogo, Vec3 } from '../../motor/tipos';
import { CULTURAS } from '../ciudades';
import type { Ciudad } from '../ciudades/tipos';
import type { Habitante } from '../ciudades/vida';
import type { Con, Guardado } from './reglas';

export type Opciones = Dialogo['opciones'];
/** Lo que las historias le piden a quien las lleva. */
export interface Mesa {
  g(): Guardado;
  ciudad(j: Juego, d: Con): Ciudad | undefined;
  /** Abre una charla con el color del dominio. */
  decir(j: Juego, d: Con, nombre: string, oficio: string, parrafos: readonly string[], opciones: Opciones): void;
  /** Pasa al paso que sigue: lo anota, lo hace sonar y mueve la marca. */
  avanza(j: Juego, d: Con, paso: number): void;
  /** Algo cambió adentro de un paso: se guarda y se mueve la marca. */
  anota(j: Juego, d: Con): void;
  tarjeta(v: { titulo: string; grande: string; parte: number; apura: boolean } | null): void;
}
export interface Historia {
  /** Lo que hay que preparar al empezarla. */
  empieza(j: Juego): void;
  /** Qué hay que ir a ver ahora. */
  meta(j: Juego): { nombre: string; detalle: string; pos: Readonly<Vec3> } | null;
  /** Cuánto va, para la nota. */
  van(): string;
  /** Lo que alguien de esa ciudad suma a su charla. */
  persona(j: Juego, h: Habitante): Opciones;
  /** Lo que se puede hacer con quien manda ahí en un paso del medio. */
  senor(j: Juego, nombre: string, volver: () => void): Opciones;
  actualizar(j: Juego, dt: number): void;
  /** Lo dibujado se fue con el mundo anterior. */
  olvidar(): void;
}

export const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>): number => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const medio = (p: Readonly<Vec3>, h = 0): Vec3 => [p[0] + 0.5, p[1] + h, p[2] + 0.5];
export const acorde = (...tonos: number[]): void => tonos.forEach((tono, i) => sonar({ tono, dura: 0.45, onda: 'triangle', volumen: 0.08, demora: i * 0.11 }));
/** Dónde trabaja alguien de esa ciudad. */
export const puestoDe = (c: Ciudad | undefined, rol: string | undefined): Vec3 | null => { const p = c && CULTURAS[c.cultura]!.roles.find((x) => x.id === rol)?.puesto; return (p && c.lugares[p]?.[0]) || null; };
export const oficioDe = (c: Ciudad | undefined, rol: string | undefined): string => (c && CULTURAS[c.cultura]!.roles.find((x) => x.id === rol)?.oficio) || '';
