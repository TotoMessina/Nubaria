import * as THREE from 'three';
import type { Mundo } from '../../motor/mundo';
import type { Color, Vec3 } from '../../motor/tipos';
import { cristal, pieza, unir, vuelta, type Tres } from '../../render/piezas';

const MADERA: Color = '#a5764a', OSCURA: Color = '#6d4a2e', PIEDRA: Color = '#85878b', HIERRO: Color = '#9aa3ab', NEGRO: Color = '#3c3e44', COBRE: Color = '#c9784a', TELA: Color = '#ece4d0', CORREA: Color = '#4d4643';
type G = THREE.BufferGeometry;
const c = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.BoxGeometry(...tam), color, pos, [1, 1, 1], giro);
const cil = (r: number, l: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0], arriba = r, lados = 12): G => pieza(new THREE.CylinderGeometry(arriba, r, l, lados), color, pos, [1, 1, 1], giro);
const ACOSTADO: Tres = [Math.PI / 2, 0, 0];

/** Quietas, apoyadas en y = 0 y mirando a +z. */
export const quietas = {
  eje: () => unir(...[-0.44, 0.44].map((z) => c([0.3, 0.3, 0.07], OSCURA, [0, 0.5, z]))),
  ejeAlto: () => unir(...[0.05, 0.95].map((y) => c([0.3, 0.07, 0.3], OSCURA, [0, y, 0]))),
  engranaje: () => unir(...[-0.44, 0.44].flatMap((x) => [-0.44, 0.44].flatMap((z) => [c([0.1, 1, 0.1], OSCURA, [x, 0.5, z])])), ...[0.05, 0.95].flatMap((y) => [-0.44, 0.44].flatMap((k) => [c([0.8, 0.09, 0.09], MADERA, [0, y, k]), c([0.09, 0.09, 0.8], MADERA, [k, y, 0])]))),
  embrague: () => unir(c([0.8, 0.8, 0.8], PIEDRA, [0, 0.5, 0]), ...[-0.42, 0.42].flatMap((k) => [c([0.5, 0.5, 0.1], COBRE, [0, 0.5, k]), c([0.1, 0.5, 0.5], COBRE, [k, 0.5, 0])])),
  molino: () => unir(c([0.7, 0.75, 0.75], MADERA, [0, 0.45, -0.05]), c([0.8, 0.1, 0.9], OSCURA, [0, 0.05, 0]), c([0.62, 0.08, 0.9], OSCURA, [0.2, 0.92, -0.03], [0, 0, -0.6]), c([0.62, 0.08, 0.9], OSCURA, [-0.2, 0.92, -0.03], [0, 0, 0.6]), cil(0.1, 0.35, NEGRO, [0, 0.5, 0.45], ACOSTADO)),
  rueda: () => unir(...[-0.44, 0.44].map((z) => c([0.34, 0.34, 0.08], NEGRO, [0, 0.5, z]))),
  cinta: () => unir(c([0.82, 0.07, 1], CORREA, [0, 0.04, 0]), ...[-0.45, 0.45].map((x) => c([0.09, 0.14, 1], HIERRO, [x, 0.07, 0]))),
  elevador: () => unir(...[-0.44, 0.44].map((x) => c([0.09, 1, 0.12], HIERRO, [x, 0.5, -0.4])), c([0.8, 1, 0.05], CORREA, [0, 0.5, -0.44])),
  tolva: () => unir(...[0, 1, 2, 3].map((k) => { const a = (k * Math.PI) / 2; return c([0.98, 0.5, 0.08], HIERRO, [Math.sin(a) * 0.38, 0.72, Math.cos(a) * 0.38], [0, a, 0]).rotateX(0); }), c([0.6, 0.12, 0.6], NEGRO, [0, 0.44, 0]), c([0.34, 0.42, 0.34], HIERRO, [0, 0.21, 0])),
  caja: () => unir(c([0.88, 0.86, 0.88], MADERA, [0, 0.45, 0]), ...[-0.44, 0.44].flatMap((x) => [-0.44, 0.44].map((z) => c([0.12, 0.96, 0.12], OSCURA, [x, 0.48, z]))), ...[0.06, 0.9].flatMap((y) => [-0.45, 0.45].flatMap((k) => [c([0.84, 0.1, 0.08], OSCURA, [0, y, k]), c([0.08, 0.1, 0.84], OSCURA, [k, y, 0])])), c([0.16, 0.12, 0.06], HIERRO, [0, 0.62, 0.46])),
  sierra: () => unir(c([0.94, 0.5, 0.94], PIEDRA, [0, 0.25, 0]), c([1, 0.09, 1], MADERA, [0, 0.54, 0]), c([0.05, 0.02, 0.7], NEGRO, [0, 0.59, 0])),
  prensa: () => unir(c([1, 0.3, 1], PIEDRA, [0, 0.15, 0]), c([0.6, 0.06, 0.6], HIERRO, [0, 0.33, 0]), ...[-0.42, 0.42].map((x) => c([0.12, 0.6, 0.2], NEGRO, [x, 0.6, 0])), c([1, 0.14, 0.5], NEGRO, [0, 0.93, 0])),
  horno: () => unir(c([0.96, 0.8, 0.96], '#8f5140', [0, 0.4, 0]), c([1, 0.08, 1], PIEDRA, [0, 0.82, 0]), c([1, 0.08, 1], PIEDRA, [0, 0.04, 0]), c([0.46, 0.34, 0.04], NEGRO, [0, 0.32, 0.48]), c([0.6, 0.08, 0.08], PIEDRA, [0, 0.54, 0.49]), c([0.3, 0.2, 0.3], '#7c4536', [0, 0.92, -0.25])),
  taladro: () => unir(...[-0.42, 0.42].flatMap((x) => [-0.42, 0.42].map((z) => c([0.12, 1, 0.12], NEGRO, [x, 0.5, z]))), c([1, 0.24, 1], HIERRO, [0, 0.86, 0]), c([0.3, 0.16, 0.12], COBRE, [0, 0.8, 0.5])),
  palanca: (on: boolean) => unir(c([0.34, 0.1, 0.44], PIEDRA, [0, 0.05, 0]), c([0.07, 0.42, 0.07], MADERA, [0, 0.26, on ? 0.12 : -0.12], [on ? 0.6 : -0.6, 0, 0]), c([0.12, 0.1, 0.12], on ? '#ff6a48' : '#8d3b30', [0, 0.45, on ? 0.25 : -0.25])),
  boton: () => unir(c([0.4, 0.08, 0.4], PIEDRA, [0, 0.04, 0]), cil(0.12, 0.09, '#d35440', [0, 0.11, 0])),
  pisador: () => unir(c([0.86, 0.05, 0.86], PIEDRA, [0, 0.025, 0]), c([0.7, 0.04, 0.7], MADERA, [0, 0.06, 0])),
  sensor: (color: Color) => unir(c([0.5, 0.12, 0.5], PIEDRA, [0, 0.06, 0]), c([0.36, 0.06, 0.36], COBRE, [0, 0.15, 0]), pieza(cristal(), color, [0, 0.18, 0], [0.24, 0.34, 0.24])),
  inversor: () => unir(c([0.7, 0.08, 0.9], PIEDRA, [0, 0.04, 0]), c([0.08, 0.05, 0.8], COBRE, [0, 0.1, 0]), c([0.2, 0.2, 0.16], NEGRO, [0, 0.16, -0.15]), pieza(new THREE.ConeGeometry(0.16, 0.24, 3), COBRE, [0, 0.13, 0.3], [1, 1, 0.4], [Math.PI / 2, 0, 0])),
  lampara: (on: boolean) => unir(c([0.8, 0.8, 0.8], on ? '#fff0c0' : '#7d7563', [0, 0.5, 0]), ...[-0.42, 0.42].flatMap((x) => [-0.42, 0.42].map((z) => c([0.12, 0.98, 0.12], NEGRO, [x, 0.5, z]))), ...[0.06, 0.94].map((y) => c([0.96, 0.1, 0.96], NEGRO, [0, y, 0]))),
  puerta: (abierta: boolean) => (abierta ? unir(...[-0.46, 0.46].map((x) => c([0.08, 1, 0.24], HIERRO, [x, 0.5, 0]))) : unir(c([1, 1, 0.16], HIERRO, [0, 0.5, 0]), ...[0.12, 0.88].map((y) => c([1, 0.1, 0.22], NEGRO, [0, y, 0])), c([0.08, 0.7, 0.2], COBRE, [0, 0.5, 0]))),
};

/** Lados a los que sigue un cable, un bit por cada uno. */
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
export const ladosDelCable = (m: Mundo, [x, y, z]: Vec3, es: (num: number) => boolean, esCable: (num: number) => boolean): number =>
  LADOS.reduce((n, [a, b], k) => (es(m.get(x + a, y, z + b)) || esCable(m.get(x + a, y - 1, z + b)) || esCable(m.get(x + a, y + 1, z + b)) ? n | (1 << k) : n), 0);
export const cable = (lados = 3): G => unir(c([0.18, 0.06, 0.18], COBRE, [0, 0.03, 0]), ...LADOS.flatMap(([a, b], k) => (lados & (1 << k) ? [c(a ? [0.42, 0.05, 0.1] : [0.1, 0.05, 0.42], COBRE, [a * 0.29, 0.025, b * 0.29])] : [])));

/** Lo que se mueve. Las que giran tienen el eje en el origen, a lo largo de z. */
export const moviles = {
  eje: () => unir(c([0.16, 0.16, 1], MADERA, [0, 0, 0]), c([0.18, 0.05, 1], OSCURA, [0, 0, 0])),
  engranaje: () => unir(...ACOSTADOS.flatMap((g) => [cil(0.3, 0.12, MADERA, [0, 0, 0], g)]), ...vuelta(8, (co, s, a) => c([0.12, 0.12, 0.12], OSCURA, [co * 0.35, s * 0.35, 0], [0, 0, a])), cil(0.08, 1, OSCURA, [0, 0, 0], ACOSTADO)),
  molino: () => unir(cil(0.16, 0.2, NEGRO, [0, 0, 0], ACOSTADO), ...vuelta(4, (co, s, a) => c([1.6, 0.09, 0.07], OSCURA, [co * 0.8, s * 0.8, 0], [0, 0, a])), ...vuelta(4, (co, s, a) => c([1.15, 0.42, 0.03], TELA, [co * 1 - s * 0.23, s * 1 + co * 0.23, 0.01], [0, 0, a]))),
  rueda: () => unir(cil(0.13, 1, NEGRO, [0, 0, 0], ACOSTADO), ...[-0.3, 0.3].flatMap((z) => vuelta(4, (co, s, a) => c([1.2, 0.09, 0.07], OSCURA, [co * 0.6, s * 0.6, z], [0, 0, a]))), ...vuelta(8, (co, s, a) => c([0.34, 0.06, 0.76], MADERA, [co * 1.2, s * 1.2, 0], [0, 0, a])), ...[-0.3, 0.3].flatMap((z) => vuelta(8, (co, s, a) => c([0.07, 0.86, 0.06], OSCURA, [co * 1.02, s * 1.02, z], [0, 0, a])))),
  cinta: () => unir(...[0, 1, 2, 3].map((k) => c([0.8, 0.025, 0.05], '#7a706a', [0, 0.085, -0.5 + k * 0.25]))),
  elevador: () => unir(...[0, 1].flatMap((k) => [c([0.7, 0.05, 0.3], COBRE, [0, k * 0.5, -0.26]), c([0.7, 0.14, 0.04], COBRE, [0, 0.06 + k * 0.5, -0.12])])),
  sierra: () => unir(cil(0.36, 0.03, HIERRO, [0, 0, 0], ACOSTADO, 0.36, 20), ...vuelta(14, (co, s, a) => c([0.07, 0.07, 0.03], HIERRO, [co * 0.36, s * 0.36, 0], [0, 0, a + 0.4])), cil(0.07, 0.06, NEGRO, [0, 0, 0], ACOSTADO)),
  /** Molinete de palas, a lo largo de x. */
  cosechadora: () => unir(cil(0.05, 0.96, NEGRO, [0, 0, 0], [0, 0, Math.PI / 2]), ...vuelta(5, (co, s, a) => c([0.94, 0.05, 0.1], COBRE, [0, co * 0.24, s * 0.24], [-a, 0, 0])), ...[-0.42, 0.42].flatMap((x) => vuelta(5, (co, s, a) => c([0.03, 0.24, 0.03], HIERRO, [x, co * 0.12, s * 0.12], [a, 0, 0])))),
  prensa: () => unir(c([0.62, 0.16, 0.62], HIERRO, [0, 0, 0]), cil(0.09, 0.5, NEGRO, [0, 0.28, 0])),
  taladro: () => unir(cil(0.04, 0.55, HIERRO, [0, 0.12, 0], [0, 0, 0], 0.2, 7), ...[0, 1, 2, 3].map((k) => c([0.44 - k * 0.08, 0.05, 0.07], NEGRO, [0, 0.34 - k * 0.12, 0], [0, k * 0.8, 0.25])), cil(0.1, 0.4, NEGRO, [0, 0.5, 0])),
};
const ACOSTADOS: Tres[] = [ACOSTADO];

/** Para la mano y la mochila: el modelo, achicado y centrado. */
export const chica = (g: G, k = 0.32, alto = 0.5): G => g.translate(0, -alto, 0).scale(k, k, k);
export const mineral = (color: Color): G => unir(...([[0, 0, 0, 0.15], [0.1, -0.03, 0.06, 0.1], [-0.09, -0.04, 0.05, 0.1]] as const).map(([x, y, z, r], i) => pieza(new THREE.DodecahedronGeometry(r), i ? color : PIEDRA, [x, y, z])));
export const lingote = (color: Color): G => pieza(new THREE.CylinderGeometry(0.1, 0.14, 0.09, 4), color, [0, 0, 0], [1, 1, 1.8], [0, Math.PI / 4, 0]);
export const chapa = (): G => unir(c([0.3, 0.025, 0.3], HIERRO, [0, 0, 0]), ...[-0.11, 0.11].flatMap((x) => [-0.11, 0.11].map((z) => cil(0.015, 0.04, NEGRO, [x, 0.01, z]))));
