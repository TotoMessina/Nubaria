import { bola, lamina, pieza, torno, unir } from '../../render/piezas';

/** Los peces de la noche de pesca. Van con la cabeza hacia −x, como los demás. */

/** Cometa: fino, con una cola larguísima de luz. */
export const cometa = () => unir(
  pieza(bola(0.1, 16), '#3f74b8', [0, 0.008, 0], [1.6, 0.5, 0.5]),
  pieza(bola(0.094, 16), '#e6f3ff', [-0.005, -0.012, 0], [1.56, 0.44, 0.52]),
  pieza(lamina(0.14, 0.06, 0.03, 0.1), '#9fd0ff', [-0.04, 0.036, 0], [1, 1, 1], [Math.PI / 2, 0, 0.42]),
  ...[-0.35, -0.12, 0.12, 0.35].map((a, i) => pieza(lamina(i % 3 ? 0.34 : 0.26, 0.035, 0.03 * (i - 1.5), 0.1), i % 2 ? '#ffe9b0' : '#cfe8ff', [0.12, 0, 0], [1, 1, 1], [Math.PI / 2, 0, a])),
  ...[-1, 1].flatMap((k) => [
    pieza(lamina(0.09, 0.04, 0.02), '#9fd0ff', [-0.04, -0.015, k * 0.045], [1, 1, 1], [0, -k * 0.7, -0.35]),
    pieza(bola(0.015, 10), '#e8e3c8', [-0.112, 0.014, k * 0.028]),
    pieza(bola(0.01, 10), '#0a0a0c', [-0.116, 0.015, k * 0.036]),
    ...[0, 1, 2, 3].map((i) => pieza(bola(0.008, 6), '#ffe9b0', [-0.05 + i * 0.045, 0.012, k * (0.051 - i * 0.004)])),
  ]),
);
/** Luna: un disco pálido, con cráteres y aletas arriba y abajo. */
export const luna = () => unir(
  pieza(bola(0.14, 18), '#e9e4ff', [0, 0, 0], [1, 1, 0.32]),
  ...[-1, 1].flatMap((k) => [
    ...([[0.03, 0.05, 0.03], [0.06, -0.04, 0.022], [-0.01, -0.07, 0.018], [0.085, 0.03, 0.014]] as const).map(([x, y, t]) => pieza(bola(t, 9), '#b9add9', [x, y, k * 0.036], [1, 1, 0.45])),
    pieza(bola(0.019, 8), '#fffdf5', [-0.085, 0.03, k * 0.03]),
    pieza(bola(0.011, 8), '#1d1a38', [-0.09, 0.031, k * 0.043]),
    pieza(lamina(0.17, 0.08, 0, 0.1), '#c8b4ff', [0.045, k * 0.1, 0], [1, 1, 1], [Math.PI / 2, 0, k * 1.15]),
  ]),
  pieza(torno([[0.128, -0.02], [0.155, 0], [0.128, 0.02]], 18), '#c8b4ff', [0.02, 0, 0], [1, 0.6, 1], [Math.PI / 2, 0, 0]),
);
