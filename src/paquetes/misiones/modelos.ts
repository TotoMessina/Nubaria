import * as THREE from 'three';
import { bola, lamina, pieza, tubo, torno, unir, vuelta } from '../../render/piezas';

/** Flor azul de altura, con el centro dorado. Apoyada en y = 0. */
export const flor = (): THREE.BufferGeometry => unir(
  pieza(tubo([[0, 0, 0], [0.03, 0.2, 0.01], [0, 0.42, 0]], 0.018, 0.7), '#5f8a4a', [0, 0, 0]),
  ...vuelta(4, (_, __, a) => pieza(lamina(0.24, 0.09, 0.12), '#6f9a55', [0, 0.04, 0], [1, 1, 1], [0, a, 0.5])),
  ...vuelta(8, (_, __, a, i) => pieza(lamina(0.2, 0.11, 0.05), i % 2 ? '#2f5fd0' : '#4f86f0', [0, 0.42, 0], [1, 1, 1], [0, a, i % 2 ? 0.45 : 0.15])),
  pieza(bola(0.045), '#ffd36b', [0, 0.45, 0]),
);
/** Medallón de bronce parado de canto, con su cadena. */
export const medallon = (): THREE.BufferGeometry => unir(
  pieza(torno([[0, -0.02], [0.15, -0.02], [0.17, 0], [0.15, 0.02], [0, 0.02]], 20), '#d9a441', [0, 0.24, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
  pieza(new THREE.OctahedronGeometry(0.06), '#e85f5f', [0, 0.24, 0.02], [1, 1, 0.6]),
  pieza(new THREE.TorusGeometry(0.03, 0.009, 6, 12), '#b98234', [0, 0.43, 0]),
  pieza(new THREE.TorusGeometry(0.12, 0.008, 5, 20), '#b98234', [0, 0.54, 0], [0.7, 1, 1]),
);
export const catalejo = (): THREE.BufferGeometry => unir(
  pieza(torno([[0.032, -0.17], [0.036, -0.17], [0.036, -0.03], [0.032, -0.03]], 14), '#8a5a33', [0, 0, 0]),
  pieza(torno([[0.028, -0.03], [0.03, -0.03], [0.03, 0.09], [0.028, 0.09]], 14), '#d9a441', [0, 0, 0]),
  pieza(torno([[0, 0.17], [0.024, 0.17], [0.024, 0.09], [0.02, 0.09]], 14), '#8a5a33', [0, 0, 0]),
  ...[-0.17, -0.03, 0.09].map((y) => pieza(new THREE.TorusGeometry(0.036, 0.006, 6, 16), '#e8bb58', [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
  pieza(new THREE.CircleGeometry(0.032, 14), '#a8d8ea', [0, -0.168, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
);
/** Rosa de los vientos sobre un pie de piedra. */
export const rosa = (): THREE.BufferGeometry => unir(
  pieza(torno([[0, 0], [0.32, 0], [0.32, 0.08], [0.2, 0.14], [0.12, 0.3], [0.12, 0.42], [0.2, 0.48], [0, 0.48]], 12), '#8f8a84', [0, 0, 0]),
  pieza(new THREE.TorusGeometry(0.3, 0.025, 8, 28), '#d9a441', [0, 0.86, 0]),
  ...vuelta(8, (_, __, a, i) => pieza(new THREE.ConeGeometry(0.055, i % 2 ? 0.24 : 0.4, 4), i % 2 ? '#b98234' : i ? '#ffd36b' : '#e85f5f', [Math.sin(a) * (i % 2 ? 0.12 : 0.2), 0.86 + Math.cos(a) * (i % 2 ? 0.12 : 0.2), 0], [1, 1, 0.5], [0, 0, -a])),
  pieza(bola(0.06), '#fff1c4', [0, 0.86, 0.02]),
);
