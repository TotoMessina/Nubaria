import type { Juego } from '../../motor/juego';
import { sonar } from '../../motor/sonido';

/** Cambia lo que hay en la mano. El que se usó lo descuenta el motor. */
export function cambiarPor(j: Juego, id: string): void {
  const inv = j.inventario, num = j.registro.num(id), queda = inv.cuenta(inv.actual) > 1, lugar = inv.elegido;
  inv.sumar(num);
  if (queda || inv.sinFin) return;
  const otro = inv.barra.indexOf(num);
  if (otro >= 0 && otro !== lugar) inv.despejar(otro);
  inv.poner(lugar, num);
}
export const chapuzon = (): void => sonar({ tono: 260, hasta: 620, dura: 0.22, onda: 'sine', volumen: 0.1 });
