import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, cordon, mango, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const MADERA: Color = '#8a6440', OSCURA: Color = '#5f4329', CUERO: Color = '#6b4a38', HIERRO: Color = '#4d5157', CLARO: Color = '#8b949c', HILO: Color = '#e9e2d2';
/** El metal de cada calidad y su adorno. */
const METAL: readonly (readonly [Color, Color])[] = [['#aeb6bd', '#7a828a'], ['#c9d3dc', '#b98a4a'], ['#dfe9f2', '#e0b354']];
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(tallada(new THREE.BoxGeometry(...tam), 0.003), color, pos, [1, 1, 1], giro);

/** Lanza parada: asta larga, guarda en cono y punta de hoja. */
export const lanza = (n: number): G => { const [m, adorno] = METAL[n]!; return unir(
  ...mango(-0.5, 1.05, 0.026, n ? '#7a3f35' : MADERA, CUERO),
  pieza(torno([[0.028, 0.24], [0.1, 0.13], [0.105, 0.115], [0.03, 0.12]], 14), adorno, [0, 0, 0]),
  pieza(torno([[0.034, 1.0], [0.036, 1.08], [0.02, 1.12]], 10), adorno, [0, 0, 0]),
  pieza(tallada(new THREE.ConeGeometry(0.06, 0.3, 4), 0.002), m, [0, 1.25, 0], [1, 1, 0.45]),
).scale(1, 0.82, 1); };
/** Maza: cabeza de hierro con seis aletas. */
export const maza = (n: number): G => { const [m, adorno] = METAL[n]!; return unir(
  ...mango(-0.26, 0.36, 0.032, OSCURA, CUERO),
  pieza(torno([[0.036, 0.3], [0.05, 0.33], [0.07, 0.42], [0.05, 0.54], [0, 0.58]], 12), m, [0, 0, 0]),
  ...vuelta(6, (c, s, a) => pieza(tallada(new THREE.BoxGeometry(0.085, 0.19, 0.022), 0.002), m, [c * 0.085, 0.43, s * 0.085], [1, 1, 1], [0, -a, 0])),
  pieza(new THREE.TorusGeometry(0.04, 0.011, 6, 16), adorno, [0, 0.3, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(bola(0.026, 8), adorno, [0, 0.59, 0]),
); };
/** Ballesta parada: la culata abajo y el arco cruzado arriba, para que apunte hacia adelante como las demás. */
export const ballesta = (n: number): G => { const [m, adorno] = METAL[n]!; return unir(
  caja([0.075, 0.78, 0.07], MADERA, [0, 0.12, 0]), caja([0.09, 0.2, 0.12], OSCURA, [0, -0.24, -0.025]), caja([0.02, 0.6, 0.012], OSCURA, [0, 0.2, 0.04]),
  pieza(tubo([[-0.33, 0.33, 0.02], [-0.2, 0.43, 0.02], [0, 0.47, 0.02], [0.2, 0.43, 0.02], [0.33, 0.33, 0.02]], 0.022, 1, 20, 6), m, [0, 0, 0]),
  pieza(tubo([[-0.33, 0.33, 0.03], [0, 0.18, 0.05], [0.33, 0.33, 0.03]], 0.005, 1, 10, 4), HILO, [0, 0, 0]),
  pieza(cordon(0.05, 0.42, 0.49, 3, 0.009), CUERO, [0, 0, 0.01]), pieza(new THREE.TorusGeometry(0.045, 0.01, 6, 14), adorno, [0, 0.56, 0], [1, 1.4, 1]),
  pieza(tubo([[0, -0.08, -0.035], [0, -0.13, -0.09], [0, -0.05, -0.12]], 0.01, 1, 8, 5), adorno, [0, 0, 0]),
); };
export const DE = { lanza, maza, ballesta } as const;

/** Yunque sobre un tronco, con el martillo apoyado. Mide un bloque. */
export const yunque = (): G => unir(
  pieza(torno([[0, 0], [0.33, 0], [0.31, 0.06], [0.29, 0.36], [0.3, 0.42], [0, 0.42]], 14), OSCURA, [0, 0, 0]), ...[0.1, 0.33].map((y) => pieza(new THREE.TorusGeometry(0.302, 0.016, 5, 20), CLARO, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
  caja([0.42, 0.08, 0.32], HIERRO, [0, 0.46, 0]), caja([0.22, 0.14, 0.2], HIERRO, [0, 0.56, 0]), caja([0.5, 0.15, 0.27], HIERRO, [0.02, 0.7, 0]), caja([0.46, 0.012, 0.24], CLARO, [0.02, 0.78, 0]),
  pieza(new THREE.ConeGeometry(0.095, 0.3, 12), HIERRO, [-0.36, 0.71, 0], [1, 1, 1.05], [0, 0, Math.PI / 2]),
  pieza(new THREE.CylinderGeometry(0.016, 0.018, 0.34, 7), MADERA, [0.1, 0.81, 0.03], [1, 1, 1], [Math.PI / 2, 0, 0.7]), caja([0.09, 0.075, 0.16], CLARO, [0.2, 0.825, -0.085], [0, -0.7, 0]),
);
export const yunqueChico = (): G => yunque().scale(0.42, 0.42, 0.42).translate(0, -0.17, 0);
