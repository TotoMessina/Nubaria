import * as THREE from 'three';
import { pieza, rombo, unir } from '../../render/piezas';

const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
/** Bloque de piedra oscura con paño rojo, cuatro diamantes en las esquinas y un libro abierto que flota encima. */
export const mesa = () => unir(
  pieza(caja(0.94, 0.14, 0.94), '#2b2438', [0, 0.07, 0]),
  pieza(caja(0.78, 0.42, 0.78), '#3a2f4c', [0, 0.35, 0]),
  pieza(caja(0.96, 0.12, 0.96), '#2b2438', [0, 0.62, 0]),
  pieza(caja(0.8, 0.02, 0.8), '#a3303a', [0, 0.69, 0]),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pieza(rombo(), '#8fd6cb', [x * 0.4, 0.71, z * 0.4], [0.13, 0.13, 0.13]))),
  // Las dos mitades del libro, con las hojas encima de la tapa.
  ...[-1, 1].flatMap((k) => [
    pieza(caja(0.25, 0.02, 0.34), '#6b3f8f', [k * 0.12, 0.86, 0], [1, 1, 1], [0, 0, k * 0.3]),
    pieza(caja(0.22, 0.03, 0.3), '#efe3c8', [k * 0.112, 0.885, 0], [1, 1, 1], [0, 0, k * 0.3]),
  ]),
);
export const mesaChica = () => mesa().translate(0, -0.45, 0).scale(0.34, 0.34, 0.34);
