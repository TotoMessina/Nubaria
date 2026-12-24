import { ALTO, type Mundo } from './mundo';
import type { Vec3 } from './tipos';

/** Bloques de techo con los que ya no entra nada de luz del día. Un techo de casa o una copa de árbol tienen menos de `DESDE`. */
const DESDE = 2, TOTAL = 6;
const COLUMNAS = [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]] as const;

/** Qué tan bajo tierra está un punto: 0 al aire libre, 1 en el fondo de una cueva. */
export function encierro(m: Mundo, [x, y, z]: Vec3): number {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z);
  let suma = 0;
  for (const [dx, dz] of COLUMNAS) {
    let n = 0;
    for (let k = b + 1; k < ALTO && n < TOTAL; k++) if (m.solido(a + dx, k, c + dz)) n++;
    suma += Math.max(0, n - DESDE) / (TOTAL - DESDE);
  }
  return suma / COLUMNAS.length;
}
