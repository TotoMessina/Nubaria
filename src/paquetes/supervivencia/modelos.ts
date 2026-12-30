import * as THREE from 'three';
import type { Color, Equipo } from '../../motor/tipos';
import { seToma } from '../../render/brazo';
import { bola, cordon, lamina, pieza, tallada, torno, tubo, unir, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const MADERA = '#8a6440', OSCURA = '#5f4329', CUERO = '#6b4a38', HILO = '#e9e2d2';
const caja = (an: number, al: number, fo: number, color: Color, pos: Tres, giro?: Tres): G => pieza(new THREE.BoxGeometry(an, al, fo), color, pos, [1, 1, 1], giro);

/** Arco parado, con el agarre en el origen y la cuerda atrás. */
export const arco = (): G => unir(
  pieza(tubo([[-0.085, -0.46, 0], [-0.03, -0.38, 0], [0.012, -0.2, 0], [0, 0, 0], [0.012, 0.2, 0], [-0.03, 0.38, 0], [-0.085, 0.46, 0]], 0.022, 1, 24, 7), MADERA, [0, 0, 0]),
  pieza(cordon(0.027, -0.09, 0.09, 8, 0.009), CUERO, [0.002, 0, 0]),
  pieza(tubo([[-0.082, -0.45, 0], [-0.082, 0, 0], [-0.082, 0.45, 0]], 0.0045, 1, 4, 4), HILO, [0, 0, 0]),
  ...[-1, 1].map((k) => pieza(cordon(0.02, 0, 0.05, 3, 0.007), HILO, [-0.055, k * 0.42 - 0.025, 0])),
);
/** Flecha que apunta hacia +z, de 0,7 de largo. */
export const flecha = (): G => unir(
  pieza(new THREE.CylinderGeometry(0.011, 0.011, 0.62, 5), '#c9a877', [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
  pieza(tallada(new THREE.ConeGeometry(0.035, 0.1, 4), 0.003), '#85878b', [0, 0, 0.35], [1, 1, 0.5], [Math.PI / 2, 0, 0]),
  ...[0, 1, 2].map((k) => pieza(lamina(0.16, 0.07, 0, 0.1, 3), '#f1ede4', [0, 0, -0.3], [1, 1, 1], [k * 2.09, -Math.PI / 2 - 0.25, 0])),
);
export const flechaChica = (): G => seToma('pinza', flecha().scale(0.6, 0.6, 0.6).rotateY(0.9).rotateX(-0.5), 0, 0, 0);

/** Escudo de tablas con aro de hierro. El frente mira hacia +z. */
export const escudo = (): G => unir(
  ...[-2, -1, 0, 1, 2].map((k) => caja(0.066, [0.47, 0.44, 0.3][Math.abs(k)]!, 0.028, k % 2 ? MADERA : '#9a7048', [k * 0.069, 0, 0])),
  pieza(new THREE.TorusGeometry(0.225, 0.02, 6, 20), '#9aa3ab', [0, 0, 0.008], [0.86, 1.1, 1]),
  pieza(bola(0.075, 10), '#b9c1c8', [0, 0, 0.012], [1, 1, 0.7]),
  ...[[0, 0.18], [0, -0.18], [0.13, 0], [-0.13, 0]].map(([x, y]) => pieza(bola(0.014, 6), '#d5dadf', [x!, y!, 0.02])),
  // Por adentro: el travesaño y la correa.
  caja(0.34, 0.05, 0.02, OSCURA, [0, 0, -0.022]),
  pieza(tubo([[-0.09, 0.02, -0.02], [-0.05, 0.02, -0.07], [0.05, 0.02, -0.07], [0.09, 0.02, -0.02]], 0.013, 1, 10, 6), CUERO, [0, 0, 0]),
);

/** Cada pieza de armadura, del tamaño de un objeto en la mano. */
export const ARMADURAS: Record<Exclude<Equipo['lugar'], 'escudo'>, (c: Color, borde: Color) => G> = {
  cabeza: (c, b) => unir(
    pieza(torno([[0.15, -0.06], [0.155, 0.02], [0.13, 0.1], [0.07, 0.15], [0, 0.165]], 14), c, [0, 0, 0]),
    pieza(new THREE.TorusGeometry(0.153, 0.014, 5, 16), b, [0, -0.05, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
    caja(0.03, 0.14, 0.02, b, [0, -0.04, 0.155]),
    ...[-1, 1].map((k) => caja(0.02, 0.12, 0.12, c, [k * 0.145, -0.11, 0.01])),
  ),
  torso: (c, b) => unir(
    pieza(torno([[0.11, -0.16], [0.13, -0.08], [0.165, 0.06], [0.15, 0.13], [0.09, 0.16]], 12), c, [0, 0, 0], [1, 1, 0.62]),
    ...[-1, 1].map((k) => pieza(bola(0.075, 9), b, [k * 0.17, 0.1, 0], [1, 0.8, 1])),
    caja(0.016, 0.24, 0.02, b, [0, -0.02, 0.095]),
    caja(0.25, 0.03, 0.16, b, [0, -0.15, 0]),
  ),
  piernas: (c, b) => unir(
    caja(0.24, 0.07, 0.14, b, [0, 0.13, 0]),
    ...[-1, 1].flatMap((k) => [pieza(new THREE.CylinderGeometry(0.062, 0.048, 0.26, 9), c, [k * 0.064, -0.03, 0]), pieza(bola(0.042, 7), b, [k * 0.064, -0.03, 0.04], [1, 1, 0.6])]),
  ),
  pies: (c, b) => unir(...[-1, 1].flatMap((k) => [
    pieza(new THREE.CylinderGeometry(0.05, 0.047, 0.17, 9), c, [k * 0.08, 0.03, -0.02]),
    pieza(bola(0.06, 9), c, [k * 0.08, -0.06, 0.035], [0.85, 0.7, 1.5]),
    caja(0.095, 0.02, 0.19, b, [k * 0.08, -0.1, 0.025]),
  ])),
};
