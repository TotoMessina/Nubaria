import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, cordon, lamina, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

/** Devuelve la planta en una etapa: 1 brote, 2 crecida, 3 con frutos. */
export type Dibujo = (etapa: 1 | 2 | 3, hoja: Color, fruto: Color) => THREE.BufferGeometry;
/** Hoja que sale del centro hacia `ang`; `sube` es cuánto apunta para arriba, en radianes. */
const hoja = (c: Color, ang: number, alto: number, largo: number, ancho: number, sube: number, caida = largo * 0.35) =>
  pieza(lamina(largo, ancho, caida), c, [0, alto, 0], [1, 1, 1], [0, -ang, sube]);
const brote = (c: Color) => unir(
  pieza(tubo([[0, 0, 0], [0.015, 0.08, 0.01], [0, 0.17, 0]], 0.014, 0.7, 5), c, [0, 0, 0]),
  ...vuelta(2, (_, __, a) => hoja(c, a, 0.16, 0.18, 0.1, 0.55, 0.05)), hoja(c, 1.5, 0.17, 0.09, 0.05, 1.1, 0.01),
);

/** Baya con la coronita de abajo, colgada hacia arriba de su hilo. */
const bayita = (f: Color, verde: Color, pos: Tres, r: number) => [
  pieza(bola(r, 11), f, pos, [1.12, 0.92, 1.12]),
  ...vuelta(4, (_, __, a) => pieza(lamina(r * 0.95, r * 0.55, r * -0.35, 0.3, 3), verde, [pos[0], pos[1] - r * 0.95, pos[2]], [1, 1, 1], [0, -a, 0.2])),
];
/** Mata baja con bayas pálidas que flotan sobre las hojas, atadas por un hilo. */
export const baya: Dibujo = (e, h, f) => e === 1 ? brote(h) : unir(
  ...vuelta(7, (_, __, a, i) => hoja(h, a, 0.02, 0.42 + (i % 3) * 0.05, 0.2, 0.75 + (i % 2) * 0.2, 0.24)),
  ...vuelta(4, (_, __, a) => hoja(h, a + 0.4, 0.04, 0.28, 0.13, 1.15, 0.08)),
  ...(e === 3 ? vuelta(3, (c, s, _, i) => {
    const y = 0.56 + i * 0.09;
    return [pieza(tubo([[0, 0.04, 0], [c * 0.09, 0.25, s * 0.09], [c * 0.2, y - 0.1, s * 0.2]], 0.009, 0.6), h, [0, 0, 0]), ...bayita(f, h, [c * 0.2, y, s * 0.2], 0.1 + i * 0.01)];
  }).flat() : []),
);

const raiz = (f: Color) => [
  pieza(torno([[0, -0.16], [0.02, -0.1], [0.05, -0.04], [0.15, 0.04], [0.215, 0.15], [0.2, 0.26], [0.13, 0.335], [0.05, 0.35], [0, 0.345]], 14), f, [0, 0, 0]),
  ...[0.12, 0.2, 0.28].map((y, i) => pieza(new THREE.TorusGeometry([0.202, 0.213, 0.183][i]!, 0.004, 4, 16), '#c96a3c', [0, y, 0], [1, 1, 1], [Math.PI / 2 + 0.05 * (i - 1), 0, 0])),
];
/** Penacho de hojas azules; maduro, la raíz encendida asoma de la tierra. */
export const nabo: Dibujo = (e, h, f) => e === 1 ? brote(h) : unir(
  ...vuelta(e === 3 ? 7 : 5, (_, __, a, i) => hoja(h, a, e === 3 ? 0.33 : 0.02, 0.4 + (i % 2) * 0.07, 0.15, 1.0 + (i % 2) * 0.22, 0.13)),
  ...(e === 3 ? raiz(f) : []),
);

const flor = (f: Color, y: number, k = 1) => [
  ...vuelta(6, (_, __, a) => pieza(lamina(0.27 * k, 0.17 * k, 0.05 * k, 0.5).rotateX(0.45), f, [0, y, 0], [1, 1, 1], [0, -a, 0.3])),
  ...vuelta(5, (_, __, a) => pieza(lamina(0.15 * k, 0.09 * k, 0.01, 0.5, 4), f, [0, y + 0.015 * k, 0], [1, 1, 1], [0, -a - 0.4, 0.8])),
  pieza(bola(0.042 * k, 8), '#e88a4f', [0, y + 0.03 * k, 0], [1, 0.8, 1]),
];
/** Tallo alto con una flor en forma de molinete. */
export const soplo: Dibujo = (e, h, f) => {
  if (e === 1) return brote(h);
  const alto = e === 3 ? 0.72 : 0.5;
  return unir(
    pieza(tubo([[0, 0, 0], [0.03, alto * 0.35, 0.01], [-0.015, alto * 0.7, 0], [0, alto, 0]], 0.021, 0.6, 9), h, [0, 0, 0]),
    ...vuelta(4, (_, __, a, i) => hoja(h, a, 0.03 + i * 0.05, 0.34 - i * 0.03, 0.12, 0.6, 0.14)),
    ...(e === 3 ? flor(f, alto) : [
      pieza(torno([[0, 0], [0.045, 0.03], [0.055, 0.08], [0.03, 0.15], [0, 0.18]], 9), f, [0, alto - 0.02, 0]),
      ...vuelta(4, (_, __, a) => hoja(h, a, alto - 0.02, 0.12, 0.06, 1.15, 0)),
    ]),
  );
};

/* ---- En la mano, en el piso y en la mochila ---- */
export type Fruto = (hoja: Color, fruto: Color) => THREE.BufferGeometry;
export const frutoBaya: Fruto = (h, f) => unir(...vuelta(3, (c, s, _, i) => bayita(f, h, [c * 0.075, 0.05 + i * 0.05, s * 0.075], 0.075)).flat());
export const frutoNabo: Fruto = (h, f) => {
  const g = unir(...raiz(f), ...vuelta(5, (_, __, a, i) => hoja(h, a, 0.34, 0.2 + (i % 2) * 0.06, 0.09, 1.15, 0.05)));
  return g.scale(0.58, 0.58, 0.58).translate(0, -0.02, 0);
};
export const frutoSoplo: Fruto = (h, f) => unir(...flor(f, 0.1, 0.72), pieza(tubo([[0, 0.1, 0], [0.01, 0, 0.01], [0, -0.1, 0]], 0.012, 0.8, 5), h, [0, 0, 0]), hoja(h, 0.6, -0.04, 0.12, 0.06, 0.5, 0.03));
/** Tres semillas con forma de gota y la punta verde. */
export const semillas: Fruto = (h, f) => unir(...vuelta(3, (c, s, a, i) => [
  pieza(torno([[0, -0.05], [0.035, -0.03], [0.045, 0.005], [0.03, 0.045], [0, 0.085]], 9), f, [c * 0.055, 0.05 + i * 0.02, s * 0.055], [1, 1, 0.75], [s * 0.5, a, -c * 0.5]),
  pieza(lamina(0.06, 0.03, 0.01, 0.3, 3), h, [c * 0.09, 0.12 + i * 0.02, s * 0.09], [1, 1, 1], [0, -a, 0.9]),
]).flat());
/** Frasco de barro con tapa de tela atada. */
export const frasco = (barro: Color, trapo: Color): THREE.BufferGeometry => unir(
  pieza(torno([[0, -0.07], [0.085, -0.07], [0.112, -0.03], [0.118, 0.04], [0.095, 0.1], [0.075, 0.12], [0.078, 0.14]], 16), barro, [0, 0, 0]),
  pieza(torno([[0.108, 0.105], [0.1, 0.12], [0.08, 0.128], [0.084, 0.155], [0.05, 0.175], [0, 0.18]], 14), trapo, [0, 0, 0]),
  pieza(cordon(0.084, 0.126, 0.138, 2, 0.007), '#8a6a4a', [0, 0, 0]),
);
