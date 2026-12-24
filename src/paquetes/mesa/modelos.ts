import * as THREE from 'three';
import { pieza, unir } from '../../render/piezas';

const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
/** Cajón de madera con las nueve casillas marcadas arriba, y un serrucho y un martillo colgados de los costados. */
export const mesa = () => unir(
  pieza(caja(0.92, 0.8, 0.92), '#9a6f45', [0, 0.42, 0]),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pieza(caja(0.14, 0.86, 0.14), '#6d4a2e', [x * 0.43, 0.43, z * 0.43]))),
  pieza(caja(1, 0.12, 1), '#6d4a2e', [0, 0.92, 0]),
  ...[-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => pieza(caja(0.25, 0.02, 0.25), '#c99c66', [x * 0.29, 0.985, z * 0.29]))),
  ...[-1, 1].flatMap((k) => [
    pieza(caja(0.42, 0.13, 0.02), '#b9c0c6', [-0.04, 0.55, k * 0.47], [1, 1, 1], [0, 0, 0.35]),
    pieza(caja(0.13, 0.17, 0.03), '#5b3b23', [0.2, 0.64, k * 0.47], [1, 1, 1], [0, 0, 0.35]),
    pieza(caja(0.03, 0.44, 0.06), '#5b3b23', [k * 0.475, 0.5, 0]),
    pieza(caja(0.05, 0.12, 0.26), '#85878b', [k * 0.475, 0.7, 0]),
  ]),
);
export const mesaChica = () => mesa().translate(0, -0.5, 0).scale(0.36, 0.36, 0.36);
