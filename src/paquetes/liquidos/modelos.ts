import type * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { pieza, torno, tubo, unir } from '../../render/piezas';

/** Un balde de madera con aros; `lleno` es el color de lo que lleva. */
export function balde(lleno?: Color): THREE.BufferGeometry {
  const partes = [
    pieza(torno([[0, -0.13], [0.105, -0.13], [0.14, 0.12], [0.122, 0.12], [0.092, -0.11], [0, -0.11]], 16), '#a07a4e', [0, 0, 0]),
    ...[[-0.08, 0.114], [0.07, 0.136]].map(([y, r]) => pieza(torno([[r!, y! - 0.013], [r! + 0.006, y! - 0.013], [r! + 0.008, y! + 0.013], [r!, y! + 0.013]], 16), '#55585c', [0, 0, 0])),
    pieza(tubo([[-0.135, 0.09, 0], [-0.1, 0.2, 0], [0, 0.245, 0], [0.1, 0.2, 0], [0.135, 0.09, 0]], 0.008), '#55585c', [0, 0, 0]),
  ];
  if (lleno) partes.push(pieza(torno([[0, 0.085], [0.118, 0.085]], 16), lleno, [0, 0, 0]));
  return unir(...partes);
}
