import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, pieza, tallada, torno, unir, vuelta, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const MADERA: Color = '#8a6440', OSCURA: Color = '#5f4329', PAJA: Color = '#d8b765', PIEDRA: Color = '#8f8b86';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(tallada(new THREE.BoxGeometry(...tam), 0.004), color, pos, [1, 1, 1], giro);
const palo = (r: number, h: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.CylinderGeometry(r, r, h, 8), color, pos, [1, 1, 1], giro);
const chico = (g: G, k: number, y: number): G => g.scale(k, k, k).translate(0, y, 0);

/** Colchón de paja sobre tablas, largo como una cama: la cabecera va en su bloque y los pies hacia +z. */
export const jergon = (): G => unir(
  ...[-0.36, 0.36].map((x) => caja([0.1, 0.16, 1.84], OSCURA, [x, 0.08, 0.5])), ...[-0.3, 0.1, 0.5, 0.9, 1.3].map((z) => caja([0.8, 0.05, 0.22], MADERA, [0, 0.18, z])),
  pieza(tallada(new THREE.BoxGeometry(0.76, 0.22, 1.76, 5, 2, 10), 0.012), PAJA, [0, 0.31, 0.5]),
  caja([0.79, 0.05, 1.1], '#7d6a8c', [0, 0.42, 0.8]), caja([0.79, 0.055, 0.12], '#cbb89a', [0, 0.425, 0.28]),
  pieza(bola(1, 14), '#e6dcc6', [0, 0.45, -0.18], [0.28, 0.08, 0.16]),
  ...vuelta(9, (c, s, a) => palo(0.008, 0.22, '#e8cd84', [c * 0.38, 0.3, 0.5 + s * 0.86], [s * 1.1, a, c * 1.1])),
);
export const jergonChico = (): G => chico(jergon().translate(0, 0, -0.5), 0.34, -0.1);

/** Mira hacia +z, con los brazos abiertos. */
export const espantapajaros = (): G => unir(
  palo(0.045, 1.75, OSCURA, [0, 0.87, 0]), palo(0.035, 1.3, OSCURA, [0, 1.22, 0], [0, 0, Math.PI / 2]),
  pieza(torno([[0.1, 0], [0.24, 0.02], [0.21, 0.3], [0.17, 0.52], [0.06, 0.58]], 12), '#a8523c', [0, 0.78, 0]), pieza(torno([[0.245, 0], [0.25, 0.05], [0.22, 0.05]], 12), '#5a4630', [0, 0.84, 0]),
  ...[-1, 1].flatMap((k) => [pieza(new THREE.CylinderGeometry(0.075, 0.1, 0.44, 8), '#a8523c', [k * 0.34, 1.22, 0], [1, 1, 1], [0, 0, k * Math.PI / 2]), ...[-0.3, 0, 0.3].map((a) => palo(0.01, 0.2, PAJA, [k * 0.64, 1.22 + a * 0.14, a * 0.1], [a, 0, Math.PI / 2 + a]))]),
  ...vuelta(7, (c, s, a) => palo(0.012, 0.26, PAJA, [c * 0.15, 0.7, s * 0.15], [s * 0.3, a, -c * 0.3])),
  pieza(bola(0.17, 14), '#dcc79a', [0, 1.55, 0]), ...[-0.06, 0.06].map((x) => pieza(bola(0.022, 8), '#2e2620', [x, 1.58, 0.155])), caja([0.1, 0.014, 0.02], '#2e2620', [0, 1.49, 0.158]),
  pieza(torno([[0.31, 0], [0.32, 0.02], [0.16, 0.05], [0.12, 0.26], [0, 0.32]], 14), '#c79f4a', [0, 1.66, 0], [1, 1, 1], [0.08, 0, 0.1]),
);
export const espantapajarosChico = (): G => chico(espantapajaros(), 0.27, -0.26);

/** Piedra de moler a mano, con su manija y un cuenco. */
export const muela = (): G => unir(
  caja([0.86, 0.36, 0.86], MADERA, [0, 0.18, 0]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => caja([0.12, 0.44, 0.12], OSCURA, [x * 0.4, 0.22, z * 0.4]))),
  pieza(torno([[0, 0], [0.4, 0], [0.4, 0.13], [0, 0.13]], 22), '#7d7974', [0, 0.38, 0]), pieza(torno([[0.06, 0], [0.33, 0], [0.33, 0.15], [0.08, 0.17], [0.06, 0.1]], 22), PIEDRA, [0, 0.52, 0]),
  palo(0.022, 0.26, OSCURA, [0.24, 0.78, 0]), pieza(bola(0.035, 8), OSCURA, [0.24, 0.92, 0]),
  ...vuelta(10, (c, s) => pieza(bola(0.03, 6), '#f0e6cf', [c * 0.37, 0.52, s * 0.37], [1, 0.5, 1])),
);
export const muelaChica = (): G => chico(muela(), 0.42, -0.2);

/** Banco de cantero: una piedra a medio tallar, un mazo y un cincel. */
export const cantera = (): G => unir(
  caja([0.9, 0.1, 0.7], MADERA, [0, 0.5, 0]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => caja([0.1, 0.46, 0.1], OSCURA, [x * 0.36, 0.23, z * 0.26]))), caja([0.8, 0.06, 0.08], OSCURA, [0, 0.2, 0]),
  caja([0.42, 0.26, 0.36], PIEDRA, [-0.16, 0.68, 0]), caja([0.2, 0.12, 0.34], '#a19c95', [-0.05, 0.87, 0]),
  caja([0.12, 0.12, 0.18], '#6d5a48', [0.27, 0.61, 0.1]), palo(0.018, 0.3, '#b08a5c', [0.27, 0.6, -0.08], [Math.PI / 2, 0, 0]), palo(0.014, 0.24, '#aeb6bd', [0.12, 0.565, 0.24], [0, 0, Math.PI / 2]),
  ...[[0.3, 0.3], [-0.3, 0.36], [0.05, -0.38], [0.36, -0.2]].map(([x, z]) => pieza(new THREE.DodecahedronGeometry(0.06), PIEDRA, [x!, 0.04, z!])),
);
export const canteraChica = (): G => chico(cantera(), 0.4, -0.2);
