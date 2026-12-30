import * as THREE from 'three';
import { en, paño, par, piel, torso } from '../../render/animales';
import { estampa } from '../../render/estampa';
import type { Color } from '../../motor/tipos';
import { pieza } from '../../render/piezas';
import { CABEZA, cara, pantalon, pecho, prenda, type Ropa } from '../habitantes/persona';

type G = THREE.BufferGeometry;
type Tono = Parameters<typeof piel>[1];
const capucha = (afuera: number, tono: Tono): G => estampa(torso(CABEZA.map(([y, z, a, f]) => [y, z, a + afuera, f + afuera]), 40, 34), tono, 0.05, 'nadie-capucha');
const ojos = (color: Color, ancho = 0.034, alto = 0.013, giro = 0.2): G[] => par(pieza(new THREE.BoxGeometry(ancho, alto, 0.007), color, [0.032, 0.119, cara(0.032, 0.119) + 0.014], [1, 1, 1], [0, 0.32, giro]));
const cinto = (color: Color): G => pieza(new THREE.TorusGeometry(0.156, 0.015, 8, 30), color, [0, 0.95, 0], [1.02, 0.78, 1.6], [Math.PI / 2, 0, 0]);
const manto = (largo: number, abre: number, tono: Tono, picos = 0): G => estampa(paño(16, 30, (u, v) => {
  const a = (v - 0.5) * 2, baja = largo * (1 - (picos ? Math.abs(((v * picos) % 1) - 0.5) * 0.35 : 0));
  return [a * (0.15 + u * abre), 1.375 - u * baja, -0.1 - Math.sin(Math.min(1, u * 2) * Math.PI * 0.5) * 0.06 - u * 0.06 + Math.abs(a) ** 3 * 0.07];
}), tono, 0.07, 'nadie-manto');
/** Lino sin teñir, sin cara, con un remiendo de cada uno. */
export const nadie = (): Ropa => {
  const L = '#ece5d6', S = '#b9ae98', T = ['#74e0cc', '#ff9d4d', '#ffe066', '#8ff0ea', '#e9b949', '#d08aa4'];
  return {
    cabeza: [capucha(0.012, (x) => (Math.abs(x) < 0.003 ? S : L)), ...ojos('#2a2620', 0.03, 0.004, 0), ...[-2, -1, 0, 1, 2].map((i) => pieza(new THREE.BoxGeometry(0.004, 0.018, 0.005), S, [i * 0.014, 0.05, cara(i * 0.014, 0.05) + 0.013]))],
    ropa: [prenda((x) => (Math.abs(x) < 0.004 ? S : L), 0.009, 0, 'villanos-0'), ...T.map((c, i) => { const x = i % 2 ? 0.062 : -0.062, y = 1.29 - Math.floor(i / 2) * 0.115; return piel(en(new THREE.BoxGeometry(0.075, 0.075, 0.012), [x, y, pecho(x, y, 0.013)], [1, 1, 1], [0, x * 4, (i - 2.5) * 0.12]), c, 0.08); }),
      // Todavía tiene la percha puesta.
      ...par(pieza(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 8), '#8a6240', [0.11, 1.41, -0.03], [1, 1, 1], [0, 0, 1.25])), pieza(new THREE.TorusGeometry(0.035, 0.006, 8, 20, 4.2), '#9aa3ab', [0, 1.5, -0.115], [1, 1, 1], [0, 0, -0.9]), cinto(S), manto(1.05, 0.17, (x) => T[Math.min(5, Math.max(0, Math.floor((x + 0.33) * 9)))]!)],
    piernas: pantalon(L, S, 0.3), manga: L, puno: S,
  };
};
/** La nariz y las manos, del color del lino: no muestra ninguna cara. */
export const PIEL: Color = '#ece5d6';
