import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { vidriar } from '../../render/vidrio';
import { bola, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

const MADERA: Color = '#a5764a', OSCURA: Color = '#6d4a2e', CREMA: Color = '#efe6d0', BRONCE: Color = '#b88a3e';
type G = THREE.BufferGeometry;
const c = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.BoxGeometry(...tam), color, pos, [1, 1, 1], giro);
const cil = (r: number, l: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0], arriba = r, lados = 8): G => pieza(new THREE.CylinderGeometry(arriba, r, l, lados), color, pos, [1, 1, 1], giro);

export const PAPEL = { rojo: '#d8503f', azul: '#4a86c0', amarillo: '#f0b93c' } as const;
/** Un globo de papel plegado, colgado de un palo. */
export const farolito = (color: Color): G => unir(
  cil(0.09, 0.05, OSCURA, [0, 0.025, 0]), cil(0.025, 1.4, MADERA, [0, 0.72, 0]), c([0.34, 0.03, 0.03], MADERA, [0.13, 1.41, 0]), cil(0.005, 0.12, OSCURA, [0.27, 1.34, 0]),
  pieza(torno([[0.05, 0], [0.12, 0.03], [0.14, 0.08], [0.155, 0.09], [0.16, 0.15], [0.17, 0.16], [0.155, 0.22], [0.15, 0.23], [0.12, 0.29], [0.05, 0.32]], 12), color, [0.27, 0.97, 0]),
  ...[0.965, 1.285].map((y) => cil(0.055, 0.02, BRONCE, [0.27, y, 0])), cil(0.012, 0.1, color, [0.27, 0.9, 0], [0, 0, 0], 0.004),
);
/** El papel deja ver la llama: cáscara apenas más grande, con color y opacidad por vértice. */
export const halo = (color: Color): G => vidriar(new THREE.SphereGeometry(0.18, 10, 8).translate(0.27, 1.13, 0), color, 0.35, 1.1);
/** Cuatro aspas de papel en un palito. */
export const molinete = (): G => unir(
  cil(0.018, 0.95, MADERA, [0, 0.475, 0]), cil(0.018, 0.09, BRONCE, [0, 0.92, 0.03], [Math.PI / 2, 0, 0]),
  ...vuelta(4, (co, s, a, i) => { const q = [PAPEL.rojo, PAPEL.amarillo, PAPEL.azul, '#5f9e54'][i]! as Color; return unir(c([0.2, 0.11, 0.008], q, [co * 0.12 - s * 0.03, 0.92 + s * 0.12 + co * 0.03, 0.05], [0, 0.35, a]), c([0.09, 0.05, 0.008], CREMA, [co * 0.09 + s * 0.04, 0.92 + s * 0.09 - co * 0.04, 0.06], [0, 0.2, a])); }),
);
export const cohete = (): G => unir(cil(0.035, 0.17, PAPEL.rojo, [0, 0.03, 0]), cil(0.036, 0.03, PAPEL.amarillo, [0, 0.03, 0]), cil(0.05, 0.08, PAPEL.azul, [0, 0.155, 0], [0, 0, 0], 0.002), cil(0.007, 0.3, MADERA, [0.036, -0.08, 0], [0, 0, 0], 0.007, 5));
export const chico = (g: G, alto: number, k = 0.22): G => g.translate(0, -alto, 0).scale(k, k, k);

/** Manta en el piso con lo que se vende o se compra; un cajón a cada lado. El frente es +z. */
export const manta = (venden: boolean): G => unir(
  c([1.3, 0.02, 0.8], venden ? '#8a3f4a' : '#3f6f8f', [0, 0.012, 0]), ...[-0.36, 0.36].map((z) => c([1.3, 0.022, 0.05], CREMA, [0, 0.013, z])),
  ...[-0.8, 0.8].flatMap((x) => [c([0.3, 0.28, 0.3], '#b98a5a', [x, 0.14, -0.15], [0, x * 0.3, 0]), c([0.31, 0.03, 0.31], OSCURA, [x, 0.2, -0.15], [0, x * 0.3, 0])]),
  ...(venden
    ? [...[-0.42, -0.3, -0.18].map((x, i) => cohete().rotateX(Math.PI / 2).rotateY(i * 0.2).translate(x, 0.06, 0.05)), pieza(bola(0.11, 8), PAPEL.amarillo, [0.12, 0.13, 0]), pieza(bola(0.09, 8), PAPEL.rojo, [0.36, 0.11, 0.12]), pieza(new THREE.TorusGeometry(0.1, 0.03, 5, 10), BRONCE, [0.42, 0.05, -0.18], [1, 1, 1], [Math.PI / 2, 0, 0])]
    : [...[-0.4, -0.15].map((x) => pieza(torno([[0, 0], [0.12, 0], [0.14, 0.1], [0.11, 0.22], [0.04, 0.28]], 8), CREMA, [x, 0.02, -0.05])), ...[0.15, 0.3, 0.22].map((x, i) => c([0.12, 0.05, 0.2], '#c8ccd0', [x, 0.05 + (i === 2 ? 0.05 : 0), 0.05])), pieza(bola(0.08, 8), '#c98a45', [0.45, 0.08, 0.12], [1.4, 0.7, 0.8])]),
);
/** Va sobre el pecho de quien toca. */
export const guitarra = (): G => unir(
  cil(0.15, 0.07, '#b8743a', [0, 0, 0], [Math.PI / 2, 0, 0], 0.15, 14), cil(0.115, 0.07, '#b8743a', [0.17, 0.02, 0], [Math.PI / 2, 0, 0], 0.115, 14), cil(0.045, 0.074, '#2c1d14', [0.08, 0.01, 0], [Math.PI / 2, 0, 0], 0.045, 10),
  c([0.42, 0.035, 0.025], OSCURA, [0.44, 0.05, 0.02], [0, 0, 0.09]), c([0.1, 0.06, 0.02], OSCURA, [0.68, 0.075, 0.015], [0, 0, 0.09]),
).rotateZ(0.25);
/** Una soga con banderines y luces entre dos puntos. */
export function guirnalda(a: Tres, b: Tres): { soga: G; luces: G } {
  const caida = Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.13, en = (u: number): Tres => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * caida, a[2] + (b[2] - a[2]) * u], giro = -Math.atan2(b[2] - a[2], b[0] - a[0]), n = 9, colores = Object.values(PAPEL);
  return {
    soga: unir(pieza(tubo(Array.from({ length: 9 }, (_, i) => en(i / 8)), 0.012, 1, 12, 4), OSCURA, [0, 0, 0]), ...Array.from({ length: n }, (_, i) => { const [x, y, z] = en((i + 1) / (n + 1)); return pieza(new THREE.CylinderGeometry(0.1, 0.001, 0.17, 3, 1), colores[i % 3]!, [x, y - 0.1, z], [1, 1, 0.12], [0, giro, 0]); })),
    luces: unir(...Array.from({ length: n - 1 }, (_, i) => { const [x, y, z] = en((i + 1.5) / (n + 1)); return pieza(bola(0.045, 6), '#ffe2a0', [x, y - 0.05, z]); })),
  };
}
export const poste = (alto: number): G => unir(cil(0.035, alto, MADERA, [0, alto / 2, 0]), pieza(bola(0.06, 7), BRONCE, [0, alto, 0]));
