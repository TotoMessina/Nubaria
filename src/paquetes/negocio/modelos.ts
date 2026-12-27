import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { bola, pieza, tallada, torno, unir, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const MADERA = '#9a6f45', OSCURA = '#5f3f28', CLARA = '#c39763', LATON = '#c79a4a', METAL = '#4a4745';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam), 0.004), color, pos, [1, 1, 1], giro);
const chico = (g: G, k: number, y: number) => g.scale(k, k, k).translate(0, y, 0);

/** Igual por los cuatro lados: varias seguidas arman una barra, para donde sea. */
const cuerpo = () => [
  caja([0.94, 0.08, 0.94], OSCURA, [0, 0.04, 0]), caja([0.88, 0.8, 0.88], MADERA, [0, 0.48, 0]), caja([1, 0.1, 1], CLARA, [0, 0.93, 0]),
  ...[0, 1, 2, 3].map((k) => { const a = (k * Math.PI) / 2; return caja([0.62, 0.5, 0.03], OSCURA, [Math.sin(a) * 0.445, 0.48, Math.cos(a) * 0.445], [0, a, 0]); }),
  ...[0, 1, 2, 3].map((k) => { const a = (k * Math.PI) / 2; return caja([0.5, 0.38, 0.03], CLARA, [Math.sin(a) * 0.455, 0.48, Math.cos(a) * 0.455], [0, a, 0]); }),
];
export const barra = () => unir(...cuerpo());
/** Con la registradora y una campanita para llamar. */
export const mostrador = () => unir(
  ...cuerpo(),
  caja([0.42, 0.16, 0.34], '#7a3f34', [-0.14, 1.06, 0]), caja([0.42, 0.18, 0.14], '#7a3f34', [-0.14, 1.2, -0.1]), caja([0.34, 0.1, 0.02], '#efe3c8', [-0.14, 1.25, -0.02]),
  caja([0.36, 0.03, 0.22], LATON, [-0.14, 1.155, 0.05], [0.25, 0, 0]),
  ...[0, 1, 2, 3, 4, 5].map((i) => pieza(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8), '#f4efe2', [-0.26 + (i % 3) * 0.12, 1.185 - Math.floor(i / 3) * 0.02, 0.02 + Math.floor(i / 3) * 0.08], [1, 1, 1], [0.25, 0, 0])),
  pieza(torno([[0, 0], [0.075, 0], [0.08, 0.015], [0.068, 0.06], [0.03, 0.09], [0, 0.095]], 14), LATON, [0.28, 0.99, 0.12]), pieza(bola(0.014, 8), METAL, [0.28, 1.095, 0.12]),
);
export const mostradorChico = () => chico(mostrador(), 0.42, -0.24);
export const barraChica = () => chico(barra(), 0.46, -0.22);

const FRUTAS: readonly Color[] = ['#c8452c', '#e0a040', '#6f9a4a', '#5a4f9a', '#d9812c', '#efe3c8'];
/** Tres estantes inclinados con cajones llenos. Mira hacia +z. */
export const exhibidor = () => unir(
  ...[-1, 1].map((k) => caja([0.06, 1.3, 0.5], OSCURA, [k * 0.46, 0.65, -0.22])), caja([0.9, 1.26, 0.04], MADERA, [0, 0.65, -0.45]), caja([1, 0.06, 0.56], CLARA, [0, 1.32, -0.21]),
  ...[0, 1, 2].flatMap((n) => {
    const y = 0.22 + n * 0.38, z = -0.12 - n * 0.06, giro: Tres = [0.32, 0, 0];
    return [
      caja([0.86, 0.04, 0.46], CLARA, [0, y, z], giro), caja([0.86, 0.1, 0.03], MADERA, [0, y - 0.03, z + 0.22], giro), caja([0.03, 0.09, 0.42], MADERA, [0, y + 0.05, z], giro),
      ...[-1, 1].flatMap((l) => [0, 1, 2, 3, 4, 5].map((i) => pieza(bola(0.058, 6), FRUTAS[(n * 2 + (l > 0 ? 1 : 0)) % FRUTAS.length]!, [l * 0.22 + ((i % 3) - 1) * 0.12, y + 0.09 - Math.floor(i / 3) * 0.05, z - 0.06 + Math.floor(i / 3) * 0.15]))),
    ];
  }),
);
export const exhibidorChico = () => chico(exhibidor(), 0.42, -0.28);
