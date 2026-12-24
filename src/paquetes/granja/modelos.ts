import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, lamina, pieza, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import { vidriar } from '../../render/vidrio';

type G = THREE.BufferGeometry;
const c = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.BoxGeometry(...tam), color, pos, [1, 1, 1], giro);
const cil = (r: number, l: number, color: Color, pos: Tres, giro: Tres = [0, 0, 0], lados = 12): G => pieza(new THREE.CylinderGeometry(r, r, l, lados), color, pos, [1, 1, 1], giro);
const TABLA: Color = '#9a7148', OSCURA: Color = '#6d4a2e', HIERRO: Color = '#9aa3ab', NEGRO: Color = '#3c3e44', COBRE: Color = '#c9784a', PASTO: Color = '#d9b04e', PIEDRA: Color = '#85878b';

/** Marco fino en las aristas: puestos juntos parecen los paños de un invernadero. */
export const marco = (): G => unir(...[-0.485, 0.485].flatMap((a) => [...[0.015, 0.985].flatMap((y) => [c([1, 0.03, 0.03], '#dfe5e4', [0, y, a]), c([0.03, 0.03, 0.94], '#dfe5e4', [a, y, 0])]), ...[-0.485, 0.485].map((b) => c([0.03, 0.94, 0.03], '#dfe5e4', [a, 0.5, b]))]));
export const vidrio = (): G => vidriar(new THREE.BoxGeometry(0.97, 0.97, 0.97).translate(0, 0.5, 0), '#d9eef0', 0.12);

export const compostera = (lista: boolean): G => unir(
  ...[-0.42, 0.42].flatMap((k) => [0.12, 0.36, 0.6, 0.84].flatMap((y) => [c([0.92, 0.17, 0.06], y > 0.5 ? TABLA : OSCURA, [0, y, k]), c([0.06, 0.17, 0.92], y > 0.5 ? TABLA : OSCURA, [k, y, 0])])),
  ...[-0.43, 0.43].flatMap((x) => [-0.43, 0.43].map((z) => c([0.1, 0.98, 0.1], OSCURA, [x, 0.49, z]))),
  c([0.8, 0.1, 0.8], lista ? '#3d2a1c' : '#6b5a34', [0, lista ? 0.82 : 0.55, 0]),
  ...vuelta(6, (co, s, a) => pieza(lamina(0.2, 0.1, 0.03, 0.3, 3), lista ? '#7da04a' : '#8f8a44', [co * 0.2, lista ? 0.88 : 0.61, s * 0.2], [1, 1, 1], [0, -a, 0.3])),
);
export const comedero = (lleno: boolean): G => unir(
  c([0.96, 0.06, 0.5], OSCURA, [0, 0.3, 0]), ...[-0.24, 0.24].map((z) => c([0.96, 0.26, 0.06], TABLA, [0, 0.42, z], [z > 0 ? 0.25 : -0.25, 0, 0])), ...[-0.46, 0.46].map((x) => c([0.06, 0.3, 0.54], TABLA, [x, 0.42, 0])),
  ...[-0.38, 0.38].flatMap((x) => [-0.18, 0.18].map((z) => c([0.09, 0.3, 0.09], OSCURA, [x, 0.15, z]))),
  ...(lleno ? [c([0.86, 0.12, 0.42], PASTO, [0, 0.44, 0]), ...vuelta(12, (co, s, a, i) => pieza(tubo([[0, 0, 0], [co * 0.05, 0.1, s * 0.05], [co * 0.14, 0.13, s * 0.14]], 0.011, 0.5, 3, 4), i % 2 ? PASTO : '#c09a40', [Math.sin(i * 2.3) * 0.36, 0.48, Math.cos(i * 3.7) * 0.14], [1, 1, 1], [0, a, 0]))] : []),
);
export const aspersor = (): G => unir(c([0.5, 0.08, 0.5], PIEDRA, [0, 0.04, 0]), cil(0.06, 0.5, COBRE, [0, 0.3, 0]), pieza(bola(0.11, 10), HIERRO, [0, 0.58, 0]), ...vuelta(4, (co, s, a) => cil(0.028, 0.24, COBRE, [co * 0.15, 0.63, s * 0.15], [0, -a, -1.1], 7)));

export const cosechadora = (): G => unir(c([0.94, 0.5, 0.6], '#b5482f', [0, 0.45, -0.18]), c([0.7, 0.26, 0.4], HIERRO, [0, 0.83, -0.2]), ...[-0.45, 0.45].map((x) => c([0.06, 0.3, 0.8], NEGRO, [x, 0.3, 0.1])), ...[-0.4, 0.4].flatMap((x) => [-0.32, 0.12].map((z) => cil(0.16, 0.12, NEGRO, [x, 0.16, z], [0, 0, Math.PI / 2]))));
export const ordenadora = (): G => unir(c([0.9, 0.12, 0.9], PIEDRA, [0, 0.06, 0]), cil(0.3, 0.55, HIERRO, [0, 0.4, -0.08], [0, 0, 0], 16), pieza(torno([[0.3, 0], [0.2, 0.12], [0.1, 0.16], [0, 0.17]], 16), '#c9d0d6', [0, 0.67, -0.08]), ...vuelta(4, (co, s) => pieza(tubo([[0, 0.72, -0.08], [co * 0.3, 0.75, s * 0.3], [co * 0.4, 0.4, s * 0.4 + 0.02], [co * 0.36, 0.16, s * 0.36]], 0.022, 1, 8, 6), '#e6e2da', [0, 0, 0])));
export const esquiladora = (): G => unir(c([0.9, 0.12, 0.9], PIEDRA, [0, 0.06, 0]), c([0.5, 0.6, 0.4], '#4f7f9a', [0, 0.42, -0.16]), cil(0.05, 0.6, HIERRO, [0, 0.72, 0.12], [1.25, 0, 0]), ...[-0.13, 0.13].map((x) => c([0.07, 0.04, 0.34], '#c9d0d6', [x * 0.6, 0.62, 0.42], [0, x * 1.6, 0])), pieza(bola(0.09, 9), NEGRO, [0, 0.64, 0.28]));

const chica = (g: G, k = 0.32, alto = 0.5): G => g.translate(0, -alto, 0).scale(k, k, k);
export const chicas = { marco: () => chica(unir(marco(), c([0.92, 0.92, 0.92], '#cfe4e8', [0, 0.5, 0]))), compostera: () => chica(compostera(true)), comedero: () => chica(comedero(true), 0.34, 0.35), aspersor: () => chica(aspersor(), 0.42, 0.35), cosechadora: () => chica(cosechadora()), ordenadora: () => chica(ordenadora()), esquiladora: () => chica(esquiladora()) };
export const jarra = (): G => unir(pieza(torno([[0, -0.13], [0.09, -0.13], [0.11, -0.05], [0.065, 0.06], [0.08, 0.13], [0.068, 0.12], [0, 0.09]], 16), '#dfe6ea', [0, 0, 0]), pieza(torno([[0, 0.092], [0.06, 0.092], [0, 0.1]], 14), '#fdfbf4', [0, 0, 0]), pieza(new THREE.TorusGeometry(0.06, 0.014, 6, 14, Math.PI), '#dfe6ea', [0.085, 0.01, 0], [1, 1, 1], [0, 0, -Math.PI / 2]));
export const queso = (): G => unir(pieza(new THREE.CylinderGeometry(0.17, 0.17, 0.11, 24, 1, false, 0, Math.PI * 1.7), '#f0c24f', [0, 0, 0]), ...([[0.09, 0.055, 0.07], [-0.07, 0.055, 0.03], [0.01, 0.055, -0.1]] as Tres[]).map((p) => pieza(bola(0.024, 7), '#d9a436', p, [1, 0.35, 1])));
export const abono = (): G => unir(pieza(torno([[0, -0.12], [0.1, -0.12], [0.125, -0.02], [0.1, 0.07], [0.06, 0.1], [0.085, 0.14], [0, 0.12]], 12), '#b89a68', [0, 0, 0]), pieza(lamina(0.13, 0.09, 0.02, 0.35, 4), '#6f9a44', [-0.05, -0.05, 0.122], [1, 1, 1], [0, 0, 0.7]));
export const tijera = (): G => unir(...[-1, 1].flatMap((k) => [c([0.035, 0.26, 0.012], '#c3cbd2', [k * 0.03, 0.1, 0], [0, 0, k * -0.16]), pieza(new THREE.TorusGeometry(0.05, 0.014, 6, 16), '#a8452f', [k * 0.055, -0.1, 0])]), pieza(bola(0.018, 7), NEGRO, [0, 0, 0.004]));
