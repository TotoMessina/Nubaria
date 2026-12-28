import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, pieza, tallada, torno, unir, vuelta, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const MADERA: Color = '#8a6440', OSCURA: Color = '#5f4329', HIERRO: Color = '#6d757c', SOGA: Color = '#c9b48a', CARDO: Color = '#6b4a86';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(tallada(new THREE.BoxGeometry(...tam), 0.004), color, pos, [1, 1, 1], giro);
const palo = (r: number, h: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0], lados = 9): G => pieza(new THREE.CylinderGeometry(r, r, h, lados), color, pos, [1, 1, 1], giro);
const chico = (g: G, k: number, y: number): G => g.scale(k, k, k).translate(0, y, 0);
const ruedas = (x: number, zs: readonly number[], r: number): G[] => [-1, 1].flatMap((k) => zs.flatMap((z) => [palo(r, 0.1, OSCURA, [k * x, r, z], [0, 0, Math.PI / 2], 14), palo(r * 0.3, 0.14, HIERRO, [k * x, r, z], [0, 0, Math.PI / 2], 8)]));

/** El eje del puente, en el piso de la puerta. El puente sale hacia +z. */
export const eje = (): G => unir(caja([1, 0.9, 1], OSCURA, [0, 0.45, 0]), caja([1, 0.1, 0.86], MADERA, [0, 0.95, -0.05]), palo(0.09, 1, HIERRO, [0, 0.93, 0.42], [0, 0, Math.PI / 2]), ...[-0.3, 0.3].map((x) => caja([0.12, 0.16, 0.2], HIERRO, [x, 0.92, 0.36])));
/** Un tramo del puente bajo: tablas a ras del piso. */
export const tablon = (): G => unir(...[-0.375, -0.125, 0.125, 0.375].map((z, i) => caja([1, 0.14, 0.235], i % 2 ? MADERA : '#7d5a39', [0, 0.93, z])), ...[-0.34, 0.34].map((x) => caja([0.12, 0.12, 1], OSCURA, [x, 0.8, 0])));
/** Un tramo del puente levantado: tablas paradas y dos flejes de hierro. */
export const hoja = (): G => unir(...[-0.375, -0.125, 0.125, 0.375].map((x, i) => caja([0.235, 1, 0.16], i % 2 ? MADERA : '#7d5a39', [x, 0.5, 0.3])), ...[0.2, 0.8].map((y) => caja([1, 0.1, 0.05], HIERRO, [0, y, 0.4])), ...[-0.38, 0, 0.38].flatMap((x) => [0.2, 0.8].map((y) => pieza(bola(0.035, 6), HIERRO, [x, y, 0.43]))));
export const puenteChico = (): G => chico(unir(eje(), tablon().translate(0, 0, 1), tablon().translate(0, 0, 2)).translate(0, 0, -1), 0.13, -0.1);

/** Una ballesta grande sobre un pie. Tira hacia +z. */
export const balista = (): G => unir(
  ...vuelta(3, (c, s) => palo(0.05, 0.85, OSCURA, [c * 0.2, 0.38, s * 0.2], [-s * 0.45, 0, c * 0.45])), palo(0.09, 0.3, HIERRO, [0, 0.78, 0]),
  caja([0.16, 0.12, 1.1], MADERA, [0, 0.96, 0.02]), caja([0.06, 0.04, 1], OSCURA, [0, 1.03, 0.04]),
  ...[-1, 1].flatMap((k) => [caja([0.5, 0.09, 0.08], HIERRO, [k * 0.26, 0.98, 0.36], [0, k * 0.45, 0]), palo(0.012, 0.62, SOGA, [k * 0.25, 0.99, 0.02], [Math.PI / 2, 0, k * 0.95])]),
  palo(0.02, 0.8, '#c9a877', [0, 1.07, 0.1], [Math.PI / 2, 0, 0]), pieza(new THREE.ConeGeometry(0.045, 0.14, 6), HIERRO, [0, 1.07, 0.56], [1, 1, 1], [Math.PI / 2, 0, 0]), palo(0.015, 0.4, HIERRO, [0, 0.95, -0.55], [0, 0, Math.PI / 2]),
);
export const balistaChica = (): G => chico(balista(), 0.3, -0.2);

const paño = (ancho: number, largo: number): G[] => [pieza(new THREE.BoxGeometry(ancho, largo, 0.02), CARDO, [0, -largo / 2, 0]), ...vuelta(7, (c, s, a) => pieza(new THREE.ConeGeometry(0.02, 0.13, 4), '#d6b8ea', [c * 0.08, -largo * 0.4 + s * 0.08, 0.02], [1, 1, 1], [0, 0, a - Math.PI / 2])), pieza(bola(0.055, 8), '#7da04a', [0, -largo * 0.47, 0.02])];
/** El estandarte de Cardo: violeta, con una flor de cardo. */
export const trofeo = (): G => unir(pieza(torno([[0, 0], [0.2, 0], [0.17, 0.06], [0.05, 0.1], [0, 0.1]], 12), '#6f6a66', [0, 0, 0]), palo(0.03, 1.9, OSCURA, [0, 0.98, 0]), palo(0.02, 0.72, OSCURA, [0, 1.84, 0.05], [0, 0, Math.PI / 2]), pieza(new THREE.ConeGeometry(0.05, 0.16, 6), HIERRO, [0, 2, 0]), ...paño(0.62, 0.95).map((g) => g.translate(0, 1.82, 0.06)));
export const trofeoChico = (): G => chico(trofeo(), 0.3, -0.3);

/** Escalera de `h` metros, apoyada: los pies salen un poco hacia +z. */
export const escala = (h: number): G => { const l = Math.hypot(h + 0.5, 0.5); return unir(...[-0.24, 0.24].map((x) => palo(0.04, l, MADERA, [x, l / 2, 0])), ...Array.from({ length: Math.floor(l / 0.36) }, (_, i) => palo(0.026, 0.5, SOGA, [0, 0.25 + i * 0.36, 0], [0, 0, Math.PI / 2]))); };
/** El ariete: un carro con techo. Avanza hacia +z. El tronco va aparte. */
export const ariete = (): G => unir(
  ...ruedas(0.72, [-0.75, 0.75], 0.3), ...[-0.6, 0.6].map((x) => caja([0.12, 0.14, 2.2], OSCURA, [x, 0.42, 0])), ...[-0.95, 0.95].flatMap((z) => [-0.6, 0.6].map((x) => caja([0.1, 1.3, 0.1], MADERA, [x, 1.05, z]))),
  ...[-1, 1].map((k) => caja([0.86, 0.07, 2.5], CARDO, [k * 0.36, 1.86, 0], [0, 0, -k * 0.55])), caja([0.12, 0.1, 2.5], OSCURA, [0, 2.08, 0]), ...[-0.6, 0.6].map((z) => caja([1.3, 0.08, 0.08], OSCURA, [0, 1.62, z])),
);
export const tronco = (): G => unir(palo(0.19, 2.5, '#7a5636', [0, 0, 0], [Math.PI / 2, 0, 0], 12), pieza(torno([[0.21, 0], [0.24, 0.12], [0.16, 0.3], [0, 0.36]], 12), HIERRO, [0, 0, 1.2], [1, 1, 1], [Math.PI / 2, 0, 0]), ...[-0.6, 0.6].flatMap((z) => [-0.1, 0.1].map((x) => palo(0.016, 0.62, SOGA, [x, 0.4, z]))));
/** La catapulta mira hacia +z. El brazo va aparte y gira en x, a 0,95 de alto. */
export const catapulta = (): G => unir(...ruedas(0.75, [-0.8, 0.8], 0.28), ...[-0.55, 0.55].flatMap((x) => [caja([0.14, 0.16, 2.3], OSCURA, [x, 0.42, 0]), caja([0.12, 1, 0.12], MADERA, [x, 0.95, 0.2]), caja([0.1, 1.1, 0.1], MADERA, [x, 0.85, 0.55], [-0.6, 0, 0])]), caja([1.3, 0.14, 0.14], HIERRO, [0, 1.42, 0.22]), palo(0.09, 1.2, SOGA, [0, 0.92, 0], [0, 0, Math.PI / 2]));
export const brazo = (): G => unir(caja([0.14, 0.12, 1.9], MADERA, [0, 0, -0.75]), pieza(torno([[0, 0], [0.18, 0.02], [0.26, 0.14], [0.22, 0.14], [0, 0.05]], 12), OSCURA, [0, 0.05, -1.65]));
export const bala = (): G => pieza(new THREE.DodecahedronGeometry(0.28, 1), '#8f8b86', [0, 0, 0]);
export const virote = (): G => unir(palo(0.025, 0.85, '#c9a877', [0, 0, 0], [Math.PI / 2, 0, 0]), pieza(new THREE.ConeGeometry(0.05, 0.16, 6), HIERRO, [0, 0, 0.5], [1, 1, 1], [Math.PI / 2, 0, 0]));
/** Casco de la hueste, para la cabeza, y su garrote acolchado. */
export const casco = (): G => unir(pieza(torno([[0.2, 0], [0.205, 0.06], [0.17, 0.17], [0.07, 0.25], [0, 0.26]], 14), HIERRO, [0, 0, 0]), caja([0.05, 0.13, 0.03], HIERRO, [0, -0.03, 0.19]), pieza(new THREE.ConeGeometry(0.05, 0.2, 6), CARDO, [0, 0.33, 0]));
export const garrote = (): G => unir(palo(0.028, 0.66, OSCURA, [0, 0.28, 0]), pieza(torno([[0, 0], [0.09, 0.04], [0.1, 0.2], [0, 0.28]], 10), '#d8c9a8', [0, 0.52, 0]), pieza(new THREE.TorusGeometry(0.095, 0.016, 6, 14), CARDO, [0, 0.64, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
export const saco = (): G => unir(pieza(torno([[0, 0], [0.18, 0.02], [0.22, 0.16], [0.1, 0.34], [0.13, 0.42], [0, 0.4]], 12), '#c9b48a', [0, 0, 0]), pieza(new THREE.TorusGeometry(0.1, 0.02, 6, 12), '#e0b354', [0, 0.34, 0], [1, 1, 1], [Math.PI / 2, 0, 0]));
export const marca = (): G => new THREE.RingGeometry(1.1, 1.45, 26).rotateX(-Math.PI / 2);
