import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, pieza, torno, unir } from '../../render/piezas';

const caja = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
/** Frasco redondo con corcho, apoyado en y = 0. Mide 0,34. */
const botella = (color: Color, x = 0, y = 0, z = 0, tam = 1) => [
  pieza(torno([[0, 0], [0.07, 0], [0.115, 0.05], [0.12, 0.1], [0.08, 0.17], [0, 0.175]], 12), color, [x, y, z], [tam, tam, tam]),
  pieza(torno([[0.08, 0.17], [0.038, 0.2], [0.036, 0.27], [0.05, 0.275], [0.05, 0.29], [0, 0.29]], 12), '#dcebf0', [x, y, z], [tam, tam, tam]),
  pieza(torno([[0, 0.28], [0.032, 0.28], [0.036, 0.34], [0, 0.34]], 8), '#a5764a', [x, y, z], [tam, tam, tam]),
  // Un reflejo.
  pieza(bola(0.02, 6), '#ffffff', [x + 0.05 * tam, y + 0.13 * tam, z + 0.085 * tam], [tam, tam * 1.5, tam * 0.6]),
];
/** La que dura más lleva un diamante en el cuello. */
export const frasco = (color: Color, larga = false) => unir(...botella(color), ...(larga ? [pieza(new THREE.OctahedronGeometry(0.035), '#6fe0cf', [0, 0.21, 0.06])] : [])).translate(0, -0.17, 0);

/** Mesa de piedra con un caldero sobre brasas, y frascos y un libro a los costados. */
export const mesa = () => unir(
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pieza(caja(0.14, 0.44, 0.14), '#55585c', [x * 0.38, 0.22, z * 0.38]))),
  pieza(caja(0.96, 0.1, 0.96), '#6d4a2e', [0, 0.47, 0]),
  pieza(caja(0.98, 0.03, 0.98), '#8a6240', [0, 0.53, 0]),
  pieza(torno([[0, 0.545], [0.2, 0.545], [0.22, 0.58], [0.17, 0.585], [0, 0.585]], 12), '#e0702a', [0, 0, 0]),
  pieza(torno([[0.1, 0.59], [0.22, 0.63], [0.27, 0.74], [0.23, 0.86], [0.27, 0.89], [0.26, 0.91], [0.21, 0.89], [0.21, 0.85]], 16), '#33353b', [0, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.215, 0.215, 0.02, 16), '#7bd46a', [0, 0.85, 0]),
  ...[[0.08, 0.05, 0.035], [-0.07, -0.06, 0.026], [-0.02, 0.1, 0.02]].map(([x, z, r]) => pieza(bola(r!, 7), '#b8f0a0', [x!, 0.865, z!])),
  ...botella('#e8556d', 0.36, 0.545, 0.34, 0.8), ...botella('#3f9fd0', -0.37, 0.545, 0.35, 0.7), ...botella('#f0c541', 0.38, 0.545, -0.36, 0.65),
  pieza(caja(0.22, 0.05, 0.17), '#6b3f8f', [-0.34, 0.57, -0.35], [1, 1, 1], [0, 0.4, 0]), pieza(caja(0.2, 0.03, 0.15), '#efe3c8', [-0.34, 0.6, -0.35], [1, 1, 1], [0, 0.4, 0]),
);
export const mesaChica = () => mesa().translate(0, -0.45, 0).scale(0.34, 0.34, 0.34);
