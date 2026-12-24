import * as THREE from 'three';
import { bola, pieza, tallada, torno, unir, type Tres } from '../../render/piezas';

const caja = (tam: Tres, color: `#${string}`, pos: Tres) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.006), color, pos);
/** Campana de bronce colgada de un travesaño. */
export const campana = () => unir(
  caja([0.96, 0.1, 0.12], '#6d4a2e', [0, 0.95, 0]),
  pieza(new THREE.TorusGeometry(0.06, 0.02, 6, 14), '#4a4745', [0, 0.86, 0]),
  pieza(torno([[0, 0.82], [0.09, 0.81], [0.15, 0.74], [0.18, 0.56], [0.21, 0.36], [0.3, 0.2], [0.33, 0.16], [0.29, 0.16], [0.18, 0.34], [0, 0.72]], 24), '#c9973f', [0, 0, 0]),
  pieza(new THREE.TorusGeometry(0.2, 0.012, 6, 28), '#e8c06a', [0, 0.42, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
  pieza(torno([[0, 0.12], [0.02, 0.2], [0.012, 0.6], [0, 0.6]], 8), '#4a4745', [0, 0, 0]),
  pieza(bola(0.055, 10), '#8f6a2c', [0, 0.13, 0]),
);
