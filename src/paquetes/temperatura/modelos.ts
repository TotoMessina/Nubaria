import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, cordon, pieza, torno, tubo, unir } from '../../render/piezas';

const PAJA = '#dcb95f', TRENZA = '#b98f3c', CINTA = '#b4533c', CUERO = '#7a5236', COSTURA = '#5a3a26';
const CUERPO: [number, number][] = [[0, -0.15], [0.08, -0.145], [0.125, -0.09], [0.135, 0], [0.11, 0.085], [0.05, 0.12], [0.04, 0.15]];

/** De ala ancha, apenas caída, con una cinta. */
export const sombrero = () => unir(
  pieza(torno([[0.27, -0.075], [0.275, -0.066], [0.2, -0.045], [0.125, -0.04], [0.118, 0.03], [0.085, 0.085], [0, 0.095]], 28), PAJA, [0, 0, 0]),
  ...[0.16, 0.2, 0.24].map((r) => pieza(new THREE.TorusGeometry(r, 0.004, 4, 28), TRENZA, [0, -0.045 - (r - 0.16) * 0.2, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
  pieza(new THREE.CylinderGeometry(0.124, 0.127, 0.03, 26, 1, true), CINTA, [0, -0.022, 0]),
);
/** `agua`: el color de lo que se ve en el pico; sin eso, está vacía. */
export const cantimplora = (agua?: Color) => unir(
  pieza(torno(CUERPO, 22), CUERO, [0, -0.02, 0], [1, 1, 0.62]),
  pieza(new THREE.TorusGeometry(0.128, 0.007, 5, 26), COSTURA, [0, -0.02, 0], [1, 1.05, 1]),
  pieza(new THREE.CylinderGeometry(0.036, 0.042, 0.04, 14), agua ?? '#d8c7a0', [0, 0.145, 0]),
  pieza(tubo([[-0.12, 0.02, 0], [-0.13, 0.15, 0], [0, 0.23, 0], [0.13, 0.15, 0], [0.12, 0.02, 0]], 0.009, 1, 20, 6), COSTURA, [0, 0, 0]),
);
/** El mate, con su bombilla. */
export const mate = () => unir(
  pieza(torno([[0, -0.14], [0.06, -0.135], [0.115, -0.07], [0.12, 0], [0.09, 0.07], [0.075, 0.1], [0.066, 0.1], [0.066, 0.07]], 22), '#9a5f34', [0, 0, 0]),
  pieza(cordon(0.077, 0.085, 0.11, 2, 0.008), '#c9ced2', [0, 0, 0]),
  pieza(bola(0.066, 10), '#6f8f3a', [0, 0.068, 0], [1, 0.4, 1]),
  pieza(tubo([[-0.02, 0.05, 0], [0.03, 0.16, 0], [0.07, 0.24, 0], [0.12, 0.265, 0]], 0.009, 1, 14, 6), '#dfe4e8', [0, 0, 0]),
);
