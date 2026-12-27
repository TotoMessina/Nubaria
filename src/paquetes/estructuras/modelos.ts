import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { punto, lados, tramos } from './vias';
import { bola, pieza, rombo, tallada, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;
const caja = (an: number, al: number, fo: number, color: Color, pos: Tres, giro?: Tres) => pieza(new THREE.BoxGeometry(an, al, fo), color, pos, [1, 1, 1], giro);
const HIERRO = '#5b5f66', MADERA = '#7d5a3a', HUESO = '#d9d2bd';

export const antorcha = (): G => unir(
  caja(0.09, 0.52, 0.09, MADERA, [0, 0.26, 0]),
  caja(0.12, 0.1, 0.12, '#3b2f28', [0, 0.54, 0]),
  pieza(rombo(), '#ff9a3c', [0, 0.68, 0], [0.17, 0.3, 0.17]),
  pieza(rombo(), '#ffe59a', [0, 0.66, 0], [0.1, 0.18, 0.1], [0, 0.8, 0]),
);
export const antorchaChica = (): G => antorcha().scale(0.5, 0.5, 0.5).translate(0, -0.17, 0);

/** Hilos que cruzan la celda y se unen con aros. */
export function telarana(): G {
  const hilos = vuelta(8, (c, s) => tubo([[0, 0.5, 0], [c * 0.3, 0.5 + s * 0.26, c * s * 0.12], [c * 0.52, 0.5 + s * 0.5, c * s * 0.2]], 0.006, 0.7, 4, 3));
  const aros = [0.16, 0.3, 0.44].map((r) => tubo(Array.from({ length: 17 }, (_, i): Tres => { const a = (i / 16) * Math.PI * 2, k = r * (i % 2 ? 0.86 : 1); return [Math.cos(a) * k, 0.5 + Math.sin(a) * k, Math.cos(a) * Math.sin(a) * k * 0.4]; }), 0.005, 1, 32, 3));
  const tela = [...hilos, ...aros].map((g) => pieza(g, '#e8e9ec', [0, 0, 0]));
  return unir(...tela, ...tela.map((g) => g.clone().translate(0, -0.5, 0).rotateY(1.3).translate(0, 0.5, 0)));
}
/** Vías que siguen, doblan, suben y se cruzan: `forma` sale de `formaDe`. */
export const riel = (forma = 0, metal: Color = '#8b8f96', madera: Color = MADERA): G => {
  const altos = lados(forma);
  return unir(...tramos(forma).flatMap(([de, a], n) => {
    const p = punto(altos, de, a, 0), q = punto(altos, de, a, 1), d = q.map((v, i) => v - p[i]!) as Tres, largo = Math.hypot(d[0], d[2]), curva = largo < 0.9;
    // Se arma a lo largo de z, se inclina y se gira.
    const poner = (g: G) => g.rotateX(-Math.atan2(d[1], largo)).rotateY(Math.atan2(d[0], d[2])).translate((p[0] + q[0]) / 2 - 0.5, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 - 0.5);
    const l = Math.hypot(...d) + (curva ? 0.12 : 0), durmientes = curva ? [-0.18, 0.18] : [-0.375, -0.125, 0.125, 0.375].map((z) => z * l);
    return [...durmientes.map((z) => poner(caja(curva ? 0.7 : 0.82, 0.05, 0.12, madera, [0, 0.025 + n * 0.004, z]))), ...[-0.28, 0.28].map((x) => poner(caja(0.06, 0.07, l, metal, [x, 0.085, 0])))];
  }));
};
/** La proa apunta hacia −z. */
export const vagoneta = (cargada = true): G => unir(
  caja(0.72, 0.06, 0.9, HIERRO, [0, 0.22, 0]),
  ...[-1, 1].flatMap((k) => [caja(0.06, 0.44, 0.94, '#6c7178', [k * 0.36, 0.44, 0], [0, 0, -k * 0.12]), caja(0.74, 0.44, 0.06, '#6c7178', [0, 0.44, k * 0.45], [k * 0.12, 0, 0])]),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => pieza(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 10).rotateZ(Math.PI / 2), '#3d4046', [x * 0.3, 0.13, z * 0.28]))),
  ...(cargada ? vuelta(6, (c, s, a, i) => pieza(tallada(new THREE.IcosahedronGeometry(0.14, 1), 0.02), i % 3 === 0 ? '#2c2c33' : i % 3 === 1 ? '#c8957a' : '#77797c', [c * 0.17, 0.55 + (i % 2) * 0.05, s * 0.24], [1, 0.9, 1], [a, i, 0])) : []),
);
export const puntas = (): G => unir(caja(0.94, 0.05, 0.94, '#4b4e54', [0, 0.025, 0]), ...[-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => pieza(new THREE.ConeGeometry(0.065, 0.55, 6), '#a9afb7', [x * 0.3, 0.32, z * 0.3]))));
export const placa = (): G => unir(caja(0.86, 0.03, 0.86, '#6b6d70', [0, 0.015, 0]), caja(0.7, 0.05, 0.7, '#8d8f92', [0, 0.035, 0]));

const barrotes = (color: Color): G[] => [0, Math.PI / 2, Math.PI, -Math.PI / 2].flatMap((a) => [-0.3, -0.1, 0.1, 0.3].map((x) => caja(0.05, 0.9, 0.05, color, [x, 0.5, 0.44]).rotateY(a)));
export const generador = (): G => unir(
  ...[0.04, 0.96].map((y) => caja(0.98, 0.08, 0.98, '#33363c', [0, y, 0])),
  ...[-1, 1].flatMap((x) => [-1, 1].map((z) => caja(0.1, 0.9, 0.1, '#33363c', [x * 0.44, 0.5, z * 0.44]))),
  ...barrotes('#4a4e56'),
  pieza(bola(0.17, 10), '#ff8a4a', [0, 0.5, 0]), pieza(rombo(), '#ffd98a', [0, 0.5, 0], [0.5, 0.62, 0.5]),
);
export const reja = (v = 0): G => {
  const g = unir(...[-0.4, -0.2, 0, 0.2, 0.4].map((x) => caja(0.07, 1, 0.07, HIERRO, [x, 0.5, 0])), ...[0.12, 0.88].map((y) => caja(1, 0.07, 0.09, '#484c52', [0, y, 0])));
  return v ? g.rotateY(Math.PI / 2) : g;
};
export const huesos = (): G => unir(
  pieza(bola(0.13, 10), HUESO, [0.12, 0.12, 0.1], [0.9, 0.9, 1.1]), ...[-1, 1].map((k) => pieza(bola(0.032, 6), '#1c1814', [0.12 + k * 0.05, 0.13, 0.225])),
  ...([[-0.2, 0.04, 0.1, 0.5], [0, 0.05, -0.2, -0.4], [-0.15, 0.09, -0.05, 1.6]] as const).map(([x, y, z, a]) => pieza(new THREE.CapsuleGeometry(0.028, 0.34, 3, 6).rotateZ(Math.PI / 2), HUESO, [x, y, z], [1, 1, 1], [0, a, 0])),
  ...[0, 1, 2].map((k) => pieza(new THREE.TorusGeometry(0.1, 0.013, 4, 9, Math.PI), '#c4bca4', [-0.28 + k * 0.07, 0.01, -0.28])),
);
export const pebetero = (fuego: boolean): G => unir(
  pieza(torno([[0, 0], [0.26, 0], [0.24, 0.08], [0.1, 0.14], [0.09, 0.5], [0.14, 0.56], [0.36, 0.74], [0.38, 0.84], [0.32, 0.84], [0.2, 0.74], [0, 0.72]], 12), '#b08a4a', [0, 0, 0]),
  ...(fuego ? [pieza(rombo(), '#ff9a3c', [0, 1.05, 0], [0.42, 0.7, 0.42]), pieza(rombo(), '#ffe59a', [0.02, 0.98, 0.02], [0.24, 0.45, 0.24], [0, 0.7, 0])] : vuelta(5, (c, s, a) => pieza(tallada(new THREE.IcosahedronGeometry(0.09, 0), 0.01), '#2c2826', [c * 0.13, 0.78, s * 0.13], [1, 1, 1], [a, 0, a]))),
);
export const sarcofago = (): G => unir(
  caja(0.94, 0.5, 0.94, '#c9a45a', [0, 0.25, 0]), caja(1, 0.1, 1, '#e0bd63', [0, 0.55, 0]),
  pieza(bola(0.2, 12), '#e8c65a', [0, 0.66, -0.26], [1, 0.7, 1]), ...[-1, 1].map((k) => caja(0.09, 0.08, 0.34, '#3f6fa8', [k * 0.2, 0.62, -0.22])),
  pieza(bola(0.24, 12), '#d9b04a', [0, 0.62, 0.2], [1, 0.6, 1.3]), ...[-0.1, 0.1, 0.3].map((z) => caja(0.44, 0.03, 0.05, '#3f6fa8', [0, 0.755 - Math.abs(z - 0.15) * 0.2, z + 0.1])),
);
/** Un pergamino a medio abrir, con el camino marcado. */
export const mapa = (): G => unir(
  caja(0.46, 0.02, 0.34, '#e6d3a3', [0, 0, 0]), ...[-1, 1].map((k) => pieza(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 10).rotateX(Math.PI / 2), '#cdb47c', [k * 0.24, 0.02, 0])),
  ...([[-0.14, 0.09], [-0.07, 0.03], [0, 0.04], [0.06, -0.02]] as const).map(([x, z]) => caja(0.035, 0.01, 0.018, '#7d5a3a', [x, 0.015, z], [0, x * 4, 0])),
  ...[-1, 1].map((k) => caja(0.1, 0.012, 0.022, '#c8412f', [0.13, 0.017, -0.07], [0, (k * Math.PI) / 4, 0])),
).rotateX(0.95);
/** Un volante sobre su caño. Girada, queda atravesada y sin color. */
export const valvula = (girada: boolean): G => {
  const c = girada ? '#7d8288' : '#d8432f', rueda = unir(
    pieza(new THREE.TorusGeometry(0.3, 0.045, 8, 24), c, [0, 0, 0]), pieza(bola(0.07, 8), '#c9a24a', [0, 0, 0.03]),
    ...vuelta(4, (_c, _s, a) => caja(0.3, 0.05, 0.04, c, [0.15, 0, 0]).rotateZ(a)),
  ).rotateZ(girada ? 0.78 : 0).rotateX(-0.6).translate(0, 0.72, 0.1);
  return unir(pieza(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 12), '#4b4e54', [0, 0.06, 0]), pieza(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 10), '#5b5f66', [0, 0.36, 0]), pieza(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 10), '#4b4e54', [0, 0.5, 0]), rueda);
};
/** Cabeza de hierro con el filo al rojo. */
export const martillo = (): G => unir(
  pieza(new THREE.CylinderGeometry(0.03, 0.036, 0.72, 8), '#5a3a2a', [0, 0.1, 0]), ...[-0.2, -0.13, -0.06].map((y) => pieza(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 8), '#2f2b2e', [0, y, 0])),
  pieza(tallada(new THREE.BoxGeometry(0.4, 0.2, 0.2, 3, 2, 2), 0.01), '#4a4446', [0, 0.5, 0]),
  ...[-1, 1].map((k) => pieza(tallada(new THREE.BoxGeometry(0.06, 0.25, 0.25, 1, 2, 2), 0.006), '#ff8a2a', [k * 0.21, 0.5, 0])),
  caja(0.09, 0.225, 0.225, '#c9a24a', [0, 0.5, 0]), pieza(rombo(), '#ffd98a', [0, 0.65, 0], [0.09, 0.12, 0.09]),
);
/** Una base de piedra con la gema de quien se venció. */
export const trofeo = (gema: Color, metal: Color): G => unir(
  caja(0.62, 0.12, 0.62, '#54565a', [0, 0.06, 0]), caja(0.46, 0.1, 0.46, '#77797c', [0, 0.17, 0]),
  pieza(torno([[0, 0], [0.16, 0], [0.1, 0.07], [0.06, 0.18], [0.12, 0.28], [0.21, 0.36], [0.23, 0.44], [0, 0.4]], 12), metal, [0, 0.22, 0]),
  pieza(rombo(), gema, [0, 0.82, 0], [0.34, 0.46, 0.34]), ...vuelta(4, (c, s, a) => pieza(rombo(), gema, [c * 0.17, 0.68, s * 0.17], [0.1, 0.16, 0.1], [0, a, 0])),
);
