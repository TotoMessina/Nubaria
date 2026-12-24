import * as THREE from 'three';
import { LADOS } from '../../motor/canales';
import type { Mundo } from '../../motor/mundo';
import type { Color, Vec3 } from '../../motor/tipos';
import { bola, pieza, torno, unir, type Tres } from '../../render/piezas';
import { superficie } from '../botes/bote';

const MADERA: Color = '#a5764a', OSCURA: Color = '#6d4a2e', LONA: Color = '#efe6d0', AZUL: Color = '#3f6f8f', SOGA: Color = '#c9ab74', METAL: Color = '#b9bfc4';
type G = THREE.BufferGeometry;
const c = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.BoxGeometry(...tam), color, pos, [1, 1, 1], giro);
const cil = (r: number, l: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0], arriba = r): G => pieza(new THREE.CylinderGeometry(arriba, r, l, 7), color, pos, [1, 1, 1], giro);
const FRANJAS = 5, ANCHO = 1.08;

/** El mostrador da a tierra (+z); atrás, hacia el agua, quedan los postes con la soga para amarrar. */
export const puesto = (): G => unir(
  ...[-0.45, 0.45].flatMap((x) => [c([0.07, 1.86, 0.07], OSCURA, [x, 0.93, -0.36]), c([0.07, 1.52, 0.07], OSCURA, [x, 0.76, 0.38])]),
  // Toldo a rayas, con el borde colgando adelante.
  ...Array.from({ length: FRANJAS }, (_, i) => { const x = (i - (FRANJAS - 1) / 2) * (ANCHO / FRANJAS), color = i % 2 ? LONA : AZUL; return unir(c([ANCHO / FRANJAS, 0.025, 0.98], color, [x, 1.7, 0.02], [0.4, 0, 0]), c([ANCHO / FRANJAS, 0.12, 0.02], color, [x, 1.46, 0.475])); }),
  c([0.98, 0.05, 0.36], MADERA, [0, 0.82, 0.24]), ...[0, 1, 2, 3].map((i) => c([0.9, 0.17, 0.035], i % 2 ? MADERA : '#b98a5a', [0, 0.13 + i * 0.19, 0.36])),
  // Una balanza, dos panes y lingotes.
  cil(0.07, 0.03, METAL, [0, 0.86, 0.24]), cil(0.012, 0.24, METAL, [0, 0.97, 0.24]), c([0.3, 0.015, 0.02], METAL, [0, 1.08, 0.24]), ...[-0.14, 0.14].flatMap((x) => [cil(0.004, 0.1, OSCURA, [x, 1.03, 0.24]), cil(0.035, 0.02, METAL, [x, 0.98, 0.24], [0, 0, 0], 0.06)]),
  ...[-0.36, -0.25].map((x, i) => pieza(bola(0.075, 7), '#c98a45', [x, 0.88, 0.2 + i * 0.08], [0.8, 0.6, 1.2])), ...[0.3, 0.38].map((x) => c([0.055, 0.045, 0.16], '#c8ccd0', [x, 0.867, 0.24], [0, 0.2, 0])),
  // Bolsa de harina, cajón y barril.
  pieza(torno([[0, 0], [0.13, 0], [0.16, 0.12], [0.13, 0.28], [0.05, 0.34], [0.07, 0.38]], 8), LONA, [-0.26, 0, -0.08]), c([0.3, 0.26, 0.26], '#b98a5a', [0.08, 0.13, -0.1], [0, 0.15, 0]), c([0.31, 0.03, 0.27], OSCURA, [0.08, 0.2, -0.1], [0, 0.15, 0]),
  pieza(torno([[0, 0], [0.1, 0], [0.13, 0.17], [0.1, 0.34], [0, 0.34]], 8), MADERA, [0.34, 0, -0.1]), ...[0.08, 0.26].map((y) => pieza(new THREE.TorusGeometry(0.121, 0.01, 3, 10), '#4a4c50', [0.34, y, -0.1], [1, 1, 1], [Math.PI / 2, 0, 0])),
  ...[-0.45, 0.45].flatMap((x) => [0, 1].map((i) => pieza(new THREE.TorusGeometry(0.055, 0.018, 4, 8), SOGA, [x, 0.5 + i * 0.04, -0.36], [1, 1, 1], [Math.PI / 2, 0, 0]))),
  // Banderín, para verlo desde el agua.
  cil(0.014, 0.42, OSCURA, [-0.45, 2.05, -0.36]), c([0.24, 0.13, 0.012], '#c4574a', [-0.32, 2.17, -0.36]), c([0.24, 0.035, 0.014], LONA, [-0.32, 2.17, -0.36]),
);
export const chico = (): G => puesto().translate(0, -1.05, 0).scale(0.16, 0.16, 0.16).rotateY(-0.6);

/** El lado que da al agua, o -1. */
export function alAgua(m: Mundo, [x, y, z]: Readonly<Vec3>): number {
  for (const lejos of [1, 2]) for (const y2 of [y + 0.8, y - 0.2, y - 1.2]) {
    const k = LADOS.findIndex(([dx, dz]) => superficie(m, x + dx * lejos + 0.5, y2, z + dz * lejos + 0.5) !== null);
    if (k >= 0) return k;
  }
  return -1;
}
export const giro = (m: Mundo, pos: Vec3): number => { const k = alAgua(m, pos); return k < 0 ? 0 : Math.atan2(-LADOS[k]![0], -LADOS[k]![1]); };
