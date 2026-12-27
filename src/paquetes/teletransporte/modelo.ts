import * as THREE from 'three';
import { pieza, rombo, torno, unir, vuelta } from '../../render/piezas';

/** Una base baja de piedra, con un aro que brilla y cristales en las esquinas. Se pisa sin tropezar. */
export const base = (): THREE.BufferGeometry => unir(
  pieza(torno([[0, 0], [0.47, 0], [0.47, 0.05], [0.42, 0.09], [0, 0.09]], 20), '#4a4658', [0, 0, 0]),
  pieza(new THREE.TorusGeometry(0.33, 0.035, 6, 28).rotateX(Math.PI / 2), '#8ff0e4', [0, 0.095, 0]),
  pieza(new THREE.CylinderGeometry(0.13, 0.15, 0.03, 16), '#c79bff', [0, 0.1, 0]),
  ...vuelta(4, (c, s, a) => pieza(rombo(), '#c79bff', [c * 0.42, 0.17, s * 0.42], [0.09, 0.24, 0.09], [0, a, 0])),
);
export const chica = (): THREE.BufferGeometry => base().scale(0.62, 0.62, 0.62).rotateX(0.35).translate(0, -0.05, 0);
