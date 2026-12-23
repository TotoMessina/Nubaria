import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, cordon, lamina, mango, pieza, rombo, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

/** La caña: mango con cordón, carrete, y una vara fina que se curva hacia adelante. */
export const cana = () => unir(
  ...mango(-0.3, 0.12, 0.034, '#a98f70', '#8c4a3d'),
  pieza(tubo([[0, 0.1, 0], [0, 0.45, 0], [0, 0.8, -0.025], [0, 1.12, -0.1]], 0.02, 0.3, 14, 7), '#c79a5e', [0, 0, 0]),
  ...[0.42, 0.72, 0.98].flatMap((y) => [
    pieza(cordon(0.02, y - 0.02, y + 0.02, 3, 0.005), '#8c4a3d', [0, 0, y > 0.6 ? -0.02 * (y - 0.4) * 3 : 0]),
    pieza(new THREE.TorusGeometry(0.02, 0.005, 6, 12), '#c79a4b', [0, y, 0.03 - (y > 0.6 ? 0.06 * (y - 0.4) : 0)], [1, 1, 1], [Math.PI / 2, 0, 0]),
  ]),
  // Carrete, a un costado.
  pieza(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), '#e8dcc4', [0.055, 0.17, 0], [1, 1, 1], [0, 0, Math.PI / 2]),
  ...[0.028, 0.082].map((x) => pieza(new THREE.CylinderGeometry(0.066, 0.066, 0.01, 18), '#8d8c99', [x, 0.17, 0], [1, 1, 1], [0, 0, Math.PI / 2])),
  pieza(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6), '#c79a4b', [0.1, 0.19, 0.02], [1, 1, 1], [0.6, 0, 0]),
  pieza(bola(0.016, 8), '#c9785f', [0.11, 0.225, 0.045]),
);

/** Un pez de cuerpo entero, de unos 0,34 de largo, con la cabeza hacia -x. */
const pez = (lomo: Color, panza: Color, aleta: Color, alto: number, ojo: Color = '#1d1a38') => [
  pieza(bola(0.1, 14), lomo, [0, 0.008, 0], [1.45, alto, 0.62]),
  pieza(bola(0.094, 14), panza, [-0.005, -0.016, 0], [1.4, alto * 0.86, 0.64]),
  ...[-0.55, 0.55].map((a) => pieza(lamina(0.13, 0.075, 0, 0.1), aleta, [0.125, 0, 0], [1, 1, 1], [Math.PI / 2, 0, a])),
  pieza(lamina(0.14, 0.09, 0.03, 0.1), aleta, [-0.05, 0.07 * alto, 0], [1, 1, 1], [Math.PI / 2, 0, 0.42]),
  ...[-1, 1].flatMap((k) => [
    pieza(lamina(0.085, 0.05, 0.02), aleta, [-0.04, -0.02, k * 0.055], [1, 1, 1], [0, -k * 0.7, -0.35]),
    pieza(bola(0.02, 8), '#fff3e2', [-0.1, 0.022, k * 0.037]),
    pieza(bola(0.012, 8), ojo, [-0.106, 0.024, k * 0.05]),
  ]),
];
export const brumina = () => unir(...pez('#7fa3c9', '#eef3f7', '#a9c6e2', 0.62));
export const farolito = () => unir(
  ...pez('#4a4478', '#7d6bb0', '#9a86d6', 0.95),
  pieza(tubo([[-0.06, 0.08, 0], [-0.13, 0.17, 0], [-0.2, 0.13, 0]], 0.007, 0.7), '#7d6bb0', [0, 0, 0]),
  pieza(bola(0.03, 10), '#ffe08a', [-0.205, 0.11, 0]),
  ...[-1, 1].flatMap((k) => [0, 1, 2].map((i) => pieza(bola(0.011, 6), '#ffe08a', [-0.03 + i * 0.045, 0.01, k * (0.061 - i * 0.006)]))),
);
/** Manta: dos alas anchas, vista desde arriba. */
export const manta = () => unir(
  pieza(bola(0.1, 14), '#3f6f7d', [0, 0, 0], [1.3, 0.38, 0.85]),
  pieza(bola(0.095, 14), '#f1ead8', [0, -0.012, 0], [1.25, 0.34, 0.85]),
  ...[-1, 1].flatMap((k) => [
    pieza(lamina(0.25, 0.2, -0.05, 0.1), '#3f6f7d', [-0.01, 0.008, k * 0.03], [1, 1, 1], [0, -k * (Math.PI / 2 - 0.25), 0]),
    pieza(lamina(0.22, 0.17, -0.05, 0.1), '#f1ead8', [-0.01, -0.004, k * 0.03], [1, 1, 1], [0, -k * (Math.PI / 2 - 0.25), 0]),
    pieza(tubo([[-0.1, 0, k * 0.045], [-0.15, 0.004, k * 0.055], [-0.17, 0, k * 0.035]], 0.012, 0.4), '#3f6f7d', [0, 0, 0]),
    pieza(bola(0.013, 8), '#1d1a38', [-0.085, 0.018, k * 0.06]),
    ...[0, 1].map((i) => pieza(bola(0.014, 6), '#6fe0cf', [0.03 - i * 0.05, 0.034, k * (0.02 + i * 0.012)], [1, 0.4, 1])),
  ]),
  pieza(tubo([[0.11, 0, 0], [0.2, 0.015, 0.01], [0.3, 0, -0.01]], 0.011, 0.2), '#3f6f7d', [0, 0, 0]),
);
/** Cuenco de barro con guiso, trozos y una cuchara. */
export const guiso = () => unir(
  pieza(torno([[0, -0.08], [0.07, -0.08], [0.075, -0.065], [0.13, -0.01], [0.15, 0.05], [0.138, 0.052], [0.12, 0.005], [0, 0]], 18), '#8a5a44', [0, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.135, 0.125, 0.012, 18), '#e0a25a', [0, 0.03, 0]),
  ...vuelta(5, (c, s, a, i) => pieza(rombo(), i % 2 ? '#eef3f7' : '#ff8a4f', [c * 0.07, 0.04, s * 0.07], [0.05, 0.035, 0.05], [0, a, 0.3])),
  pieza(lamina(0.07, 0.04, 0.01), '#8fb35a', [0.01, 0.045, 0.01], [1, 1, 1], [0, 0.8, 0]),
  pieza(tubo([[0.06, 0.04, 0.03], [0.14, 0.1, 0.06], [0.2, 0.17, 0.08]], 0.011, 0.8), '#c79a5e', [0, 0, 0]),
);
/** Algo que sube envuelto en bruma: no se sabe qué es hasta tenerlo. */
export const bulto = () => unir(...([[0, 0, 0, 1], [0.08, 0.03, 0.02, 0.7], [-0.07, 0.04, 0.03, 0.75], [0.01, 0.08, -0.04, 0.7], [0.02, -0.05, 0.05, 0.7]] as const)
  .map(([x, y, z, k]) => pieza(bola(0.1, 10), '#dfe6f2', [x, y, z] as Tres, [k, k * 0.85, k])));
export const corcho = () => unir(
  pieza(torno([[0, -0.1], [0.05, -0.085], [0.1, 0]], 14), '#fff3e2', [0, 0, 0]),
  pieza(torno([[0.1, 0], [0.085, 0.055], [0.03, 0.095], [0, 0.1]], 14), '#f03a1c', [0, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 6), '#ffc65c', [0, 0.15, 0]),
);
/** Signo de exclamación. */
export const alerta = () => unir(
  pieza(new THREE.CylinderGeometry(0.055, 0.03, 0.26, 8), '#ffffff', [0, 0.2, 0]),
  pieza(bola(0.04, 8), '#ffffff', [0, 0, 0]),
);
