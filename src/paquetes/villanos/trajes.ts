import * as THREE from 'three';
import { en, miembro, paño, par, piel, torso } from '../../render/animales';
import type { Color } from '../../motor/tipos';
import { pieza, vuelta } from '../../render/piezas';
import { CABEZA, cara, pantalon, pecho, prenda, type Ropa } from '../habitantes/persona';
import type { Rol } from '../poderes/reglas';

type G = THREE.BufferGeometry;
type Tono = Parameters<typeof piel>[1];
const capucha = (afuera: number, tono: Tono): G => piel(torso(CABEZA.map(([y, z, a, f]) => [y, z, a + afuera, f + afuera]), 40, 34), tono, 0.05);
const ojos = (color: Color, ancho = 0.034, alto = 0.013, giro = 0.2): G[] => par(pieza(new THREE.BoxGeometry(ancho, alto, 0.007), color, [0.032, 0.119, cara(0.032, 0.119) + 0.014], [1, 1, 1], [0, 0.32, giro]));
const cinto = (color: Color): G => pieza(new THREE.TorusGeometry(0.156, 0.015, 8, 30), color, [0, 0.95, 0], [1.02, 0.78, 1.6], [Math.PI / 2, 0, 0]);
const manto = (largo: number, abre: number, tono: Tono, picos = 0): G => piel(paño(16, 30, (u, v) => {
  const a = (v - 0.5) * 2, baja = largo * (1 - (picos ? Math.abs(((v * picos) % 1) - 0.5) * 0.35 : 0));
  return [a * (0.15 + u * abre), 1.375 - u * baja, -0.1 - Math.sin(Math.min(1, u * 2) * Math.PI * 0.5) * 0.06 - u * 0.06 + Math.abs(a) ** 3 * 0.07];
}), tono, 0.07);
const hoja = (color: Color, pos: [number, number, number], giro: number, k = 1): G => pieza(new THREE.ConeGeometry(0.016 * k, 0.2 * k, 4), color, pos, [1, 1, 0.35], [0, 0, giro]);

const tijereta = (): Ropa => {
  const V = '#7e2038', N = '#2b1a22', A = '#d5dbe2', R = '#e0566c', z = pecho(0, 1.2, 0.016);
  return {
    cabeza: [capucha(0.009, (_x, y, q) => (y < 0.075 && q > 0 ? N : V)), ...ojos(A, 0.038, 0.012, 0.34), ...par(hoja(A, [0.045, 0.285, -0.01], -0.42, 0.9)), pieza(new THREE.ConeGeometry(0.018, 0.07, 6), A, [0, 0.08, cara(0, 0.08) + 0.03], [1, 1, 1], [Math.PI / 2, 0, 0])],
    ropa: [prenda((x, y) => (y > 1.33 || y < 0.89 || Math.abs(x) > 0.11 ? N : V), 0.006), ...par(hoja(A, [0.034, 1.245, z], -0.4)), ...par(pieza(new THREE.TorusGeometry(0.026, 0.007, 8, 20), R, [0.042, 1.115, z])), cinto(R), manto(0.85, 0.1, (_x, y) => (y < 0.75 ? R : N), 2)],
    piernas: pantalon((y) => (Math.abs(y - 0.5) < 0.01 ? R : N), V, 0.44), manga: V, puno: N,
  };
};
const derrumbe = (): Ropa => {
  const L = '#b0653f', C = '#d9a06c', G1 = '#8d8a84', O = '#5b4a40', bloque = (x: number, y: number, k: number, c: string, q = 0): G => piel(en(new THREE.BoxGeometry(k, k * 0.62, 0.05), [x, y, pecho(x, y, 0.012)], [1, 1, 1], [0, x * 4, q]), c, 0.16);
  return {
    cabeza: [capucha(0.013, (x, y) => ((Math.floor(y * 28) + Math.floor(x * 18 + (Math.floor(y * 28) % 2) * 0.5)) % 2 ? L : C)), ...ojos('#ffe2a8', 0.03, 0.012, 0.1), piel(en(new THREE.BoxGeometry(0.15, 0.06, 0.07), [0, 0.022, 0.07]), G1, 0.15), piel(en(new THREE.BoxGeometry(0.19, 0.045, 0.2), [0, 0.225, 0]), G1, 0.15)],
    ropa: [prenda((_x, y) => (y < 0.92 ? O : L), 0.014), ...par(bloque(0.07, 1.27, 0.12, C)), ...par(bloque(0.05, 1.16, 0.09, G1)), ...par(bloque(0.075, 1.06, 0.1, C)), ...par(piel(en(new THREE.BoxGeometry(0.17, 0.15, 0.19), [0.215, 1.35, 0], [1, 1, 1], [0.1, 0.1, -0.15]), G1, 0.18)), ...par(piel(en(new THREE.BoxGeometry(0.09, 0.08, 0.1), [0.23, 1.46, 0.02], [1, 1, 1], [0.4, 0.5, 0.2]), L, 0.15)), cinto(O)],
    piernas: [...pantalon(O, G1, 0.36), ...par(piel(en(new THREE.BoxGeometry(0.11, 0.1, 0.09), [0.09, 0.5, 0.04]), L, 0.16))], manga: L, puno: G1,
  };
};
const apagon = (): Ropa => {
  const N = '#1d1b2a', M = '#37325a', P = '#8f86d8', V = '#c9c6dd';
  return {
    cabeza: [capucha(0.014, (_x, y, z) => (z > 0.045 && y > 0.05 && y < 0.17 ? '#0c0b12' : N)), ...ojos(P, 0.026, 0.02, 0),
      // Un foquito quemado que le cuelga adelante.
      piel(miembro([[0, 0.235, -0.02, 0.008], [0, 0.31, 0.04, 0.006], [0, 0.3, 0.13, 0.005], [0, 0.262, 0.165, 0.005]], 6, 24), M, 0), pieza(new THREE.CylinderGeometry(0.013, 0.013, 0.022, 10), V, [0, 0.25, 0.166]), pieza(new THREE.SphereGeometry(0.027, 14, 10), '#4a4858', [0, 0.218, 0.166])],
    ropa: [prenda((_x, y) => (y > 1.32 ? M : N), 0.008), pieza(new THREE.TorusGeometry(0.045, 0.008, 8, 26), P, [0, 1.2, pecho(0, 1.2, 0.012)]), pieza(new THREE.BoxGeometry(0.012, 0.12, 0.008), P, [0, 1.2, pecho(0, 1.2, 0.016)], [1, 1, 1], [0, 0, -0.7]), cinto(M), manto(1.08, 0.2, (_x, y) => (y < 0.42 ? P : N), 5)],
    piernas: pantalon(N, M, 0.3), manga: N, puno: M,
  };
};
const oxido = (): Ropa => {
  const H = '#a9502a', C = '#d98242', V = '#7fae6a', F = '#4b3830', mancha: Tono = (x, y, z) => (Math.sin(x * 60 + y * 37) + Math.sin(z * 51 - y * 44) > 0.95 ? C : Math.sin(y * 70 + x * 20) > 0.92 ? V : H);
  return {
    cabeza: [capucha(0.014, mancha), ...ojos('#d9ff9a', 0.03, 0.016, -0.15), ...[-2, -1, 0, 1, 2].map((i) => pieza(new THREE.CylinderGeometry(0.0055, 0.0055, 0.06, 8), F, [i * 0.016, 0.052, cara(i * 0.016, 0.052) + 0.018])), pieza(new THREE.CylinderGeometry(0.03, 0.038, 0.1, 12), F, [0.05, 0.28, -0.03], [1, 1, 1], [0, 0, -0.2])],
    ropa: [prenda(mancha, 0.013), pieza(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 8), F, [0, 1.2, pecho(0, 1.2, 0.02)], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.CylinderGeometry(0.034, 0.034, 0.022, 20), V, [0, 1.2, pecho(0, 1.2, 0.024)], [1, 1, 1], [Math.PI / 2, 0, 0]),
      ...[[-0.09, 1.09], [0.07, 1.06], [-0.03, 1.03], [0.105, 1.24]].map(([x, y]) => pieza(new THREE.SphereGeometry(0.014, 10, 8), V, [x!, y!, pecho(x!, y!, 0.014)], [1, 2.4, 0.6])), ...par(piel(en(new THREE.CylinderGeometry(0.09, 0.075, 0.06, 7), [0.2, 1.355, 0], [1, 1, 1], [0, 0, -0.35]), mancha, 0.1)), ...par(pieza(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10), F, [0.06, 1.18, -0.15])), cinto(F)],
    piernas: pantalon(F, H, 0.42), manga: H, puno: F,
  };
};
const ariete = (): Ropa => {
  const H = '#eadfc4', T = '#6d4a2e', O = '#3f2c20', D = '#d9b25a', cuerno = Array.from({ length: 26 }, (_, i): [number, number, number, number] => { const t = i / 25, a = 1.9 - t * 5.4, r = 0.095 - t * 0.045; return [0.085 + t * 0.075, 0.13 + Math.sin(a) * r, -0.035 + Math.cos(a) * -r, 0.03 * (1 - t * 0.75)]; });
  return {
    cabeza: [capucha(0.015, (x, y) => (Math.abs(x) < 0.016 ? D : y < 0.05 ? O : T)), ...ojos('#fff3c4', 0.032, 0.011, 0.3), ...par(piel(miembro(cuerno, 9, 70), (_x, y, z) => (Math.sin((y + z) * 190) > 0.5 ? '#cbbd9b' : H), 0.05)), piel(en(new THREE.BoxGeometry(0.11, 0.075, 0.03), [0, 0.18, cara(0, 0.18) + 0.018], [1, 1, 1], [-0.2, 0, 0]), D, 0.08)],
    ropa: [prenda((_x, y) => (y < 0.9 ? O : T), 0.013), piel(en(new THREE.TorusGeometry(0.15, 0.055, 10, 26), [0, 1.36, 0], [1.15, 0.85, 1], [Math.PI / 2, 0, 0]), H, 0.22), ...vuelta(4, (c, s) => pieza(new THREE.SphereGeometry(0.014, 10, 8), D, [c * 0.07, 1.16 + s * 0.07, pecho(c * 0.07, 1.16 + s * 0.07, 0.016)])), pieza(new THREE.TorusGeometry(0.05, 0.012, 8, 26), D, [0, 1.16, pecho(0, 1.16, 0.016)]), cinto(D)],
    piernas: pantalon((y) => (y > 0.55 ? O : T), H, 0.3), manga: T, puno: H,
  };
};
const polo = (): Ropa => {
  const B = '#e8f1f8', A = '#7fb6e6', M = '#33507a', R = '#c94f5c';
  return {
    cabeza: [capucha(0.011, (x, y) => (y > 0.185 ? B : x > 0 ? A : R)), ...ojos(B, 0.034, 0.013, 0), ...par(pieza(new THREE.BoxGeometry(0.032, 0.14, 0.036), M, [0.085, 0.265, 0])), ...par(pieza(new THREE.BoxGeometry(0.034, 0.035, 0.038), B, [0.085, 0.335, 0]))],
    ropa: [prenda((x, y) => (y > 1.33 || y < 0.89 ? M : x > 0 ? A : R), 0.007), pieza(new THREE.BoxGeometry(0.012, 0.36, 0.01), B, [0, 1.14, pecho(0, 1.14, 0.012)]), ...par(piel(en(new THREE.TorusGeometry(0.062, 0.022, 10, 24, Math.PI), [0.205, 1.35, 0], [1, 1.2, 1]), M, 0.05)), cinto(B), manto(0.6, 0.12, (x, y) => (y < 0.86 ? B : x > 0 ? A : R))],
    piernas: pantalon((y) => (Math.abs(y - 0.45) < 0.012 ? B : M), B, 0.34), manga: M, puno: B,
  };
};
/** Lino sin teñir, sin cara, con un remiendo de cada uno. */
const nadie = (): Ropa => {
  const L = '#ece5d6', S = '#b9ae98', T = ['#74e0cc', '#ff9d4d', '#ffe066', '#8ff0ea', '#e9b949', '#d08aa4'];
  return {
    cabeza: [capucha(0.012, (x) => (Math.abs(x) < 0.003 ? S : L)), ...ojos('#2a2620', 0.03, 0.004, 0), ...[-2, -1, 0, 1, 2].map((i) => pieza(new THREE.BoxGeometry(0.004, 0.018, 0.005), S, [i * 0.014, 0.05, cara(i * 0.014, 0.05) + 0.013]))],
    ropa: [prenda((x) => (Math.abs(x) < 0.004 ? S : L), 0.009), ...T.map((c, i) => { const x = i % 2 ? 0.062 : -0.062, y = 1.29 - Math.floor(i / 2) * 0.115; return piel(en(new THREE.BoxGeometry(0.075, 0.075, 0.012), [x, y, pecho(x, y, 0.013)], [1, 1, 1], [0, x * 4, (i - 2.5) * 0.12]), c, 0.08); }),
      // Todavía tiene la percha puesta.
      ...par(pieza(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 8), '#8a6240', [0.11, 1.41, -0.03], [1, 1, 1], [0, 0, 1.25])), pieza(new THREE.TorusGeometry(0.035, 0.006, 8, 20, 4.2), '#9aa3ab', [0, 1.5, -0.115], [1, 1, 1], [0, 0, -0.9]), cinto(S), manto(1.05, 0.17, (x) => T[Math.min(5, Math.max(0, Math.floor((x + 0.33) * 9)))]!)],
    piernas: pantalon(L, S, 0.3), manga: L, puno: S,
  };
};
/** La nariz y las manos, del color de la máscara: ninguno muestra la cara. */
export const PIELES: Readonly<Record<Rol | 'nadie', Color>> = { hilo: '#7e2038', coloso: '#b0653f', centella: '#1d1b2a', armazon: '#a9502a', baluarte: '#6d4a2e', iman: '#8d93b4', nadie: '#ece5d6' };
export const PINTAS: Readonly<Record<Rol | 'nadie', () => Ropa>> = { hilo: tijereta, coloso: derrumbe, centella: apagon, armazon: oxido, baluarte: ariete, iman: polo, nadie };
