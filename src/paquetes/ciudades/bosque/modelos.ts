import * as THREE from 'three';
import type { Color } from '../../../motor/tipos';
import { en, esfera, paño, piel } from '../../../render/animales';
import { bola, lamina, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { vidriar } from '../../../render/vidrio';

type G = THREE.BufferGeometry;
const CORTEZA = '#6b5238', CLARA = '#b98f5c', MIEL = '#d8ad6c', CRUDA = '#e6cd9c', SOGA = '#c2a878', VERDE = '#5f8a45', OSCURO = '#3f6233', SAVIA = '#ffcf6a', COBRE = '#a8713f', HIERRO = '#4a4d50';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.008), color, pos, [1, 1, 1], giro);
const vara = (p: Tres[], r: number, color: Color, punta = 1) => pieza(tubo(p, r, punta, p.length * 3, 7), color, [0, 0, 0]);
const hoja = (pos: Tres, giro: Tres, color: Color, largo = 0.2) => pieza(lamina(largo, largo * 0.42, 0.18, 0.3), color, pos, [1, 1, 1], giro);

const fina = (p: Tres[], r: number, color: Color, tramos: number, lados: number) => pieza(tubo(p, r, 1, tramos, lados), color, [0, 0, 0]);
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Poste y dos sogas hacia cada lado donde sigue la baranda. La falda baja hasta el tablado de al lado. */
export const soga = (lados = 0): G => unir(
  // Hay cientos por ciudad: con lo justo para que se vean redondas.
  fina([[0, -0.35, 0], [0.012, 0.4, 0], [0, 0.98, 0.01]], 0.05, CORTEZA, 2, 6), pieza(bola(0.062, 6), CLARA, [0, 1, 0]), pieza(new THREE.CylinderGeometry(0.066, 0.066, 0.05, 7, 1, true), SOGA, [0, 0.86, 0]),
  ...LADOS.flatMap(([x, z], i) => (lados & (1 << i) ? [0.88, 0.5, -0.1].map((y, k) => fina([[0, y, 0], [x * 0.26, y - 0.055, z * 0.26], [x * 0.5, y - 0.075, z * 0.5]], k === 2 ? 0.03 : 0.018, k === 2 ? CORTEZA : SOGA, 3, 4)) : [])),
);

/** Flor grande colgada boca abajo, con luz adentro. */
export const farolFlor = (): G => unir(
  vara([[0, 1.02, 0], [0.03, 0.85, 0.01], [-0.02, 0.68, 0], [0, 0.6, 0]], 0.016, OSCURO), pieza(torno([[0, 0.64], [0.05, 0.62], [0.1, 0.55], [0.12, 0.52], [0, 0.55]], 12), VERDE, [0, 0, 0]),
  ...vuelta(6, (c, s, a) => hoja([c * 0.05, 0.62, s * 0.05], [0.5, -a, -0.5], VERDE, 0.15)),
  piel(paño(12, 48, (u, v) => { const a = v * Math.PI * 2, r = 0.06 + 0.15 * Math.sin(u * 1.7) + (u > 0.8 ? (u - 0.8) * 0.35 * (1 + Math.cos(a * 6)) : 0); return [Math.cos(a) * r, 0.56 - u * 0.36, Math.sin(a) * r]; }), (_x, y) => (y > 0.45 ? '#e58a4a' : '#ffc46a'), 0.06),
);
export const luzFlor = (): G => unir(vidriar(new THREE.SphereGeometry(0.085, 12, 9).translate(0, 0.32, 0), '#ffe7a0', 0.95, 1.7), ...vuelta(5, (c, s) => vidriar(new THREE.SphereGeometry(0.018, 6, 5).translate(c * 0.06, 0.17, s * 0.06), '#fff2c0', 0.9, 1.7)));

/** Paño verde con una hoja, en un aro de rama. */
export const estandarte = (): G => unir(
  piel(paño(18, 12, (u, v) => { const x = v - 0.5, w = 0.74 * (1 - Math.max(0, u - 0.62) * 1.9); return [x * w, 0.94 - u * 1.6, -0.41 + Math.sin(u * 5 + v * 4) * 0.016 + u * 0.03]; }), (x, y) => (y > 0.84 ? '#d9b45c' : Math.abs(x) > 0.31 && y > 0 ? '#d9b45c' : '#4f7a3f'), 0.06),
  vara([[-0.46, 0.99, -0.4], [0, 0.94, -0.39], [0.46, 1.01, -0.4]], 0.028, CORTEZA), ...[-0.4, 0.4].map((x, i) => hoja([x, 1, -0.36], [0.6, i * 2, 0.3], VERDE, 0.16)),
  piel(en(paño(14, 10, (u, v) => { const w = Math.sin(Math.PI * Math.min(1, u * 1.02) ** 0.8) * 0.17; return [(v - 0.5) * 2 * w, 0.3 - u * 0.6, 0]; }), [0, 0.22, -0.345]), (x) => (Math.abs(x) < 0.012 ? '#8a6a34' : '#e8cf86'), 0.05), vara([[0, -0.06, -0.345], [0.02, -0.2, -0.34]], 0.012, '#8a6a34'),
);

/** Un nudo de la corteza, por donde sale la savia. */
export const nudo = (): G => unir(
  ...[[0.36, 0.09, 0], [0.24, 0.07, 0.05], [0.13, 0.05, 0.08]].map(([r, g, z], i) => pieza(new THREE.TorusGeometry(r!, g!, 8, 22), i % 2 ? CORTEZA : '#7f6244', [0, 0.55, -0.46 + z!], [1, 1.15, 0.8], [0, 0, i])), pieza(bola(0.12, 12), '#3a2a1c', [0, 0.55, -0.45], [1, 1.1, 0.5]),
  vara([[0, 0.46, -0.36], [0.02, 0.28, -0.34], [0, 0.1, -0.36]], 0.032, SAVIA, 0.6), pieza(torno([[0, 0], [0.15, 0], [0.19, 0.1], [0.17, 0.11], [0, 0.03]], 14), CLARA, [0, 0, -0.3]),
);
export const gota = (): G => unir(vidriar(new THREE.SphereGeometry(0.07, 12, 9).translate(0, 0.5, -0.36), SAVIA, 0.85, 1.6), vidriar(new THREE.SphereGeometry(0.045, 10, 8).scale(1, 1.4, 1).translate(0, 0.17, -0.31), '#ffe09a', 0.8, 1.6));

/** Cuatro cañas que suenan con el viento. */
export const campanilla = (): G => unir(
  vara([[0, 1.02, 0], [0, 0.82, 0]], 0.012, SOGA), pieza(torno([[0, 0.84], [0.13, 0.82], [0.14, 0.77], [0, 0.76]], 14), CORTEZA, [0, 0, 0]),
  ...vuelta(5, (c, s, _a, i) => unir(vara([[c * 0.1, 0.78, s * 0.1], [c * 0.1, 0.68, s * 0.1]], 0.006, SOGA), pieza(new THREE.CylinderGeometry(0.03, 0.03, 0.3 + i * 0.06, 9), i % 2 ? '#c98b4a' : COBRE, [c * 0.1, 0.52 - i * 0.03, s * 0.1]))),
  vara([[0, 0.78, 0], [0, 0.3, 0]], 0.006, SOGA), hoja([0, 0.3, 0], [0, 0, -1.4], VERDE, 0.2),
);

/** Raíces trenzadas que cierran un paso. */
export const raices = (): G => unir(...Array.from({ length: 9 }, (_, i) => { const x = (i % 3 - 1) * 0.32, z = (Math.floor(i / 3) - 1) * 0.32, a = i * 2.1; return vara([[x, -0.02, z], [x + Math.sin(a) * 0.14, 0.33, z + Math.cos(a) * 0.14], [x - Math.sin(a) * 0.13, 0.68, z - Math.cos(a * 1.3) * 0.13], [x, 1.02, z]], 0.075 - (i % 3) * 0.012, i % 2 ? CORTEZA : '#7f6244'); }), ...vuelta(4, (c, s, a) => vara([[c * 0.45, 0.25, s * 0.45], [0, 0.5, 0], [-c * 0.42, 0.78, -s * 0.42]], 0.035, a > 3 ? '#8d6f4c' : CORTEZA)));

/** La raíz mayor, con los anillos a la vista, un serrucho clavado y una tabla escrita. */
export const corte = (): G => unir(
  pieza(new THREE.CylinderGeometry(0.62, 0.7, 0.9, 22), CORTEZA, [0, 0.45, -0.1]), piel(en(paño(14, 40, (u, v) => { const a = v * Math.PI * 2; return [Math.cos(a) * u * 0.6, 0, Math.sin(a) * u * 0.6]; }), [0, 0.912, -0.1]), (x, _y, z) => (Math.floor(Math.hypot(x, z + 0.1) * 34) % 2 ? '#8d6f4c' : CRUDA), 0.06),
  ...vuelta(6, (c, s) => vara([[c * 0.6, 0.3, s * 0.6 - 0.1], [c * 0.85, 0.12, s * 0.85 - 0.1], [c * 1.05, 0, s * 1.05 - 0.1]], 0.09, '#7f6244', 0.4)),
  caja([0.62, 0.2, 0.014], HIERRO, [0.12, 1.02, 0.02], [0, 0.3, 0.12]), vara([[0.42, 0.98, -0.08], [0.58, 1.12, -0.14], [0.52, 1.24, -0.12]], 0.035, CLARA), caja([0.44, 0.3, 0.03], MIEL, [-0.2, 0.52, 0.6], [-0.16, 0, 0.05]), ...[0.59, 0.52, 0.45].map((y, i) => caja([0.3 - i * 0.04, 0.014, 0.01], '#5a4028', [-0.2, y, 0.625 - (y - 0.52) * 0.16], [-0.16, 0, 0.05])),
);
export const luzCorte = (): G => unir(vidriar(new THREE.CylinderGeometry(0.1, 0.16, 0.012, 16).translate(-0.1, 0.92, -0.2), SAVIA, 0.8, 1.6), vidriar(new THREE.SphereGeometry(0.05, 10, 8).translate(-0.52, 0.55, 0.3), SAVIA, 0.8, 1.6));

/** Mesa con una rodaja de tronco para leer los años. */
export const anillos = (): G => unir(
  ...[[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]].map(([x, z]) => vara([[x!, 0, z!], [x! * 0.85, 0.4, z! * 0.85], [x! * 0.6, 0.78, z! * 0.5]], 0.045, CORTEZA)),
  en(pieza(new THREE.CylinderGeometry(0.47, 0.49, 0.1, 30), CORTEZA, [0, 0, 0]), [0, 0.88, 0], [1, 1, 1], [0.32, 0, 0]), piel(en(paño(18, 48, (u, v) => { const a = v * Math.PI * 2, r = u * (0.45 + Math.sin(a * 5) * 0.012); return [Math.cos(a) * r, 0.052, Math.sin(a) * r]; }), [0, 0.88, 0], [1, 1, 1], [0.32, 0, 0]), (x, y, z) => { const r = Math.hypot(x, (z + y * 0) / 0.95); return r > 0.3 && r < 0.36 ? '#c8783a' : Math.floor(r * (r > 0.36 ? 150 : 52)) % 2 ? '#a07a4c' : CRUDA; }, 0.05),
  vara([[0.3, 1.02, -0.1], [0.18, 1.0, 0.02], [0.05, 0.98, 0.08]], 0.012, COBRE), pieza(new THREE.TorusGeometry(0.09, 0.014, 8, 20), COBRE, [-0.18, 0.96, 0.12], [1, 1, 1], [Math.PI / 2 + 0.32, 0, 0]),
);

/** Caldero de hierbas, con manojos colgados. */
export const hierbas = (): G => unir(
  ...vuelta(3, (c, s) => vara([[c * 0.42, 0, s * 0.42], [c * 0.2, 0.75, s * 0.2], [0, 1.35, 0]], 0.028, CORTEZA)), vara([[0, 1.3, 0], [0, 0.72, 0]], 0.01, HIERRO), pieza(torno([[0, 0.24], [0.16, 0.26], [0.27, 0.38], [0.28, 0.52], [0.24, 0.62], [0.28, 0.65], [0.25, 0.66], [0.2, 0.58], [0, 0.56]], 20), HIERRO, [0, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 18), '#7fa24a', [0, 0.59, 0]), ...vuelta(4, (c, s, a) => hoja([c * 0.1, 0.61, s * 0.1], [0, a, 0], VERDE, 0.1)), ...vuelta(5, (c, s, a) => pieza(new THREE.CylinderGeometry(0.03, 0.035, 0.34, 6), '#3b2a20', [c * 0.14, 0.07, s * 0.14], [1, 1, 1], [Math.PI / 2, 0, a])),
  ...vuelta(3, (c, s, a) => unir(...[-0.4, 0, 0.4].map((k) => hoja([c * 0.24, 1.02, s * 0.24], [0.3, a, -1.5 + k], k ? '#7d8f4a' : '#9a72b0', 0.2)))),
);
export const brasitas = (): G => unir(...vuelta(4, (c, s) => vidriar(new THREE.ConeGeometry(0.05, 0.2, 8).translate(c * 0.08, 0.18, s * 0.08), '#ff9a40', 0.7, 1.5)));

/** Banco de tallar, con un arco a medio hacer y virutas. */
export const talla = (): G => unir(
  caja([0.95, 0.1, 0.42], CLARA, [0, 0.62, 0]), ...[[-0.38, -0.14], [0.38, -0.14], [-0.38, 0.14], [0.38, 0.14]].map(([x, z]) => vara([[x! * 1.1, 0, z! * 1.2], [x!, 0.6, z!]], 0.045, CORTEZA)), caja([0.12, 0.16, 0.3], CORTEZA, [-0.36, 0.74, 0]),
  vara([[-0.42, 0.78, 0.1], [-0.2, 0.74, -0.06], [0.12, 0.72, -0.08], [0.44, 0.8, 0.12]], 0.022, MIEL), vara([[-0.42, 0.78, 0.1], [0.44, 0.8, 0.12]], 0.004, '#efe6d2'), caja([0.05, 0.04, 0.16], HIERRO, [0.2, 0.7, 0.12], [0, 0.6, 0]), vara([[0.2, 0.71, 0.1], [0.3, 0.73, 0.18]], 0.02, COBRE),
  ...Array.from({ length: 9 }, (_, i) => pieza(new THREE.TorusGeometry(0.03 + (i % 3) * 0.01, 0.008, 5, 12, 4.4), CRUDA, [Math.sin(i * 2.4) * 0.36, 0.02, 0.2 + Math.cos(i * 1.7) * 0.18], [1, 1, 1], [i, i * 2, 0])),
);

/** Colmena de paja trenzada, en su estante de rama. */
export const panal = (): G => unir(
  caja([0.8, 0.07, 0.7], CLARA, [0, 0.32, 0]), ...[[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]].map(([x, z]) => vara([[x!, 0, z!], [x! * 0.9, 0.3, z! * 0.9]], 0.04, CORTEZA)),
  ...Array.from({ length: 8 }, (_, i) => { const y = i / 7; return pieza(new THREE.TorusGeometry(0.31 * Math.sqrt(1 - y * y * 0.93), 0.052, 8, 28), i % 2 ? '#dcb565' : '#c99c4b', [0, 0.41 + i * 0.077, 0], [1, 1, 1], [Math.PI / 2, 0, 0]); }), pieza(bola(0.075, 10), '#c99c4b', [0, 1.0, 0]), pieza(bola(0.07, 10), '#2f2016', [0, 0.47, 0.31], [1, 0.8, 0.5]),
  ...[[0.2, 0.7, 0.34], [-0.26, 0.92, 0.2], [0.05, 0.6, 0.5]].map(([x, y, z]) => unir(pieza(bola(0.026, 7), '#e8b53a', [x!, y!, z!], [1.4, 1, 1]), pieza(bola(0.014, 6), '#2f2016', [x! + 0.035, y!, z!]))),
);

/** Un hijo del árbol grande, con luz en las hojas. */
export const brote = (): G => unir(
  pieza(torno([[0, 0], [0.24, 0], [0.3, 0.2], [0.27, 0.22], [0, 0.17]], 16), CLARA, [0, 0, 0]), pieza(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 16), '#5a4028', [0, 0.19, 0]), vara([[0, 0.18, 0], [0.04, 0.42, 0.01], [-0.02, 0.66, 0], [0, 0.88, 0]], 0.036, CORTEZA, 0.5),
  ...Array.from({ length: 13 }, (_, i) => { const a = i * 2.4, y = 0.45 + i * 0.038; return hoja([Math.cos(a) * 0.05, y, Math.sin(a) * 0.05], [0, -a, 0.35 + i * 0.05], i % 3 ? '#86b84f' : '#b5d66a', 0.3 - i * 0.011); }),
);
export const luzBrote = (): G => unir(...Array.from({ length: 7 }, (_, i) => vidriar(new THREE.SphereGeometry(0.026, 8, 6).translate(Math.cos(i * 2.4) * (0.2 - i * 0.01), 0.52 + i * 0.075, Math.sin(i * 2.4) * (0.2 - i * 0.01)), '#e6ff9a', 0.9, 1.7)));

/** Enredadera que cuelga de los tablados. */
export const liana = (): G => unir(...[[-0.2, 0.1, 0.95], [0.12, -0.18, 0.7], [0.24, 0.2, 0.5]].flatMap(([x, z, l], k) => [fina([[x!, 1.02, z!], [x! + 0.04, 1 - l! * 0.5, z! + 0.03], [x!, 1 - l!, z!]], 0.013, OSCURO, 3, 4), ...Array.from({ length: Math.round(l! * 8) }, (_, i) => pieza(lamina(0.15, 0.065, 0.18, 0.3, 2), i % 3 ? VERDE : '#7da350', [x! + 0.02, 0.96 - i * 0.12, z!], [1, 1, 1], [0.2, i * 2.2 + k, -0.7]))]));

export const chico = (f: () => G, k: number, y: number) => (): G => f().translate(0, -y, 0).scale(k, k, k);
export const semilla = (): G => unir(piel(en(esfera(0.12, 12), [0, 0, 0], [1, 1.3, 1]), '#b98f5c', 0.1), pieza(torno([[0, 0.17], [0.11, 0.12], [0.135, 0.05], [0, 0.05]], 14), CORTEZA, [0, 0, 0]));
