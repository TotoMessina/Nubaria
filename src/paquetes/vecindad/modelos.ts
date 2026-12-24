import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, pieza, tallada, torno, unir, type Tres } from '../../render/piezas';

const MADERA = '#9a6f45', OSCURA = '#6d4a2e', CLARA = '#b98a5a', METAL = '#4a4745';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.006), color, pos, [1, 1, 1], giro);
const aro = (r: number, y: number, color: Color, grueso = 0.018) => pieza(new THREE.TorusGeometry(r, grueso, 6, 24), color, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);

/** Banco de plaza, de listones con patas de hierro. */
export const banco = () => unir(
  ...[-0.36, 0.36].flatMap((x) => [caja([0.05, 0.42, 0.05], METAL, [x, 0.21, 0.2]), caja([0.05, 0.86, 0.05], METAL, [x, 0.43, -0.2], [-0.1, 0, 0]), caja([0.05, 0.05, 0.44], METAL, [x, 0.4, 0])]),
  ...[-0.12, 0.02, 0.16].map((z, i) => caja([0.94, 0.045, 0.12], i % 2 ? CLARA : MADERA, [0, 0.45, z])),
  ...[0.62, 0.78].map((y, i) => caja([0.94, 0.12, 0.04], i ? CLARA : MADERA, [0, y, -0.2 - i * 0.02], [-0.1, 0, 0])),
);
/** Cuenco de hierro con brasas. */
export const brasero = () => unir(
  ...[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2; return caja([0.05, 0.42, 0.05], METAL, [Math.cos(a) * 0.24, 0.2, Math.sin(a) * 0.24], [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]); }),
  pieza(torno([[0, 0.3], [0.2, 0.32], [0.34, 0.44], [0.38, 0.58], [0.35, 0.58], [0.3, 0.48], [0, 0.46]], 20), METAL, [0, 0, 0]), aro(0.37, 0.58, '#2f2d2c'),
  ...Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, d = 0.07 * Math.sqrt(i); return pieza(bola(0.075, 8), (['#ff8a3a', '#d8481f', '#3a2a24', '#ffb84d'] as const)[i % 4]!, [Math.cos(a) * d, 0.52, Math.sin(a) * d]); }),
  ...[[0, 0, 0.3], [0.1, 0.06, 0.2], [-0.09, -0.05, 0.22]].map(([x, z, alto], i) => pieza(torno([[0, 0], [0.07, 0.05], [0.05, 0.14], [0, alto!]], 8), i ? '#ffb84d' : '#ff9440', [x!, 0.54, z!])),
);
/** Barril de duelas con tapa y canilla. */
export const barril = () => unir(
  pieza(torno([[0, 0], [0.27, 0], [0.34, 0.24], [0.36, 0.43], [0.34, 0.62], [0.27, 0.86], [0.25, 0.83], [0, 0.83]], 20), MADERA, [0, 0, 0]),
  ...[[0.315, 0.14], [0.362, 0.34], [0.362, 0.52], [0.315, 0.72]].map(([r, y]) => aro(r!, y!, METAL)),
  ...[-0.12, 0, 0.12].map((x) => caja([0.112, 0.02, 0.44 - Math.abs(x)], x ? CLARA : OSCURA, [x, 0.84, 0])),
  pieza(torno([[0, 0], [0.028, 0], [0.022, 0.12], [0, 0.13]], 8), OSCURA, [0, 0.24, 0.33], [1, 1, 1], [Math.PI / 2, 0, 0]),
);
/** Fuente de piedra con dos platos de agua. */
export const fuente = () => unir(
  pieza(torno([[0, 0], [0.46, 0], [0.48, 0.08], [0.44, 0.12], [0.46, 0.34], [0.4, 0.34], [0.38, 0.16], [0, 0.14]], 24), '#c79a86', [0, 0, 0]),
  pieza(torno([[0, 0], [0.39, 0], [0, 0.012]], 24), '#6fc0d6', [0, 0.27, 0]),
  pieza(torno([[0.1, 0.12], [0.07, 0.3], [0.06, 0.6], [0.09, 0.66], [0.24, 0.74], [0.21, 0.75], [0, 0.7]], 18), '#b4836c', [0, 0, 0]),
  pieza(torno([[0, 0], [0.2, 0], [0, 0.012]], 18), '#8fd6e6', [0, 0.74, 0]),
  pieza(torno([[0, 0.7], [0.03, 0.72], [0.024, 0.9], [0.045, 0.96], [0, 1]], 10), '#c79a86', [0, 0, 0]),
  ...Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return caja([0.02, 0.46, 0.02], '#bfe9f2', [Math.cos(a) * 0.255, 0.5, Math.sin(a) * 0.255]); }),
);
export const chico = (f: () => THREE.BufferGeometry, k = 0.32) => () => f().scale(k, k, k).translate(0, -0.14, 0);
