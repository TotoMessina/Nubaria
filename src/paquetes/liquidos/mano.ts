import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';

/** Cambia lo que hay en la mano. Si había varios, el que se usó sigue ahí y se descuenta aparte. */
export function cambiarPor(j: Juego, id: string): void {
  const inv = j.inventario, num = j.registro.num(id);
  if (inv.sinFin || inv.casillas[inv.elegido]!.k > 1) inv.sumar(num); else inv.reemplazar(num);
}
export const chapuzon = (): void => sonar({ tono: 260, hasta: 620, dura: 0.22, onda: 'sine', volumen: 0.1 });
