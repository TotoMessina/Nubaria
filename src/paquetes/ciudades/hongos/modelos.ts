import * as THREE from 'three';
import type { Color } from '../../../motor/tipos';
import { en, paño, piel } from '../../../render/animales';
import { bola, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { vidriar } from '../../../render/vidrio';

type G = THREE.BufferGeometry;
const TALLO = '#e6d9be', LAMINA = '#cfd9a4', COBRE = '#b5763f', LATON = '#d9ae58', MADERA = '#7a5a3f', CLARA = '#a8845a', CUERO = '#d8b98a', TIERRA = '#4d4033', PAPEL = '#eee3c8', CERA = '#e3bf62';
const AZUL = '#8fe9ff';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.008), color, pos, [1, 1, 1], giro);
const vara = (p: Tres[], r: number, color: Color, punta = 1, tramos = p.length * 3, lados = 7) => pieza(tubo(p, r, punta, tramos, lados), color, [0, 0, 0]);
const patas = (x: number, z: number, alto: number) => [[-x, -z], [x, -z], [-x, z], [x, z]].map(([a, b]) => vara([[a! * 1.12, 0, b! * 1.12], [a!, alto, b!]], 0.042, MADERA));

/** Un hongo: pie, láminas y sombrero con pintas. `r` es el radio del sombrero. */
const setita = ([x, y, z]: Tres, alto: number, r: number, color: Color, pintas?: Color): G => unir(
  vara([[x, y, z], [x + r * 0.12, y + alto * 0.5, z], [x, y + alto, z]], r * 0.24, TALLO, 0.75, 4, 7),
  pieza(torno([[0, 0], [r * 0.92, -r * 0.06]], 14), LAMINA, [x, y + alto + r * 0.02, z], [1, -1, 1]),
  pieza(torno([[0, r * 0.62], [r * 0.4, r * 0.55], [r * 0.78, r * 0.32], [r, 0], [r * 0.93, -r * 0.07]], 14), color, [x, y + alto, z]),
  ...(pintas ? vuelta(5, (c, s) => pieza(bola(r * 0.12, 6), pintas, [x + c * r * 0.62, y + alto + r * 0.42, z + s * r * 0.62], [1, 0.5, 1])) : []),
);
const RACIMO: [Tres, number, number][] = [[[0, 0, 0], 0.46, 0.24], [[0.25, 0, 0.14], 0.26, 0.15], [[-0.24, 0, 0.1], 0.33, 0.16], [[0.05, 0, -0.26], 0.2, 0.13]];
/** Racimo que duerme, y el mismo cuando despierta. */
export const dormido = (): G => unir(...RACIMO.map(([p, a, r]) => setita(p, a, r, '#46586e', '#5d7389')));
export const despierto = (): G => unir(...RACIMO.map(([p, a, r]) => setita(p, a, r, '#4fb7d6', '#c9f6ff')));
export const luzDespierto = (): G => unir(...RACIMO.map(([[x, , z], a, r]) => vidriar(torno([[0, r * 0.66], [r * 0.8, r * 0.34], [r * 1.05, 0]], 14).translate(x, a, z), AZUL, 0.4, 1.7)), ...vuelta(5, (c, s, _a, i) => vidriar(new THREE.SphereGeometry(0.016, 6, 5).translate(c * 0.32, 0.55 + i * 0.09, s * 0.32), '#d8fbff', 0.9, 1.7)));

/** Farolito colgado: un sombrero de hongo con la luz abajo. */
export const farol = (): G => unir(
  vara([[0, 1.02, 0], [0.02, 0.8, 0], [0, 0.62, 0]], 0.014, MADERA, 1, 4, 5), pieza(torno([[0, 0.66], [0.09, 0.64], [0.19, 0.55], [0.25, 0.4], [0.235, 0.385], [0.17, 0.46], [0, 0.5]], 18), '#c98f45', [0, 0, 0]),
  ...vuelta(6, (c, s) => pieza(bola(0.028, 6), PAPEL, [c * 0.165, 0.575, s * 0.165], [1, 0.6, 1])), ...vuelta(3, (c, s) => vara([[c * 0.18, 0.44, s * 0.18], [c * 0.13, 0.3, s * 0.13], [0, 0.22, 0]], 0.009, COBRE, 1, 4, 5)),
);
export const luzFarol = (): G => vidriar(new THREE.SphereGeometry(0.105, 12, 9).scale(1, 1.15, 1).translate(0, 0.36, 0), '#ffe2a0', 0.95, 1.7);

/** Paño ciruela con una espiral: un oído, o un caracol, según a quién se le pregunte. */
export const estandarte = (): G => unir(
  piel(paño(18, 12, (u, v) => { const x = v - 0.5, w = 0.74 * (u > 0.7 ? Math.sqrt(Math.max(0.02, 1 - ((u - 0.7) / 0.3) ** 2)) : 1); return [x * w, 0.94 - u * 1.55, -0.41 + Math.sin(u * 5 + v * 4) * 0.016 + u * 0.03]; }), (x, y) => (y > 0.84 || (Math.abs(x) > 0.31 && y > -0.1) ? LATON : '#5f4672'), 0.06),
  vara([[-0.46, 0.97, -0.4], [0.46, 0.97, -0.4]], 0.028, MADERA), ...[-0.46, 0.46].map((x) => pieza(bola(0.05, 8), LATON, [x, 0.97, -0.4])),
  vara(Array.from({ length: 22 }, (_, i): Tres => { const a = i * 0.55, r = 0.21 * (1 - i / 24); return [Math.cos(a) * r, 0.22 + Math.sin(a) * r, -0.345]; }), 0.017, '#ecd9a6', 0.7, 44, 5),
);

/** Trompeta de escuchar: una bocina enorme contra la pared, con el caño que baja. */
export const trompeta = (): G => unir(
  piel(en(torno([[0.05, 0], [0.06, 0.16], [0.1, 0.32], [0.19, 0.45], [0.36, 0.55], [0.38, 0.55], [0.36, 0.57], [0.18, 0.48], [0.08, 0.34], [0.03, 0.16]], 26), [0, 0.86, -0.22], [1, 1, 1], [1.15, 0, 0]), (_x, _y, z) => (z > 0.27 ? LATON : COBRE), 0.08),
  vara([[0, 0.88, -0.2], [0, 0.8, -0.34], [0, 0.5, -0.38], [0.02, 0, -0.38]], 0.055, COBRE, 1, 12, 9), ...[0.62, 0.3].map((y) => pieza(new THREE.TorusGeometry(0.066, 0.016, 6, 16), LATON, [0, y, -0.38], [1, 1, 1], [Math.PI / 2, 0, 0])),
  caja([0.5, 0.05, 0.3], CLARA, [0, 0.34, -0.12]), caja([0.2, 0.02, 0.16], PAPEL, [-0.1, 0.375, -0.08], [0, 0.2, 0]), vara([[0.12, 0.37, -0.1], [0.2, 0.4, 0]], 0.01, TIERRA),
);

/** Un tambor. `k` lo agranda: el de la sala mide el doble que el de mano. */
const timbal = (k: number): G => unir(
  pieza(torno([[0, 0.02], [0.2, 0.03], [0.36, 0.2], [0.4, 0.42], [0.37, 0.56], [0.33, 0.57]], 26), '#8a4a33', [0, 0, 0], [k, k, k]), piel(en(paño(8, 40, (u, v) => { const a = v * Math.PI * 2; return [Math.cos(a) * u * 0.37, 0.575 - u * u * 0.012, Math.sin(a) * u * 0.37]; }), [0, 0, 0], [k, k, k]), (x, _y, z) => (Math.abs(Math.hypot(x, z) / k - 0.2) < 0.018 ? '#8a4a33' : CUERO), 0.08),
  pieza(new THREE.TorusGeometry(0.375, 0.022, 7, 32), LATON, [0, 0.555 * k, 0], [k, k, k], [Math.PI / 2, 0, 0]),
  ...vuelta(12, (c, s, a) => { const b = a + Math.PI / 12, q: Tres = [Math.cos(b) * 0.37 * k, 0.24 * k, Math.sin(b) * 0.37 * k]; return vara([[c * 0.39 * k, 0.54 * k, s * 0.39 * k], [Math.cos(b - 0.13) * 0.41 * k, 0.4 * k, Math.sin(b - 0.13) * 0.41 * k], q], 0.008 * k, PAPEL, 1, 4, 5); }),
  ...vuelta(4, (c, s) => vara([[c * 0.34 * k, 0.2 * k, s * 0.34 * k], [c * 0.42 * k, 0, s * 0.42 * k]], 0.032 * k, MADERA, 1, 3, 6)),
);
export const tambor = (): G => unir(timbal(1.7), vara([[-0.35, 1.02, 0.1], [0.3, 1.06, -0.15]], 0.028, CLARA), pieza(bola(0.085, 10), '#c4543e', [0.32, 1.06, -0.16]));
export const tamborcito = (): G => unir(timbal(1), vara([[-0.2, 0.6, 0.06], [0.16, 0.62, -0.1]], 0.016, CLARA), pieza(bola(0.05, 8), '#c4543e', [0.17, 0.62, -0.1]));

/** Escritorio con un cuaderno larguísimo, lleno de rayitas. */
export const cuaderno = (): G => unir(
  caja([0.98, 0.07, 0.62], CLARA, [0, 0.74, 0]), ...patas(0.4, 0.22, 0.72), ...[-1, 1].map((k) => piel(en(paño(5, 9, (u, v) => [k * v * 0.27, Math.sin(v * Math.PI * 0.9) * 0.035, (u - 0.5) * 0.36]), [0, 0.79, 0.04], [1, 1, 1], [0.12, 0, 0]), PAPEL, 0.05)),
  ...Array.from({ length: 10 }, (_, i) => caja([i % 3 === 1 ? 0.05 : 0.15, 0.004, 0.012], '#5a4668', [i % 2 ? 0.13 : -0.13, 0.836, -0.09 + Math.floor(i / 2) * 0.06], [0.12, 0, 0])),
  // La tira que cae hasta el piso, de tan largo que es.
  piel(paño(14, 4, (u, v) => [0.3 + (v - 0.5) * 0.15, u < 0.3 ? 0.785 : 0.785 - (u - 0.3) * 1.08, 0.1 + Math.min(u, 0.3) * 0.8 + (u > 0.3 ? 0.02 + Math.sin(u * 9) * 0.03 : 0)]), (_x, y) => (Math.floor(y * 26) % 3 ? PAPEL : '#b7a6c4'), 0.04),
  pieza(torno([[0, 0], [0.05, 0], [0.055, 0.07], [0.03, 0.09], [0, 0.085]], 12), '#38506b', [-0.38, 0.775, -0.12]), vara([[-0.38, 0.85, -0.12], [-0.3, 1.08, -0.2]], 0.009, '#d7e0e8', 0.4), setita([0.38, 0.775, -0.16], 0.1, 0.07, '#b03a2e', PAPEL),
);

/** Tronco tumbado del que salen hongos. */
export const cultivo = (): G => unir(
  pieza(new THREE.CylinderGeometry(0.2, 0.22, 0.96, 14), MADERA, [0, 0.27, 0], [1, 1, 1], [0, 0, Math.PI / 2]), ...[-0.481, 0.481].map((x) => pieza(new THREE.CylinderGeometry(0.17, 0.17, 0.01, 14), CLARA, [x, 0.27, 0], [1, 1, 1], [0, 0, Math.PI / 2])),
  ...[-0.3, 0.3].map((x) => caja([0.09, 0.1, 0.52], TIERRA, [x, 0.05, 0])),
  ...([[-0.32, 0.06, 0.15, 0.12, 0], [-0.1, -0.05, 0.22, 0.15, 1], [0.14, 0.08, 0.13, 0.1, 0], [0.32, -0.03, 0.18, 0.13, 1], [0.02, 0.16, 0.08, 0.08, 0]] as const).map(([x, z, a, r, k]) => setita([x, 0.44 - Math.abs(z) * 0.5, z], a, r, k ? '#cf9440' : '#e6d2ac')),
);

/** Tina de teñir, con un paño a medio sacar. */
export const tina = (): G => unir(
  pieza(torno([[0, 0.04], [0.33, 0.04], [0.42, 0.62], [0.38, 0.62], [0.32, 0.3], [0, 0.3]], 20), CLARA, [0, 0, 0]), ...[0.16, 0.5].map((y) => pieza(new THREE.TorusGeometry(0.345 + y * 0.12, 0.016, 6, 26), COBRE, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])), pieza(new THREE.CylinderGeometry(0.38, 0.38, 0.02, 20), '#7a3f8f', [0, 0.54, 0]),
  vara([[-0.5, 0.95, 0], [0.5, 0.95, 0]], 0.024, MADERA), ...[-0.46, 0.46].map((x) => vara([[x, 0, 0], [x, 0.98, 0]], 0.028, MADERA)), piel(paño(10, 8, (u, v) => [(v - 0.5) * 0.5, 0.965 - u * 0.44, Math.sin(v * 9) * 0.035 * u + 0.03]), (_x, y) => (y < 0.72 ? '#7a3f8f' : '#a878b8'), 0.08),
);

/** Alambique de cobre para el rocío. */
export const alambique = (): G => unir(
  pieza(new THREE.CylinderGeometry(0.25, 0.3, 0.24, 16), '#6b5a48', [-0.16, 0.12, 0]), pieza(torno([[0, 0.24], [0.22, 0.26], [0.29, 0.42], [0.22, 0.6], [0.09, 0.7], [0.07, 0.82], [0.1, 0.9], [0, 0.96]], 20), COBRE, [-0.16, 0, 0]), pieza(new THREE.TorusGeometry(0.285, 0.014, 6, 24), LATON, [-0.16, 0.42, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
  vara([[-0.12, 0.9, 0], [0.08, 0.95, 0], [0.26, 0.78, 0], [0.3, 0.5, 0]], 0.03, COBRE, 0.7, 14, 8), pieza(torno([[0, 0], [0.1, 0], [0.13, 0.12], [0.05, 0.28], [0.055, 0.36]], 14), '#bcd3c4', [0.3, 0.13, 0]), caja([0.3, 0.13, 0.3], CLARA, [0.3, 0.065, 0]),
);
export const brasas = (): G => unir(...vuelta(4, (c, s) => vidriar(new THREE.ConeGeometry(0.04, 0.12, 7).translate(-0.16 + c * 0.26, 0.1, s * 0.26), '#ff9a40', 0.7, 1.5)));

/** Un brocal de piedra con el aire que se mueve adentro. */
export const soplo = (): G => unir(
  ...vuelta(11, (c, s, a, i) => caja([0.3, 0.3 + (i % 3) * 0.06, 0.2], i % 2 ? '#6d6a72' : '#5b5860', [c * 0.52, 0.16, s * 0.52], [0, -a + Math.PI / 2, 0])), pieza(new THREE.CylinderGeometry(0.44, 0.44, 0.02, 24), '#12161c', [0, 0.02, 0]),
  ...vuelta(5, (c, s, a) => pieza(bola(0.1, 8), CERA, [c * 0.5, 0.34, s * 0.5], [1.2, 0.5 + Math.sin(a * 3) * 0.2, 1])), ...vuelta(5, (c, s, _a, i) => vara([[c * 0.53, 0.34, s * 0.53], [c * 0.6, 0.18, s * 0.6], [c * 0.63, 0.03 + (i % 2) * 0.08, s * 0.63]], 0.035, CERA, 0.6, 5, 6)),
);
export const bruma = (): G => unir(...[0.36, 0.3, 0.2].map((r, i) => vidriar(new THREE.TorusGeometry(r, 0.07 - i * 0.012, 7, 26).rotateX(Math.PI / 2).translate(Math.sin(i * 2) * 0.03, 0.16 + i * 0.24, Math.cos(i * 2) * 0.03), '#bfe6f2', 0.3 - i * 0.07, 1.5)), vidriar(new THREE.CylinderGeometry(0.38, 0.38, 0.012, 24).translate(0, 0.06, 0), AZUL, 0.5, 1.5));

export const chico = (f: () => G, k: number, y: number) => (): G => f().translate(0, -y, 0).scale(k, k, k);
