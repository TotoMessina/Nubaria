import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { pieza, tallada, torno, unir, type Tres } from '../../render/piezas';

const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.006), color, pos, [1, 1, 1], giro);
/** Un atril con el libro abierto, una cinta y la pluma en su tintero. */
export const libro = () => unir(
  pieza(torno([[0, 0], [0.2, 0], [0.19, 0.05], [0.06, 0.1], [0.04, 0.3], [0.055, 0.5], [0.04, 0.72], [0, 0.74]], 12), '#6d4a2e', [0, 0, 0]),
  caja([0.66, 0.04, 0.46], '#9a6f45', [0, 0.8, 0], [0.42, 0, 0]), caja([0.66, 0.05, 0.04], '#6d4a2e', [0, 0.72, 0.21], [0.42, 0, 0]),
  caja([0.56, 0.02, 0.38], '#8a4a35', [0, 0.83, 0], [0.42, 0, 0]),
  ...[-1, 1].map((k) => caja([0.25, 0.03, 0.34], '#efe3c8', [k * 0.128, 0.852, 0], [0.42, 0, k * 0.07])),
  ...[-1, 1].flatMap((k) => [0, 1, 2, 3].map((i) => caja([0.16, 0.004, 0.012], '#6b5a4a', [k * 0.128, 0.905 - i * 0.03, -0.085 + i * 0.062], [0.42, 0, 0]))),
  caja([0.022, 0.006, 0.4], '#c4574a', [0.01, 0.872, 0.02], [0.42, 0, 0]),
  pieza(torno([[0, 0], [0.04, 0], [0.045, 0.04], [0.025, 0.06], [0, 0.062]], 10), '#2f3440', [0.27, 0.9, -0.14]),
  caja([0.012, 0.2, 0.03], '#f4efe2', [0.28, 1.02, -0.15], [0.2, 0, -0.25]),
);
export const libroChico = () => libro().scale(0.36, 0.36, 0.36).translate(0, -0.2, 0);
