import * as THREE from 'three';
import { seToma } from '../../render/brazo';
import type { Color } from '../../motor/tipos';
import { bola, cordon, lamina, mango, pieza, torno, tubo, unir, vuelta } from '../../render/piezas';
import { palos } from './figuras';

type G = THREE.BufferGeometry;
const PALO = '#7a5a3c', HIERRO = '#a9b3bb', CIELO = ['#8fc4f2', '#b9defa', '#6fa8e6'] as const;
const punta = (r: number, l: number) => { const g = new THREE.CylinderGeometry(r * 0.75, r, l, 6); return g; };
const cristal = (x: number, z: number, r: number, l: number, ix: number, iz: number, c: Color): G[] => {
  const giro: [number, number, number] = [iz, 0, -ix], eje = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...giro)), en = (d: number): [number, number, number] => [x + eje.x * d, eje.y * d, z + eje.z * d];
  return [pieza(punta(r, l), c, en(l / 2), [1, 1, 1], giro), pieza(new THREE.ConeGeometry(r * 0.75, r * 1.5, 6), '#dff1ff', en(l + r * 0.75), [1, 1, 1], giro)];
};
/** Ramo de prismas celestes que sale de la roca. */
export const celestita = (): G => unir(...cristal(0, 0, 0.11, 0.5, 0.05, 0.04, CIELO[0]), ...vuelta(6, (c, s, _, i) => cristal(c * 0.17, s * 0.17, 0.06 + (i % 3) * 0.012, 0.2 + ((i * 7) % 5) * 0.05, c * 0.45, s * 0.45, CIELO[i % 3]!)).flat());
export const celestitaChica = (): G => celestita().scale(0.5, 0.5, 0.5).translate(0, -0.14, 0);

export const pluma = (): G => seToma('pinza', unir(pieza(lamina(0.36, 0.1, 0.05, 0.2, 8), '#5a4029', [-0.13, -0.13, 0], [1, 1, 1], [0.4, 0, 0.8]), pieza(tubo([[-0.19, -0.2, 0], [-0.13, -0.13, 0], [0.1, 0.1, 0.01]], 0.007, 0.4), '#efe6d2', [0, 0, 0])), -0.16, -0.165, 0);
export const vellon = (): G => unir(...vuelta(9, (c, s, _, i) => pieza(bola(0.075, 8), i % 2 ? '#d9cbb2' : '#c8b594', [c * 0.09, (i % 3) * 0.035 - 0.04, s * 0.09])), pieza(bola(0.09, 8), '#e6dac4', [0, 0.05, 0]));
/** Nido de ramas; con pluma, si hay para llevarse. */
export const nido = (con: boolean): G => unir(...palos(14, 0.27, 0.05, '#8a6d4d'), ...palos(11, 0.31, 0.16, '#7a5f42'), pieza(torno([[0, 0.04], [0.26, 0.06], [0.33, 0.18]], 14), '#5f4a34', [0, 0, 0]),
  ...(con ? [pieza(lamina(0.5, 0.15, 0.06, 0.2, 8), '#efe6d2', [-0.16, 0.2, 0.06], [1, 1, 1], [0.2, 0.5, 0.55]), pieza(lamina(0.44, 0.13, 0.06, 0.2, 8), '#a9794a', [0.14, 0.2, -0.1], [1, 1, 1], [-0.2, 2.4, 0.6])] : []));

export const fogata = (): G => unir(
  ...vuelta(9, (c, s, a, i) => pieza(new THREE.DodecahedronGeometry(0.095 + (i % 3) * 0.012), i % 2 ? '#7d7a75' : '#6a6864', [c * 0.35, 0.06, s * 0.35], [1, 0.8, 1], [a, a * 2, 0])),
  ...vuelta(5, (c, s, a) => pieza(new THREE.CylinderGeometry(0.035, 0.045, 0.46, 7), PALO, [c * 0.12, 0.17, s * 0.12], [1, 1, 1], [-s * 0.75, a, c * 0.75])),
  ...vuelta(6, (c, s, a, i) => pieza(new THREE.ConeGeometry(0.06, 0.3 + (i % 3) * 0.07, 7), i % 2 ? '#ffb347' : '#ff7a2f', [c * 0.08, 0.3, s * 0.08], [1, 1, 1], [s * 0.15, a, -c * 0.15])),
  pieza(new THREE.ConeGeometry(0.07, 0.5, 8), '#ffe08a', [0, 0.36, 0]),
);
const c = (tam: [number, number, number], color: Color, pos: [number, number, number]) => pieza(new THREE.BoxGeometry(...tam), color, pos);
export const alacena = (): G => unir(
  ...[-0.42, 0.42].map((x) => c([0.07, 0.94, 0.8], '#7d5a3a', [x, 0.47, 0])), c([0.84, 0.94, 0.05], '#6d4a2e', [0, 0.47, -0.37]), ...[0.05, 0.48, 0.92].map((y) => c([0.9, 0.06, 0.8], '#96703f', [0, y, 0])),
  ...[-0.22, 0.02, 0.24].map((x, i) => pieza(torno([[0, 0], [0.085, 0], [0.09, 0.15], [0.06, 0.2], [0, 0.2]], 12), (['#b7653f', '#d9c08a', '#6f8f5a'] as const)[i]!, [x, 0.51, 0.08])),
  ...[-0.2, 0, 0.2].map((x) => pieza(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 9), PALO, [x, 0.15, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
);
/** Farol con celestita adentro. */
export const farol = (): G => unir(c([0.34, 0.06, 0.34], '#4b4f57', [0, 0.03, 0]), c([0.34, 0.05, 0.34], '#4b4f57', [0, 0.5, 0]), ...[-0.14, 0.14].flatMap((x) => [-0.14, 0.14].map((z) => c([0.035, 0.46, 0.035], '#4b4f57', [x, 0.27, z]))),
  ...celestitaEn(0.07), pieza(new THREE.TorusGeometry(0.09, 0.014, 6, 16), HIERRO, [0, 0.58, 0]));
function celestitaEn(y: number): G[] { return [pieza(punta(0.075, 0.24), '#ffd9a0', [0, y + 0.12, 0]), pieza(new THREE.ConeGeometry(0.056, 0.12, 6), '#fff0cf', [0, y + 0.3, 0])]; }
/** Piolet: pica fina adelante y pala atrás. */
export const piolet = (): G => unir(...mango(-0.32, 0.3, 0.026, PALO, '#5a3a26'), pieza(cordon(0.03, -0.24, -0.06, 9, 0.008), '#c4573a', [0, 0, 0]),
  pieza(tubo([[0, 0.27, 0], [0, 0.29, 0.14], [0, 0.22, 0.29]], 0.024, 0.2), HIERRO, [0, 0, 0]), pieza(new THREE.BoxGeometry(0.09, 0.02, 0.15), HIERRO, [0, 0.275, -0.1], [1, 1, 1], [0.15, 0, 0]));
const chico = (f: () => G, k: number, y: number) => (): G => f().translate(0, -y, 0).scale(k, k, k);
export const chicos = { nido: chico(() => nido(true), 0.4, 0.15), fogata: chico(fogata, 0.4, 0.28), alacena: chico(alacena, 0.33, 0.47), farol: () => seToma('asa', chico(farol, 0.55, 0.3)(), 0, 0.2, 0) };
