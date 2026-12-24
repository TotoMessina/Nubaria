import type { Color } from '../../motor/tipos';
import { lamina, pieza, tubo, unir, vuelta } from '../../render/piezas';

/** Un arbolito: tallo de madera con tres ramas de hojas. */
export const brote = (hoja: Color, madera: Color) => unir(
  pieza(tubo([[0, 0, 0], [0.02, 0.2, 0.01], [-0.01, 0.42, 0], [0, 0.6, 0.01]], 0.032, 0.5, 6), madera, [0, 0, 0]),
  ...[[0.26, 0.3, 4], [0.4, 0.26, 4], [0.54, 0.2, 3]].flatMap(([y, largo, n], piso) =>
    vuelta(n!, (_, __, a) => pieza(lamina(largo!, 0.15, 0.03), hoja, [0, y!, 0], [1, 1, 1], [0, -a - piso * 0.7, 0.45]))),
  pieza(lamina(0.15, 0.1, 0.01), hoja, [0, 0.58, 0], [1, 1, 1], [0, 0.4, 1.3]),
);
export const broteChico = (hoja: Color, madera: Color) => brote(hoja, madera).scale(0.5, 0.5, 0.5).translate(0, -0.16, 0);
