import * as THREE from 'three';
import { corteEn, en, esfera, lomo, miembro, paño, par, piel, type Corte, type Tono } from '../../render/animales';
import { bola, cordon, lamina, mango, pieza, rombo, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

/** La caña: mango con cordón, carrete, y una vara fina que se curva hacia adelante. */
export const cana = () => unir(
  ...mango(-0.3, 0.12, 0.034, '#a98f70', '#8c4a3d'),
  pieza(tubo([[0, 0.1, 0], [0, 0.45, 0], [0, 0.8, -0.025], [0, 1.12, -0.1]], 0.02, 0.3, 14, 7), '#c79a5e', [0, 0, 0]),
  ...[0.42, 0.72, 0.98].flatMap((y) => [
    pieza(cordon(0.02, y - 0.02, y + 0.02, 3, 0.005), '#8c4a3d', [0, 0, y > 0.6 ? -0.02 * (y - 0.4) * 3 : 0]),
    pieza(new THREE.TorusGeometry(0.02, 0.005, 6, 12), '#c79a4b', [0, y, 0.03 - (y > 0.6 ? 0.06 * (y - 0.4) : 0)], [1, 1, 1], [Math.PI / 2, 0, 0]),
  ]),
  // Carrete, a un costado.
  pieza(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), '#e8dcc4', [0.055, 0.17, 0], [1, 1, 1], [0, 0, Math.PI / 2]),
  ...[0.028, 0.082].map((x) => pieza(new THREE.CylinderGeometry(0.066, 0.066, 0.01, 18), '#8d8c99', [x, 0.17, 0], [1, 1, 1], [0, 0, Math.PI / 2])),
  pieza(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6), '#c79a4b', [0.1, 0.19, 0.02], [1, 1, 1], [0.6, 0, 0]),
  pieza(bola(0.016, 8), '#c9785f', [0.11, 0.225, 0.045]),
);

/** Los dos ojos: aro, y pupila negra con un brillo. */
const ojos = (x: number, y: number, z: number, r: number, aro: string) => par(unir(
  piel(en(esfera(r, 12), [x, y, z], [0.45, 1, 1]), aro, 0), piel(en(esfera(r * 0.62, 10), [x + r * 0.28, y, z], [0.4, 1, 1]), '#0a0a0c', 0), piel(en(esfera(r * 0.16, 5), [x + r * 0.5, y + r * 0.25, z + r * 0.2]), '#ffffff', 0),
));
/** Aleta con radios: nace en una base recta y se abre. `forma(u)` da el largo en cada punto de la base. */
const aleta = (base: number, forma: (u: number) => number, atras: number, color: Tono) => piel(paño(14, 3, (u, v) => [(u - 0.5) * base + v * forma(u) * atras, v * forma(u), Math.sin(u * 40) * 0.0012 * v]), color, 0.12);
/** Pinta un cuerpo según qué tan arriba está cada punto: 1 es el lomo y −1 la panza. */
const segun = (cortes: Corte[], f: (alto: number, z: number) => string): Tono => (_x, y, z) => { const [, cy, , al] = corteEn(cortes, z); return f((y - cy) / Math.max(0.001, al), z); };
/** Los cuerpos se hacen mirando a +z; en la mano y en el agua, la cabeza va hacia −x. */
const aLoLargo = (g: THREE.BufferGeometry) => g.rotateY(-Math.PI / 2);

/** Sardina: lomo azul, costado plateado con pintas y cola en horquilla. */
const SARDINA: Corte[] = [[-0.14, 0, 0.004, 0.012], [-0.1, 0, 0.012, 0.018], [-0.03, 0, 0.026, 0.041], [0.04, -0.002, 0.031, 0.047], [0.1, 0, 0.026, 0.038], [0.145, 0.002, 0.014, 0.02], [0.16, 0.002, 0.003, 0.005]];
export const brumina = () => aLoLargo(unir(
  piel(lomo(SARDINA, 18, 40), segun(SARDINA, (h, z) => (z > 0.095 && z < 0.103 && h < 0.6 ? '#8a99a5' : h > 0.45 ? '#2f5f86' : h > 0.25 ? '#6fa0b8' : h > 0.1 && z < 0.08 && Math.sin(z * 210) > 0.5 ? '#3c5668' : h > -0.5 ? '#c9d3d9' : '#eef1f0')), 0.1),
  // Cola, aletas y ojo.
  ...[1, -1].map((k) => piel(paño(8, 4, (u, v) => [Math.sin(v * 9) * 0.001, k * (0.004 + u * 0.062) * (0.25 + v * 0.75), -0.132 - v * (0.028 + u * 0.05)]), '#8fa3ae', 0.12)),
  aleta(0.05, (u) => 0.042 * (1 - u * 0.75), 0.35, '#8fa3ae').rotateY(Math.PI / 2).translate(0, 0.04, 0.02),
  aleta(0.035, (u) => 0.022 * (1 - u * 0.6), 0.5, '#b9c6cc').rotateX(Math.PI).rotateY(-Math.PI / 2).translate(0, -0.026, -0.055),
  ...par(piel(paño(5, 3, (u, v) => [0.026 + u * 0.018, -0.02 - v * 0.016 - u * 0.012, 0.07 - u * 0.045]), '#b9c6cc', 0.1)),
  ...ojos(0.02, 0.008, 0.122, 0.0085, '#e8e3c8'),
));
/** Rape abisal: boca enorme con dientes y una caña de luz en la frente. */
const RAPE: Corte[] = [[-0.12, 0, 0.008, 0.018], [-0.08, 0, 0.024, 0.034], [-0.01, 0, 0.06, 0.072], [0.06, 0, 0.076, 0.088], [0.105, 0.012, 0.066, 0.07], [0.13, 0.026, 0.04, 0.04]];
export const farolito = () => aLoLargo(unir(
  piel(lomo(RAPE, 20, 30), segun(RAPE, (h) => (h < -0.5 ? '#5d4a45' : '#3a2f33')), 0.3),
  // Boca abierta: interior, mandíbula y dientes finos.
  piel(en(esfera(0.05, 14), [0, 0, 0.1], [1.15, 0.6, 0.62]), '#5e1f1c', 0.1),
  piel(miembro([[-0.064, 0.002, 0.075, 0.014], [-0.045, -0.034, 0.118, 0.015], [0, -0.04, 0.14, 0.016], [0.045, -0.034, 0.118, 0.015], [0.064, 0.002, 0.075, 0.014]], 8, 20), '#4a3a3a', 0.2),
  ...[-0.9, -0.62, -0.36, -0.12, 0.12, 0.36, 0.62, 0.9].flatMap((a, i) => [
    piel(en(new THREE.ConeGeometry(0.0032, 0.028 + (i % 2) * 0.01, 5), [Math.sin(a) * 0.056, -0.014, 0.085 + Math.cos(a) * 0.05], [1, 1, 1], [-0.15, 0, 0]), '#ece4cf', 0),
    piel(en(new THREE.ConeGeometry(0.0028, 0.022 + ((i + 1) % 2) * 0.008, 5), [Math.sin(a) * 0.06, 0.018, 0.07 + Math.cos(a) * 0.057], [1, 1, 1], [Math.PI + 0.15, 0, 0]), '#ece4cf', 0),
  ]),
  piel(paño(12, 4, (u, v) => { const a = (u - 0.5) * 1.7; return [Math.sin(u * 40) * 0.0015 * v, Math.sin(a) * (0.016 + v * 0.05), -0.11 - Math.cos(a) * v * 0.055]; }), '#54424a', 0.2),
  aleta(0.05, (u) => 0.03 * Math.sin(Math.PI * (0.25 + u * 0.6)), 0.4, '#54424a').rotateY(Math.PI / 2).translate(0, 0.045, -0.055),
  ...par(piel(paño(6, 3, (u, v) => { const a = (u - 0.5) * 1.6; return [0.06 + v * 0.03, -0.012 + Math.sin(a) * (0.008 + v * 0.02), -0.005 - Math.cos(a) * v * 0.025]; }), '#54424a', 0.2)),
  ...ojos(0.066, 0.043, 0.086, 0.011, '#b8c4b4'),
  // Señuelo.
  piel(miembro([[0, 0.075, 0.07, 0.005], [0, 0.125, 0.1, 0.0035], [0, 0.135, 0.15, 0.003], [0, 0.11, 0.18, 0.003]], 6), '#54424a', 0.2),
  piel(en(esfera(0.015, 12), [0, 0.098, 0.186]), '#fff0b0', 0),
));
/** Manta raya: alas en punta, vientre blanco, dos aletas en la cabeza y cola de látigo. */
export const manta = () => {
  const borde = (u: number): [adelante: number, atras: number] => [0.085 * (1 - u) ** 0.8 - 0.035 * u, -0.09 * (1 - u) ** 0.55 - 0.05 * u], grueso = (u: number) => 0.026 * (1 - u) ** 1.6 + 0.0015;
  const cara = (k: 1 | -1) => paño(26, 24, (u, v) => { const [a, b] = borde(u); return [u * 0.21, k * grueso(u) * Math.sin(Math.PI * v) ** 0.7 + Math.sin(u * 2.4) * 0.02, a + (b - a) * v]; });
  return aLoLargo(unir(
    ...par(piel(cara(1), (x, _y, z) => (Math.hypot(x - 0.06, (z - 0.03) * 1.5) < 0.028 && Math.hypot(x - 0.07, (z - 0.016) * 1.5) > 0.02 ? '#8d9aa0' : '#263239'), 0.12)),
    ...par(piel(cara(-1), (x, _y, z) => (x < 0.05 && z > 0 && z < 0.05 && Math.sin(z * 420) > 0.5 ? '#6f7a7e' : '#eceeea'), 0.05)),
    ...par(piel(miembro([[0.032, 0, 0.075, 0.011], [0.044, -0.002, 0.11, 0.009], [0.036, -0.006, 0.135, 0.004]], 7), '#263239', 0.1)),
    piel(miembro([[0, 0.004, -0.085, 0.007], [0.004, 0.006, -0.16, 0.0035], [-0.004, 0.002, -0.26, 0.0012]], 6), '#263239', 0.1),
    ...ojos(0.038, 0.008, 0.075, 0.006, '#59666b'),
  ));
};
/** Cuenco de barro con guiso, trozos y una cuchara. */
export const guiso = () => unir(
  pieza(torno([[0, -0.08], [0.07, -0.08], [0.075, -0.065], [0.13, -0.01], [0.15, 0.05], [0.138, 0.052], [0.12, 0.005], [0, 0]], 18), '#8a5a44', [0, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.135, 0.125, 0.012, 18), '#e0a25a', [0, 0.03, 0]),
  ...vuelta(5, (c, s, a, i) => pieza(rombo(), i % 2 ? '#eef3f7' : '#ff8a4f', [c * 0.07, 0.04, s * 0.07], [0.05, 0.035, 0.05], [0, a, 0.3])),
  pieza(lamina(0.07, 0.04, 0.01), '#8fb35a', [0.01, 0.045, 0.01], [1, 1, 1], [0, 0.8, 0]),
  pieza(tubo([[0.06, 0.04, 0.03], [0.14, 0.1, 0.06], [0.2, 0.17, 0.08]], 0.011, 0.8), '#c79a5e', [0, 0, 0]),
);
/** Algo que sube envuelto en bruma: no se sabe qué es hasta tenerlo. */
export const bulto = () => unir(...([[0, 0, 0, 1], [0.08, 0.03, 0.02, 0.7], [-0.07, 0.04, 0.03, 0.75], [0.01, 0.08, -0.04, 0.7], [0.02, -0.05, 0.05, 0.7]] as const)
  .map(([x, y, z, k]) => pieza(bola(0.1, 10), '#dfe6f2', [x, y, z] as Tres, [k, k * 0.85, k])));
export const corcho = () => unir(
  pieza(torno([[0, -0.1], [0.05, -0.085], [0.1, 0]], 14), '#fff3e2', [0, 0, 0]),
  pieza(torno([[0.1, 0], [0.085, 0.055], [0.03, 0.095], [0, 0.1]], 14), '#f03a1c', [0, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 6), '#ffc65c', [0, 0.15, 0]),
);
/** Signo de exclamación. */
export const alerta = () => unir(
  pieza(new THREE.CylinderGeometry(0.055, 0.03, 0.26, 8), '#ffffff', [0, 0.2, 0]),
  pieza(bola(0.04, 8), '#ffffff', [0, 0, 0]),
);
