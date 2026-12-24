import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, lamina, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import type { Dibujo, Fruto } from './modelos';

/* Las que nacen de una cruza. */
const hoja = (c: Color, ang: number, pos: Tres, largo: number, ancho: number, sube: number, caida = largo * 0.3) => pieza(lamina(largo, ancho, caida, 0.35, 4), c, pos, [1, 1, 1], [0, -ang, sube]);
const brote = (c: Color) => unir(pieza(tubo([[0, 0, 0], [0.01, 0.08, 0], [0, 0.15, 0]], 0.014, 0.7, 4, 5), c, [0, 0, 0]), ...vuelta(3, (_, __, a) => hoja(c, a, [0, 0.14, 0], 0.17, 0.1, 0.5, 0.05)));
const mata = (c: Color, n: number, largo: number, sube = 0.7) => vuelta(n, (_, __, a, i) => hoja(c, a, [0, 0.02, 0], largo + (i % 3) * 0.04, largo * 0.5, sube + (i % 2) * 0.25));
const cabo = (c: Color, pos: Tres, k = 1) => vuelta(5, (_, __, a) => hoja(c, a, pos, 0.05 * k, 0.025 * k, 0.1, 0.012));

const roja = (h: Color, f: Color, [x, y, z]: Tres, k = 1) => [pieza(torno([[0, -0.075], [0.03, -0.05], [0.055, 0], [0.05, 0.035], [0, 0.05]], 9), f, [x, y, z], [k, k, k]), ...cabo(h, [x, y + 0.045 * k, z], k * 1.2)];
export const frutilla: Dibujo = (e, h, f) => (e === 1 ? brote(h) : unir(...mata(h, 8, 0.32), ...(e === 3 ? vuelta(4, (c, s) => roja(h, f, [c * 0.29, 0.13, s * 0.29], 1.15)).flat() : [])));
export const frutoFrutilla: Fruto = (h, f) => unir(...roja(h, f, [0.05, 0, 0], 1.5), ...roja(h, f, [-0.07, 0.03, 0.03], 1.25));

const redondo = (h: Color, f: Color, [x, y, z]: Tres, r: number) => [pieza(bola(r, 11), f, [x, y, z], [1.1, 0.9, 1.1]), ...cabo(h, [x, y + r * 0.88, z], r * 13)];
/** Mata alta atada a un palo. */
export const tomate: Dibujo = (e, h, f) => {
  if (e === 1) return brote(h);
  const alto = e === 3 ? 0.85 : 0.6;
  return unir(
    pieza(new THREE.CylinderGeometry(0.018, 0.022, 0.95, 5), '#a98f70', [0.04, 0.475, 0]), pieza(tubo([[0, 0, 0], [-0.03, alto * 0.5, 0.02], [0.02, alto, 0]], 0.018, 0.6, 5, 5), h, [0, 0, 0]),
    ...vuelta(10, (_, __, a, i) => hoja(h, a * 3, [0, alto * (0.15 + i * 0.085), 0], 0.3 - i * 0.012, 0.15, 0.25)),
    ...(e === 3 ? vuelta(5, (c, s, _, i) => redondo(h, f, [c * 0.19, 0.24 + i * 0.12, s * 0.19], 0.075)).flat() : []),
  );
};
export const frutoTomate: Fruto = (h, f) => unir(...redondo(h, f, [0, 0, 0], 0.13));

/** Gajos alrededor del centro, como los de una calabaza. */
const gajos = (f: Color, [x, y, z]: Tres, r: number) => [
  ...vuelta(8, (c, s, a) => pieza(bola(r * 0.55, 8), f, [x + c * r * 0.5, y, z + s * r * 0.5], [1.05, 1.35, 0.8], [0, -a, 0])),
  pieza(tubo([[0, 0, 0], [0.01, r * 0.3, 0], [0.04, r * 0.5, 0.01]], r * 0.11, 0.8, 3, 5), '#6f7a3c', [x, y + r * 0.6, z]),
];
/** Guía que se arrastra por el suelo, con hojas anchas. */
const guia = (h: Color) => [pieza(tubo([[-0.38, 0.03, -0.3], [-0.1, 0.05, -0.36], [0.2, 0.04, -0.2], [0.36, 0.04, 0.15], [0.2, 0.03, 0.38]], 0.016, 0.6, 10, 5), h, [0, 0, 0]), ...([[-0.32, -0.32], [-0.05, -0.36], [0.24, -0.16], [0.36, 0.18], [-0.28, 0.24]] as const).map(([x, z], i) => hoja(h, i * 1.9, [x, 0.12, z], 0.28, 0.24, 0.35))];
export const calabaza: Dibujo = (e, h, f) => (e === 1 ? brote(h) : unir(...guia(h), ...(e === 3 ? gajos(f, [-0.02, 0.19, 0.03], 0.26) : gajos('#9fae52', [-0.02, 0.07, 0.03], 0.1))));
export const frutoCalabaza: Fruto = (_h, f) => unir(...gajos(f, [0, 0, 0], 0.15));

const rayada = (f: Color, pos: Tres, r: number) => [pieza(bola(r, 16), f, pos, [1.3, 1, 1]), ...vuelta(6, (_, __, a) => pieza(new THREE.TorusGeometry(r * 1.004, r * 0.045, 4, 20), '#1f4f27', pos, [1.3, 1, 1], [a / 2, 0, 0]).clone())];
export const sandia: Dibujo = (e, h, f) => (e === 1 ? brote(h) : unir(...guia(h), ...rayada(f, [-0.02, e === 3 ? 0.2 : 0.07, 0.03], e === 3 ? 0.21 : 0.07)));
/** Una tajada. */
export const frutoSandia: Fruto = (_h, f) => {
  const tajada = (r: number, ancho: number, c: Color) => pieza(new THREE.CylinderGeometry(r, r, ancho, 18, 1, false, 0, Math.PI), c, [0, 0.07, 0], [1, 1, 1], [Math.PI / 2, 0, 0]).rotateY(Math.PI / 2);
  return unir(tajada(0.2, 0.07, f), tajada(0.18, 0.074, '#e9efc8'), tajada(0.165, 0.078, '#e0413f'));
};

const choclo = (h: Color, f: Color, pos: Tres, giro: Tres, k = 1) => [
  pieza(torno([[0, -0.1], [0.035, -0.09], [0.045, 0], [0.035, 0.09], [0, 0.13]], 9), f, pos, [k, k, k], giro),
  ...vuelta(3, (c, s, a) => pieza(lamina(0.17, 0.07, 0.02, 0.4, 4), h, [pos[0] + c * 0.012, pos[1] - 0.09 * k, pos[2] + s * 0.012], [k, k, k], [0, -a, 1.25])),
];
export const maiz: Dibujo = (e, h, f) => {
  if (e === 1) return brote(h);
  const alto = e === 3 ? 0.82 : 0.6;
  return unir(
    pieza(tubo([[0, 0, 0], [0.01, alto * 0.5, 0], [0, alto, 0]], 0.026, 0.5, 4, 6), h, [0, 0, 0]),
    ...vuelta(8, (_, __, a, i) => hoja(h, a * 2.5, [0, alto * (0.08 + i * 0.1), 0], 0.4 - i * 0.02, 0.08, 0.85, 0.26)),
    ...(e === 3 ? [...choclo(h, f, [0.08, 0.42, 0.02], [0, 0, -0.35]), ...choclo(h, f, [-0.075, 0.55, -0.02], [0, 0, 0.35]), ...vuelta(5, (_, __, a) => pieza(lamina(0.16, 0.015, 0.04, 0.2, 3), '#d9b75c', [0, alto, 0], [1, 1, 1], [0, -a, 1.1]))] : []),
  );
};
export const frutoMaiz: Fruto = (h, f) => unir(...choclo(h, f, [0, 0, 0], [0, 0, 0], 1.45));
