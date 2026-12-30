import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { seToma } from '../../render/brazo';
import { en, paño, piel } from '../../render/animales';
import { bola, cordon, pieza, tallada, torno, unir, type Tres } from '../../render/piezas';

const MADERA = '#9a6f45', OSCURA = '#6d4a2e', CLARA = '#b98a5a', METAL = '#4a4745';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.006), color, pos, [1, 1, 1], giro);

/** Mástil con un paño que cae y un sol bordado. */
export const estandarte = () => unir(
  pieza(torno([[0, 0], [0.2, 0], [0.19, 0.08], [0.1, 0.14], [0.045, 0.18], [0.038, 2.7], [0, 2.72]], 12), OSCURA, [0, 0, 0]),
  pieza(bola(0.075, 14), '#e0b34e', [0, 2.78, 0]),
  pieza(torno([[0, 0], [0.026, 0.01], [0.022, 0.98], [0, 1]], 8), MADERA, [-0.5, 2.52, 0.05], [1, 1, 1], [0, 0, -Math.PI / 2]),
  pieza(cordon(0.05, 2.46, 2.58, 4, 0.012), '#d8c49a', [0, 0, 0]),
  ...[-0.49, 0.49].map((x) => pieza(bola(0.04), '#e0b34e', [x, 2.52, 0.05])),
  piel(en(paño(28, 28, (u, v) => {
    const x = (v - 0.5) * 0.86, punta = Math.abs(v - 0.5) * 2;
    return [x, -u * (1.45 - 0.32 * punta), Math.sin(v * 13 + u * 2) * 0.022 * (0.3 + u) + Math.sin(u * 3) * 0.05];
  }), [0, 2.51, 0.06]), (x, y) => {
    const d = Math.hypot(x, y - 1.95), a = Math.atan2(y - 1.95, x);
    return d < 0.13 || (d < 0.2 + 0.05 * Math.sign(Math.sin(a * 8)) && d > 0.155) ? '#f0c65a' : Math.abs(x) > 0.385 || y > 2.44 ? '#e0b34e' : '#8f2f3c';
  }, 0.06),
);

/** El marco queda fijo; la hoja la mueve el sistema. */
export const marco = () => unir(
  ...[-0.46, 0.46].map((x) => caja([0.08, 1.98, 0.2], OSCURA, [x, 0.99, 0])),
  caja([1, 0.08, 0.2], OSCURA, [0, 1.95, 0]),
);
/** Con la bisagra en el origen: se abre girando sobre y. */
export const hoja = () => unir(
  ...[0, 1, 2, 3].map((i) => caja([0.205, 1.86, 0.055], i % 2 ? MADERA : CLARA, [0.105 + i * 0.208, 0.95, 0])),
  ...[0.35, 1.55].flatMap((y) => [caja([0.8, 0.12, 0.09], OSCURA, [0.42, y, 0]), caja([0.3, 0.035, 0.1], METAL, [0.16, y, 0])]),
  ...[-1, 1].map((k) => pieza(bola(0.032, 12), '#c99b45', [0.74, 0.95, k * 0.065])),
);
export const puertaChica = () => unir(marco(), hoja().translate(-0.42, 0, 0)).scale(0.17, 0.17, 0.17).translate(0, -0.17, 0);

/** La almohada está en su celda y los pies ocupan la de adelante, hacia +z. */
export const cama = () => unir(
  ...[-0.4, 0.4].flatMap((x) => [caja([0.09, 0.78, 0.09], OSCURA, [x, 0.39, -0.42]), caja([0.09, 0.52, 0.09], OSCURA, [x, 0.26, 1.42])]),
  caja([0.76, 0.4, 0.05], MADERA, [0, 0.52, -0.42]), caja([0.76, 0.24, 0.05], MADERA, [0, 0.36, 1.42]),
  ...[-0.4, 0.4].map((x) => caja([0.06, 0.13, 1.8], MADERA, [x, 0.25, 0.5])),
  piel(en(new THREE.BoxGeometry(0.76, 0.16, 1.78, 6, 3, 14), [0, 0.35, 0.5]), '#cfc4ae', 0.05),
  // Frazada tejida, con el borde doblado.
  piel(en(paño(26, 20, (u, v) => {
    const a = (v - 0.5) * 2, cae = Math.max(0, Math.abs(a) - 0.82) / 0.18;
    return [a * 0.43 - Math.sign(a) * cae * 0.03, 0.47 - cae * 0.2 + Math.sin(u * 21 + v * 5) * 0.006 + Math.sin(v * 17) * 0.004, 0.12 + u * 1.28];
  }), [0, 0, 0]), (_x, _y, z) => (z < 0.28 ? '#e6dcc6' : Math.sin(z * 24) > 0.72 ? '#d6b06a' : '#4d6d7c'), 0.08),
  piel(en(new THREE.SphereGeometry(1, 20, 12), [0, 0.48, -0.16], [0.31, 0.085, 0.18]), '#eee7d8', 0.04),
);
export const camaChica = () => cama().scale(0.16, 0.16, 0.16).translate(0, -0.05, -0.08);
export const estandarteChico = () => estandarte().scale(0.12, 0.12, 0.12).translate(0, -0.17, 0);

/** Frazada que tapa a quien duerme, con el bulto del cuerpo. */
export const frazada = () => piel(paño(26, 28, (u, v) => {
  // La última parte cae por delante de los pies.
  const t = Math.min(1, u / 0.9), pie = Math.max(0, u - 0.9) / 0.1, a = (v - 0.5) * 2, bulto = Math.exp(-((a * 1.8) ** 4)) * (1 - pie), cae = Math.max(0, Math.abs(a) - 0.86) / 0.14;
  return [a * 0.42, 0.5 - cae * 0.2 + bulto * (0.25 + 0.12 * t ** 3) + Math.sin(u * 19 + v * 7) * 0.007, 0.2 + t * 1.18 + pie * 0.015];
}), (_x, _y, z) => (z < 0.32 ? '#e6dcc6' : Math.sin(z * 24) > 0.72 ? '#d6b06a' : '#4d6d7c'), 0.08);

/** Con la que bajan los que llegan. */
export const sombrilla = () => unir(
  pieza(torno([[0, 0], [0.012, 0.01], [0.012, 1.1], [0, 1.12]], 8), OSCURA, [0, 0, 0]),
  piel(en(paño(10, 48, (u, v) => { const a = v * Math.PI * 2, r = u * 0.85 * (1 - 0.045 * Math.abs(Math.sin(a * 4)) * u); return [Math.cos(a) * r, 1.1 - u * u * 0.3 + Math.abs(Math.sin(a * 4)) * -0.03 * u, Math.sin(a) * r]; }), [0, 0, 0]), (x, _y, z) => (Math.sin(Math.atan2(z, x) * 4) > 0 ? '#c4574a' : '#efe3c8'), 0.05),
);

/** Banco de trabajo con morsa, estante y herramientas. */
export const puesto = () => unir(
  ...[-0.4, 0.4].flatMap((x) => [-0.26, 0.26].map((z) => caja([0.09, 0.74, 0.09], OSCURA, [x, 0.37, z]))),
  ...[-1, 0, 1].map((i) => caja([0.96, 0.07, 0.225], i ? MADERA : CLARA, [0, 0.77, i * 0.23])),
  caja([0.8, 0.04, 0.5], MADERA, [0, 0.24, 0]),
  caja([0.24, 0.2, 0.26], CLARA, [-0.2, 0.36, 0]),
  pieza(torno([[0, 0], [0.1, 0], [0.12, 0.1], [0.1, 0.22], [0.085, 0.22], [0.09, 0.05], [0, 0.04]], 14), '#a5663f', [0.2, 0.26, 0.02]),
  // Martillo, serrucho y una pieza a medio hacer.
  pieza(torno([[0, 0], [0.016, 0.01], [0.014, 0.28], [0, 0.29]], 8), CLARA, [-0.34, 0.83, 0.14], [1, 1, 1], [0, 0.5, -Math.PI / 2]),
  caja([0.06, 0.055, 0.14], METAL, [-0.08, 0.835, -0.005], [0, 0.5, 0]),
  caja([0.3, 0.012, 0.08], '#8d9296', [0.24, 0.815, 0.18], [0, -0.3, 0]), caja([0.09, 0.035, 0.1], OSCURA, [0.06, 0.82, 0.125], [0, -0.3, 0]),
  caja([0.3, 0.07, 0.12], '#cfa777', [0.2, 0.84, -0.14], [0, 0.2, 0]),
  caja([0.09, 0.12, 0.12], METAL, [0.43, 0.84, -0.02]),
);
/** Cajones y un barril, juntos. */
export const almacen = () => {
  const cajon = (x: number, y: number, z: number, t: number, giro: number) => unir(
    caja([t * 0.92, t * 0.92, t * 0.92], CLARA, [0, 0, 0]),
    ...[-1, 1].flatMap((k) => [caja([t, t * 0.14, t], MADERA, [0, k * t * 0.42, 0]), ...[-1, 1].map((q) => caja([t * 0.13, t, t * 0.13], OSCURA, [k * t * 0.45, 0, q * t * 0.45]))]),
  ).rotateY(giro).translate(x, y + t / 2, z);
  return unir(
    cajon(-0.2, 0, -0.18, 0.54, 0.06), cajon(-0.18, 0.54, -0.2, 0.42, -0.25), cajon(-0.26, 0, 0.3, 0.32, 0.3),
    pieza(torno([[0, 0], [0.17, 0], [0.215, 0.18], [0.225, 0.32], [0.215, 0.46], [0.17, 0.64], [0.15, 0.62], [0, 0.61]], 18), MADERA, [0.25, 0, 0.16]),
    ...[0.1, 0.5].map((y) => pieza(new THREE.TorusGeometry(0.203, 0.014, 6, 22), METAL, [0.25, y + 0.02, 0.16], [1, 1, 1.6], [Math.PI / 2, 0, 0])),
    // Una bolsa abierta con frutas.
    pieza(torno([[0, 0], [0.12, 0.01], [0.15, 0.1], [0.12, 0.22], [0.14, 0.26], [0.11, 0.24], [0, 0.2]], 14), '#c9b48a', [0.3, 0, -0.28]),
    ...[[0.27, -0.3], [0.33, -0.26], [0.31, -0.33]].map(([x, z]) => pieza(bola(0.045), '#b8503f', [x!, 0.24, z!])),
  );
};
/** Mostrador con toldo a rayas. */
export const mercado = () => unir(
  ...[-0.44, 0.44].flatMap((x) => [caja([0.07, 1.75, 0.07], OSCURA, [x, 0.875, -0.34]), caja([0.07, 1.5, 0.07], OSCURA, [x, 0.75, 0.36])]),
  caja([0.94, 0.06, 0.46], CLARA, [0, 0.8, 0.12]), ...[0, 1, 2].map((i) => caja([0.9, 0.2, 0.04], i % 2 ? CLARA : MADERA, [0, 0.16 + i * 0.22, 0.32])),
  piel(en(paño(14, 32, (u, v) => {
    const x = (v - 0.5) * 1.1, borde = Math.max(0, u - 0.85) / 0.15;
    return [x, 1.78 - Math.min(u, 0.85) * 0.34 - borde * (0.1 + 0.035 * Math.abs(Math.sin(v * Math.PI * 7))), -0.42 + Math.min(u, 0.85) * 1.08 + borde * 0.01];
  }), [0, 0, 0]), (x) => (Math.sin(((x + 0.55) / 1.1) * Math.PI * 7) > 0 ? '#c4574a' : '#efe3c8'), 0.05),
  // Mercadería y una balanza.
  ...[-0.33, -0.22, -0.275].map((x, i) => pieza(bola(0.055), i % 2 ? '#d08a3a' : '#b8503f', [x, i === 2 ? 0.95 : 0.88, 0.16])),
  pieza(torno([[0, 0], [0.09, 0], [0.11, 0.07], [0.1, 0.075], [0, 0.02]], 14), '#b98a5a', [0.02, 0.83, 0.2]),
  pieza(torno([[0, 0], [0.06, 0], [0.05, 0.02], [0.012, 0.03], [0.01, 0.26], [0, 0.27]], 12), '#c99b45', [0.27, 0.83, 0.12]),
  caja([0.24, 0.014, 0.014], '#c99b45', [0.27, 1.07, 0.12]),
  ...[-0.11, 0.11].map((x) => pieza(torno([[0, 0], [0.04, 0.004], [0.052, 0.022], [0, 0.01]], 12), '#c99b45', [0.27 + x, 0.95, 0.12])),
);
/** Poste de amarre con una plataforma, sogas y un farol. El barco queda flotando arriba. */
export const muelle = () => unir(
  ...[-0.42, 0.42].flatMap((x) => [-0.42, 0.42].map((z) => caja([0.1, 0.16, 0.1], OSCURA, [x, 0.08, z]))),
  ...[-2, -1, 0, 1, 2].map((i) => caja([1, 0.06, 0.188], i % 2 ? MADERA : CLARA, [0, 0.19, i * 0.2])),
  pieza(torno([[0, 0], [0.09, 0], [0.075, 0.3], [0.06, 1.95], [0.085, 1.98], [0.085, 2.06], [0, 2.1]], 12), OSCURA, [-0.3, 0.2, -0.3]),
  pieza(cordon(0.078, 0.9, 1.1, 5, 0.018), '#d8c49a', [-0.3, 0.2, -0.3]),
  pieza(new THREE.TorusGeometry(0.12, 0.022, 7, 18), METAL, [-0.3, 1.75, -0.18]),
  caja([0.5, 0.06, 0.06], OSCURA, [-0.07, 1.98, -0.3]),
  caja([0.13, 0.17, 0.13], '#ffd98a', [0.14, 1.8, -0.3]), caja([0.17, 0.03, 0.17], METAL, [0.14, 1.9, -0.3]), caja([0.17, 0.03, 0.17], METAL, [0.14, 1.7, -0.3]),
  pieza(new THREE.TorusGeometry(0.15, 0.045, 7, 20), '#c2a878', [0.25, 0.26, 0.22], [1, 1, 1], [Math.PI / 2, 0, 0]),
  caja([0.3, 0.28, 0.3], MADERA, [-0.24, 0.36, 0.24], [0, 0.3, 0]), ...[0.24, 0.48].map((y) => caja([0.33, 0.04, 0.33], OSCURA, [-0.24, y, 0.24], [0, 0.3, 0])),
);
/** Lo que se ve en cubierta cuando el barco lleva algo. */
export const carga = () => unir(
  ...([[-0.3, 0.1, 0.34], [0.22, -0.02, 0.4], [-0.02, 0.62, 0.36]] as const).flatMap(([x, z, t], i) => [caja([t, t, t], i % 2 ? CLARA : MADERA, [x, 0.36 + t / 2, z + 0.5]), ...[0.04, t - 0.04].map((y) => caja([t * 1.06, 0.045, t * 1.06], OSCURA, [x, 0.36 + y, z + 0.5]))]),
);
const chico = (g: THREE.BufferGeometry, k: number, y: number) => g.scale(k, k, k).translate(0, y, 0);
export const puestoChico = () => chico(puesto(), 0.3, -0.13);
export const almacenChico = () => chico(almacen(), 0.3, -0.14);
export const mercadoChico = () => chico(mercado(), 0.19, -0.17);
/** Aro de oro con un diamante. */
export const anillo = () => seToma('pinza', unir(
  pieza(new THREE.TorusGeometry(0.1, 0.018, 10, 32), '#f0c65a', [0, -0.02, 0]),
  pieza(torno([[0.02, 0], [0.045, 0.02], [0.05, 0.035]], 8), '#f0c65a', [0, 0.085, 0]),
  pieza(tallada(torno([[0, -0.05], [0.055, 0.018], [0.036, 0.042], [0, 0.042]], 8), 0.001), '#7ff0e4', [0, 0.14, 0]),
), 0, -0.12, 0);
/** Cuaderno de tapas de cuero con una cinta. */
export const diario = () => unir(
  caja([0.24, 0.32, 0.018], '#8a4a35', [0, 0, 0.032]), caja([0.24, 0.32, 0.018], '#8a4a35', [0, 0, -0.032]), caja([0.02, 0.32, 0.08], '#6d3827', [-0.12, 0, 0]),
  caja([0.215, 0.29, 0.05], '#efe3c8', [0.004, 0, 0]), caja([0.03, 0.33, 0.086], '#c4574a', [0.07, 0, 0]), pieza(torno([[0, -0.008], [0.035, -0.006], [0.035, 0.006], [0, 0.008]], 14), '#f0c65a', [-0.03, 0.03, 0.043], [1, 1, 1], [Math.PI / 2, 0, 0]),
);
export const muelleChico = () => chico(muelle(), 0.15, -0.17);
