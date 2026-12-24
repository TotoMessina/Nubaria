import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, cordon, lamina, mango, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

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
/** Mata baja con arándanos que flotan sobre las hojas, atadas por un hilo. */
export const baya: Dibujo = (e, h, f) => e === 1 ? brote(h) : unir(
  ...vuelta(7, (_, __, a, i) => hoja(h, a, 0.02, 0.42 + (i % 3) * 0.05, 0.2, 0.75 + (i % 2) * 0.2, 0.24)),
  ...vuelta(4, (_, __, a) => hoja(h, a + 0.4, 0.04, 0.28, 0.13, 1.15, 0.08)),
  ...(e === 3 ? vuelta(3, (c, s, _, i) => {
    const y = 0.56 + i * 0.09;
    return [pieza(tubo([[0, 0.04, 0], [c * 0.09, 0.25, s * 0.09], [c * 0.2, y - 0.1, s * 0.2]], 0.009, 0.6), h, [0, 0, 0]), ...bayita(f, h, [c * 0.2, y, s * 0.2], 0.1 + i * 0.01)];
  }).flat() : []),
);

const raiz = (f: Color) => [
  pieza(torno([[0, -0.19], [0.018, -0.16], [0.045, -0.06], [0.08, 0.06], [0.112, 0.2], [0.122, 0.28], [0.1, 0.335], [0.045, 0.35], [0, 0.345]], 14), f, [0, 0, 0]),
  ...[-0.01, 0.1, 0.24].map((y, i) => pieza(new THREE.TorusGeometry([0.057, 0.089, 0.117][i]!, 0.004, 4, 16), '#c96a3c', [0, y, 0], [1, 1, 1], [Math.PI / 2 + 0.05 * (i - 1), 0, 0])),
];
/** Penacho de hojas; madura, la zanahoria asoma de la tierra. */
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

/** Una caña de trigo desde (x, z), inclinada hacia afuera; con `espiga`, madura y con el peso doblándola. */
const cana = (x: number, z: number, alto: number, abre: number, c: Color, espiga: Color | null) => {
  const X = x * (1 + abre), Z = z * (1 + abre), punta: Tres = [X * 1.12, alto, Z * 1.12];
  return [
    pieza(tubo([[x, 0, z], [x * 1.05, alto * 0.5, z * 1.05], [X, alto * 0.85, Z], punta], 0.0095, 0.6, 4, 4), c, [0, 0, 0]),
    ...(espiga ? [
      pieza(torno([[0, -0.02], [0.02, 0.02], [0.026, 0.07], [0.018, 0.13], [0, 0.17]], 6), espiga, punta, [1, 1, 1], [z * 1.4, 0, -x * 1.4]),
      ...[0, 2.1, 4.2].map((a) => pieza(tubo([[0, 0, 0], [Math.cos(a) * 0.03, 0.1, Math.sin(a) * 0.03]], 0.003, 0.4, 1, 3), espiga, [punta[0], punta[1] + 0.09, punta[2]], [1, 1, 1], [z * 1.4, 0, -x * 1.4])),
    ] : []),
  ];
};
/** Mata de cañas que se dora al madurar. */
export const trigo: Dibujo = (e, h, f) => {
  const n = e === 1 ? 7 : 11, alto = [0.16, 0.5, 0.66][e - 1]!, c = e === 3 ? f : h;
  return unir(
    ...vuelta(n, (_, __, a, i) => { const g = a * 3.1 + i, r = 0.08 + (i % 4) * 0.085; return cana(Math.cos(g) * r, Math.sin(g) * r, alto * (0.86 + (i % 3) * 0.1), 0.12, c, e === 3 ? f : null); }).flat(),
    ...(e === 1 ? [] : vuelta(8, (cos, sen, a, i) => pieza(lamina(alto * 0.5, 0.03, alto * 0.16, 0.3, 3), c, [cos * 0.17, alto * (0.18 + (i % 3) * 0.12), sen * 0.17], [1, 1, 1], [0, -a, 1]))),
  );
};

/** Una papa: bola desparejo con ojitos. */
const tuberculo = (f: Color, pos: Tres, r: number, giro = 0) => [
  pieza(tallada(bola(r, 10), r * 0.12), f, pos, [1.28, 0.86, 1], [0, giro, 0.15]),
  ...[[0.7, 0.55, 0.45], [-0.6, 0.6, 0.5], [0.1, 0.72, -0.6]].map(([x, y, z]) => { const c = Math.cos(giro), s = Math.sin(giro); return pieza(bola(r * 0.09, 5), '#80603a', [pos[0] + (x! * c + z! * s) * r, pos[1] + y! * r, pos[2] + (z! * c - x! * s) * r], [1, 0.6, 1]); }),
];
/** Mata tupida; madura, florece en blanco y las papas asoman de la tierra. */
export const papa: Dibujo = (e, h, f) => e === 1 ? brote(h) : unir(
  ...vuelta(5, (c, s, a, i) => [
    pieza(tubo([[0, 0, 0], [c * 0.1, 0.16, s * 0.1], [c * 0.17, 0.32 + (i % 2) * 0.07, s * 0.17]], 0.014, 0.6, 4, 5), h, [0, 0, 0]),
    ...[0.35, 0.7, 1].flatMap((k, n) => [-0.8, 0.8].map((q) => pieza(lamina(0.16, 0.11, 0.03, 0.3, 4), h, [c * 0.17 * k, 0.1 + k * (0.22 + (i % 2) * 0.07), s * 0.17 * k], [1, 1, 1], [0, -a + q + n * 0.4, 0.35]))),
  ]).flat(),
  ...(e === 3 ? [
    ...vuelta(3, (c, s, _, i) => [
      ...vuelta(5, (_c, _s, a) => pieza(lamina(0.05, 0.045, 0.004, 0.2, 2), '#f3eef6', [c * 0.13, 0.47 + i * 0.03, s * 0.13], [1, 1, 1], [0, -a, 0.35])),
      pieza(bola(0.014, 6), '#efc23e', [c * 0.13, 0.485 + i * 0.03, s * 0.13]),
    ]).flat(),
    ...tuberculo(f, [0.24, 0.045, 0.12], 0.085, 0.4), ...tuberculo(f, [-0.2, 0.035, 0.2], 0.07, 2), ...tuberculo(f, [-0.06, 0.04, -0.27], 0.08, 3.6),
  ] : []),
);

/* ---- En la mano, en el piso y en la mochila ---- */
export type Fruto = (hoja: Color, fruto: Color) => THREE.BufferGeometry;
export const frutoBaya: Fruto = (h, f) => unir(...vuelta(3, (c, s, _, i) => bayita(f, h, [c * 0.075, 0.05 + i * 0.05, s * 0.075], 0.075)).flat());
export const frutoNabo: Fruto = (h, f) => {
  const g = unir(...raiz(f), ...vuelta(5, (_, __, a, i) => hoja(h, a, 0.34, 0.2 + (i % 2) * 0.06, 0.09, 1.15, 0.05)));
  return g.scale(0.66, 0.8, 0.66).translate(0, -0.06, 0);
};
export const frutoSoplo: Fruto = (h, f) => unir(...flor(f, 0.1, 0.72), pieza(tubo([[0, 0.1, 0], [0.01, 0, 0.01], [0, -0.1, 0]], 0.012, 0.8, 5), h, [0, 0, 0]), hoja(h, 0.6, -0.04, 0.12, 0.06, 0.5, 0.03));
/** Un manojo atado al medio. */
export const frutoTrigo: Fruto = (_h, f) => unir(
  ...vuelta(9, (c, s, _a, i) => { const r = i % 2 ? 0.05 : 0.025; return [
    pieza(tubo([[c * r * 1.7, -0.17, s * r * 1.7], [c * r * 0.6, 0, s * r * 0.6], [c * r * 2, 0.15, s * r * 2]], 0.008, 0.8, 4, 4), f, [0, 0, 0]),
    pieza(torno([[0, -0.02], [0.018, 0.015], [0.022, 0.055], [0, 0.12]], 6), f, [c * r * 2, 0.16, s * r * 2], [1, 1, 1], [s * r * 7, 0, -c * r * 7]),
  ]; }).flat(),
  pieza(cordon(0.036, -0.015, 0.02, 3, 0.007), '#8a5a34', [0, 0, 0]),
);
export const frutoPapa: Fruto = (_h, f) => unir(...tuberculo(f, [0.05, 0, 0.02], 0.085, 0.5), ...tuberculo(f, [-0.075, -0.01, 0.035], 0.07, 2.2), ...tuberculo(f, [0, 0.085, 0], 0.062, 1.2));
/** Una papa con brotes, lista para enterrar. */
export const papaBrotada: Fruto = (h, f) => unir(...tuberculo(f, [0, 0, 0], 0.095, 0.5), ...vuelta(3, (c, s, a) => [
  pieza(tubo([[0, 0, 0], [c * 0.02, 0.05, s * 0.02], [c * 0.03, 0.1, s * 0.03]], 0.011, 0.6, 3, 5), '#b8c88a', [c * 0.045, 0.06, s * 0.035]),
  pieza(lamina(0.08, 0.05, 0.015, 0.3, 3), h, [c * 0.075, 0.15, s * 0.065], [1, 1, 1], [0, -a, 0.6]),
]).flat());
/** Azada: hoja ancha de piedra, a escuadra con el palo. */
export const azada = (): THREE.BufferGeometry => unir(
  ...mango(-0.24, 0.44, 0.032, '#a98f70', '#6b4a38'),
  pieza(tallada(new THREE.BoxGeometry(0.1, 0.09, 0.09, 2, 2, 2), 0.008), '#8d8c99', [0, 0.4, 0]),
  pieza(tallada(new THREE.BoxGeometry(0.17, 0.045, 0.15, 4, 2, 4), 0.006), '#8d8c99', [0.12, 0.39, 0], [1, 1, 1], [0, 0, -0.35]),
  pieza(tallada(new THREE.BoxGeometry(0.13, 0.025, 0.2, 4, 1, 4), 0.004), '#a5a4b0', [0.23, 0.325, 0], [1, 1, 1], [0, 0, -0.75]),
  pieza(cordon(0.047, 0.28, 0.34, 3, 0.011), '#d8b98a', [0, 0, 0]),
);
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
