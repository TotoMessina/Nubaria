import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, piel } from '../../render/animales';
import { bola, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const MADERA = '#9a6f45', OSCURA = '#6d4a2e', CLARA = '#b98a5a', COBRE = '#b8693c', LOZA = '#ece4d3', PANO = '#b5564a', AGUA = '#7fd0dc';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam), 0.004), color, pos, [1, 1, 1], giro);
const chico = (g: G, k: number, y: number) => g.scale(k, k, k).translate(0, y, 0);

/** Media barrica de duelas con aros de cobre, llena de agua y espuma. */
export const tina = () => unir(
  ...vuelta(18, (c, s, a, i) => caja([0.158, 0.56, 0.05], i % 3 ? MADERA : CLARA, [c * 0.44, 0.28, s * 0.44], [0, Math.PI / 2 - a, 0])),
  pieza(new THREE.CylinderGeometry(0.44, 0.42, 0.05, 24), OSCURA, [0, 0.03, 0]),
  ...[0.12, 0.43].map((y) => pieza(new THREE.TorusGeometry(0.468, 0.014, 6, 36), COBRE, [0, y, 0], [1, 1, 1.6], [Math.PI / 2, 0, 0])),
  pieza(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 24), AGUA, [0, 0.44, 0]),
  ...Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = 0.24 + ((i * 0.37) % 1) * 0.12; return pieza(bola(0.045 + ((i * 0.61) % 1) * 0.04, 9), '#fbfdfb', [Math.cos(a) * r, 0.46, Math.sin(a) * r], [1, 0.75, 1]); }),
);
/** Una columna de loza con la palangana arriba y una jarra. */
export const lavamanos = () => unir(
  pieza(torno([[0, 0], [0.2, 0], [0.2, 0.05], [0.08, 0.14], [0.07, 0.5], [0.13, 0.62], [0, 0.62]], 20), LOZA, [0, 0, 0]),
  pieza(torno([[0, 0.62], [0.16, 0.62], [0.33, 0.74], [0.36, 0.83], [0.33, 0.83], [0.28, 0.76], [0, 0.7]], 26), LOZA, [0, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.29, 0.29, 0.012, 24), AGUA, [0, 0.785, 0]),
  pieza(new THREE.TorusGeometry(0.345, 0.01, 6, 30), COBRE, [0, 0.832, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
  pieza(tubo([[0, 0.8, -0.34], [0, 1, -0.34], [0, 1.05, -0.28], [0, 1.03, -0.2], [0, 0.97, -0.19]], 0.022, 1, 14, 8), COBRE, [0, 0, 0]),
);
/** Mullido, con apoyabrazos y patitas de madera. Mira hacia +z. */
export const sillon = () => {
  const almohadon = (tam: Tres, pos: Tres, giro: Tres = [0, 0, 0], color: Color = PANO) => piel(en(new THREE.SphereGeometry(0.5, 20, 14).toNonIndexed().scale(...tam), pos, [1, 1, 1], giro), color, 0.07);
  return unir(
    ...[-0.34, 0.34].flatMap((x) => [-0.32, 0.32].map((z) => caja([0.07, 0.12, 0.07], OSCURA, [x, 0.06, z]))),
    caja([0.8, 0.2, 0.76], '#9c463c', [0, 0.21, 0]),
    almohadon([0.72, 0.28, 0.82], [0, 0.37, 0.05]),
    caja([0.8, 0.6, 0.12], '#9c463c', [0, 0.56, -0.36], [-0.1, 0, 0]), almohadon([0.8, 0.76, 0.26], [0, 0.66, -0.28], [-0.1, 0, 0]),
    ...[-0.4, 0.4].flatMap((x) => [caja([0.12, 0.32, 0.72], '#9c463c', [x, 0.42, 0]), pieza(new THREE.CylinderGeometry(0.085, 0.085, 0.76, 12), PANO, [x, 0.58, 0], [1, 1, 1], [Math.PI / 2, 0, 0])]),
    almohadon([0.34, 0.34, 0.14], [0.14, 0.58, -0.1], [-0.25, -0.2, 0.3], '#e2b86a'),
  );
};
/** Apoyada en su atril. Mira hacia +z. */
export const guitarra = () => {
  const inclina = (g: G) => g.rotateX(-0.16).translate(0, 0.12, 0.02);
  const disco = (r: number, y: number, k = 1): G => pieza(new THREE.CylinderGeometry(r, r, 0.11, 26), '#c98544', [0, y, 0], [k, 1, 1], [Math.PI / 2, 0, 0]);
  return unir(
    inclina(unir(
      disco(0.2, 0.2), disco(0.15, 0.44), caja([0.2, 0.2, 0.108], '#c98544', [0, 0.33, 0]),
      ...[[0.203, 0.2], [0.153, 0.44]].map(([r, y]) => pieza(new THREE.TorusGeometry(r!, 0.008, 6, 30), OSCURA, [0, y!, 0.055])),
      pieza(new THREE.CylinderGeometry(0.058, 0.058, 0.004, 20), '#241610', [0, 0.36, 0.057], [1, 1, 1], [Math.PI / 2, 0, 0]),
      pieza(new THREE.TorusGeometry(0.064, 0.007, 6, 24), LOZA, [0, 0.36, 0.057]),
      caja([0.13, 0.025, 0.025], OSCURA, [0, 0.17, 0.062]), caja([0.05, 0.5, 0.035], '#4a3020', [0, 0.77, 0.05]),
      caja([0.085, 0.14, 0.03], OSCURA, [0, 1.07, 0.04], [-0.12, 0, 0]),
      ...[-0.017, -0.006, 0.006, 0.017].map((x) => caja([0.003, 0.86, 0.003], '#f3ead2', [x, 0.6, 0.074])),
      ...[-1, 1].flatMap((k) => [1.03, 1.07, 1.11].map((y) => pieza(bola(0.011, 7), LOZA, [k * 0.054, y, 0.04]))),
    )),
    ...[-1, 1].map((k) => pieza(tubo([[k * 0.2, 0, 0.18], [k * 0.12, 0.16, 0.06], [0, 0.6, -0.16]], 0.014, 0.9, 8, 6), OSCURA, [0, 0, 0])),
    pieza(tubo([[0, 0, -0.32], [0, 0.6, -0.16]], 0.014, 0.9, 4, 6), OSCURA, [0, 0, 0]),
    caja([0.3, 0.03, 0.05], OSCURA, [0, 0.13, 0.1]),
  );
};
/** Mesita redonda con un tablero y las fichas a medio jugar. */
export const tablero = () => unir(
  pieza(torno([[0, 0], [0.24, 0], [0.22, 0.04], [0.06, 0.1], [0.05, 0.56], [0.12, 0.62], [0, 0.62]], 18), OSCURA, [0, 0, 0]),
  pieza(torno([[0, 0.62], [0.42, 0.62], [0.44, 0.645], [0.42, 0.67], [0, 0.67]], 30), MADERA, [0, 0, 0]),
  caja([0.52, 0.02, 0.52], OSCURA, [0, 0.68, 0]),
  ...Array.from({ length: 36 }, (_, i) => { const a = i % 6, b = Math.floor(i / 6); return pieza(new THREE.BoxGeometry(0.078, 0.008, 0.078), (a + b) % 2 ? '#3f2a1c' : '#e8d6ae', [(a - 2.5) * 0.08, 0.693, (b - 2.5) * 0.08]); }),
  ...([[0, 0, 0], [2, 0, 0], [3, 1, 0], [5, 0, 0], [1, 2, 0], [4, 4, 1], [2, 5, 1], [0, 5, 1], [5, 5, 1], [3, 3, 1]] as const).map(([a, b, de], i) =>
    pieza(torno([[0, 0], [0.024, 0], [0.022, 0.012], [0.01, 0.03], [0.009, 0.045 + (i % 3) * 0.012], [0.018, 0.06 + (i % 3) * 0.012], [0, 0.076 + (i % 3) * 0.012]], 10), de ? '#5a2f24' : '#f2e6c8', [(a - 2.5) * 0.08, 0.697, (b - 2.5) * 0.08])),
);
export const chicos = { tina: () => chico(tina(), 0.36, -0.1), lavamanos: () => chico(lavamanos(), 0.36, -0.2), sillon: () => chico(sillon(), 0.36, -0.17), guitarra: () => chico(guitarra(), 0.34, -0.22), tablero: () => chico(tablero(), 0.42, -0.17) };
