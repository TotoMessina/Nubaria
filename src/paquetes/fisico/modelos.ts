import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, piel, miembro } from '../../render/animales';
import { pieza, tallada, torno, unir, vuelta, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const MADERA = '#9a6f45', OSCURA = '#5a3a26', PIEDRA = '#8f8d8a', CLARA = '#a9a6a0', CUERO = '#8a4a34', SOGA = '#d6c090';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam), 0.004), color, pos, [1, 1, 1], giro);
const LADOS = [-1, 1] as const, chico = (g: G, k: number, y: number) => g.scale(k, k, k).translate(0, y, 0);

/** Lo que se levanta. */
export const barra = (): G => unir(
  pieza(new THREE.CylinderGeometry(0.024, 0.024, 1.04, 12), MADERA, [0, 0.575, 0], [1, 1, 1], [0, 0, Math.PI / 2]),
  ...LADOS.flatMap((k) => [[0.36, 0.2, PIEDRA], [0.435, 0.16, CLARA]].map(([x, r, c]) => pieza(torno([[0.02, -0.033], [(r as number) * 0.86, -0.033], [r as number, -0.018], [r as number, 0.018], [(r as number) * 0.86, 0.033], [0.02, 0.033]], 26), c as Color, [k * (x as number), 0.575, 0], [1, 1, 1], [0, 0, Math.PI / 2]))),
  ...LADOS.map((k) => pieza(new THREE.TorusGeometry(0.03, 0.01, 6, 14), SOGA, [k * 0.485, 0.575, 0], [1, 1, 1], [0, Math.PI / 2, 0])),
);
/** Un tronco con ruedas de piedra en las puntas, apoyado en su soporte. */
export const pesas = (): G => unir(
  caja([0.62, 0.05, 0.5], OSCURA, [0, 0.025, 0]),
  ...LADOS.flatMap((k) => [caja([0.06, 0.5, 0.08], MADERA, [k * 0.2, 0.29, 0]), caja([0.06, 0.08, 0.05], OSCURA, [k * 0.2, 0.56, 0.05]), caja([0.06, 0.08, 0.05], OSCURA, [k * 0.2, 0.56, -0.05])]),
  barra(),
);
/** Rellena de arena y colgada de un poste con brazo. Mira hacia +z. */
export const bolsa = (): G => unir(
  caja([0.7, 0.06, 0.7], OSCURA, [0, 0.03, -0.08]), caja([0.09, 1.76, 0.09], MADERA, [0, 0.93, -0.36]), caja([0.08, 0.08, 0.5], MADERA, [0, 1.77, -0.16]), caja([0.05, 0.36, 0.05], OSCURA, [0, 1.62, -0.24], [0.8, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8), SOGA, [0, 1.65, 0.05]),
  piel(en(miembro([[0, 0.36, 0, 0.12], [0, 0.4, 0, 0.17], [0, 0.6, 0, 0.185], [0, 1.0, 0, 0.18], [0, 1.4, 0, 0.17], [0, 1.52, 0, 0.13], [0, 1.57, 0, 0.05]], 26, 40), [0, 0, 0.05]), (_x, y) => (Math.abs(y - 0.5) < 0.02 || Math.abs(y - 1.36) < 0.02 ? OSCURA : CUERO), 0.06),
  ...vuelta(4, (c, s) => pieza(new THREE.CylinderGeometry(0.007, 0.007, 0.2, 6), SOGA, [c * 0.06, 1.55, 0.05 + s * 0.06], [1, 1, 1], [s * -0.4, 0, c * 0.4])),
);
export const chicos = { pesas: () => chico(pesas(), 0.5, -0.16), bolsa: () => chico(bolsa(), 0.28, -0.25) };
