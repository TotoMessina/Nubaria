import * as THREE from 'three';
import type { Color } from '../../../motor/tipos';
import { en, miembro, paño, piel } from '../../../render/animales';
import { bola, cristal, lamina, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { vidriar } from '../../../render/vidrio';

type G = THREE.BufferGeometry;
const OSCURA = '#4b3526', MADERA = '#6b4c33', CLARA = '#94704a', PIEDRA = '#7d8a98', HIERRO = '#3f444b', ORO = '#c99a45', AZUL = '#2f4f7a', LANA = '#e4ddcf', HIELO = '#a9d2ea';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.006), color, pos, [1, 1, 1], giro);
const palo = (a: Tres, b: Tres, r: number, color: Color) => pieza(tubo([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, 1, 3, 7), color, [0, 0, 0]);
export const chico = (f: () => G, k: number, y: number) => (): G => f().translate(0, -y, 0).scale(k, k, k);

/** Dos vigas talladas que se cruzan en la punta del techo, terminadas en cabezas de ave. */
export const remate = (): G => unir(...[-1, 1].flatMap((k) => [
  palo([k * -0.45, -1.0, 0], [k * 0.42, 0.55, 0], 0.07, OSCURA), pieza(tubo([[k * 0.42, 0.55, 0], [k * 0.6, 0.85, 0], [k * 0.5, 1.08, 0], [k * 0.3, 1.06, 0]], 0.075, 0.55), MADERA, [0, 0, 0]),
  pieza(new THREE.ConeGeometry(0.05, 0.2, 6), ORO, [k * 0.2, 1.02, 0], [1, 1, 1], [0, 0, k * 1.8]), pieza(bola(0.022, 6), '#e8c46a', [k * 0.38, 1.1, 0.06]),
]), caja([0.2, 0.2, 0.2], MADERA, [0, -0.1, 0], [0, 0, Math.PI / 4]));

/** La llama de la ciudad: cuatro lenguas alrededor de un copo. */
const emblema = (z: number, k = 1): G[] => [
  ...[0, 1, 2].map((i) => pieza(new THREE.CapsuleGeometry(0.012 * k, 0.24 * k, 2, 6), HIELO, [0, -0.02, z], [1, 1, 0.5], [0, 0, (i * Math.PI) / 3])),
  ...[[-0.09, 0.14, 0.07], [0, 0.22, 0.1], [0.09, 0.14, 0.07]].map(([x, y, r], i) => pieza(new THREE.ConeGeometry(r! * k, r! * 3 * k, 8), i === 1 ? '#f2b04c' : '#e0813a', [x! * k, y! * k + 0.06, z], [1, 1, 0.25])),
];
/** Paño largo colgado de la pared. */
export const estandarte = (): G => unir(
  piel(paño(16, 10, (u, v) => [(v - 0.5) * 0.72, 0.95 - u * (1.7 - Math.abs(v - 0.5) * 0.45), -0.4 + Math.sin(u * 5 + v * 4) * 0.018 + u * 0.03]), (x, y) => (Math.abs(x) > 0.3 || y > 0.86 ? '#d8b25a' : AZUL), 0.06),
  palo([-0.42, 0.97, -0.4], [0.42, 0.97, -0.4], 0.025, OSCURA), ...[-0.42, 0.42].map((x) => pieza(bola(0.04, 8), ORO, [x, 0.97, -0.4])),
  ...emblema(-0.35).map((g) => g.translate(0, 0.25, 0)),
);

/** Piedra parada, con renglones grabados. */
export const runa = (): G => unir(
  pieza(tallada(torno([[0, 0], [0.4, 0], [0.42, 0.2], [0.34, 0.9], [0.26, 1.35], [0.12, 1.62], [0, 1.66]], 9), 0.035), PIEDRA, [0, 0, 0], [1, 1, 0.55]),
  pieza(tubo(Array.from({ length: 13 }, (_, i): Tres => { const a = (i / 12) * Math.PI * 1.7 + 0.45; return [Math.sin(a) * 0.23, 0.92 - Math.cos(a) * 0.38, 0.2 - Math.abs(Math.cos(a)) * 0.015]; }), 0.018, 1, 26, 5), '#d9e8f2', [0, 0, 0]),
  ...[0.7, 0.88, 1.06].flatMap((y, f) => [-0.12, -0.04, 0.04, 0.12].map((x, i) => pieza(new THREE.CapsuleGeometry(0.009, 0.06 + ((i + f) % 3) * 0.012, 2, 5), '#bfe0f5', [x, y, 0.212 - (y - 0.7) * 0.06], [1, 1, 0.6], [0, 0, ((i * 5 + f * 3) % 4) * 0.4 - 0.6]))),
  ...vuelta(5, (c, s, a) => pieza(new THREE.DodecahedronGeometry(0.1), '#5f6b77', [c * 0.42, 0.05, s * 0.3], [1, 0.7, 1], [a, a, 0])),
);

/** Copa de piedra y hierro donde arde el fuego de la ciudad. */
export const copa = (): G => unir(
  pieza(torno([[0, 0], [0.5, 0], [0.5, 0.1], [0.34, 0.18], [0.24, 0.34], [0.28, 0.46], [0.5, 0.62], [0.62, 0.84], [0.56, 0.86], [0.42, 0.68], [0, 0.6]], 20), PIEDRA, [0, 0, 0]),
  pieza(new THREE.TorusGeometry(0.6, 0.035, 8, 28), HIERRO, [0, 0.83, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
  ...vuelta(8, (c, s, a) => pieza(new THREE.ConeGeometry(0.05, 0.22, 6), ORO, [c * 0.62, 0.95, s * 0.62], [1, 1, 1], [s * 0.35, a, -c * 0.35])),
  ...vuelta(5, (c, s, a) => pieza(new THREE.CylinderGeometry(0.055, 0.065, 0.6, 7), '#3b2a20', [c * 0.16, 0.84, s * 0.16], [1, 1, 1], [-s * 0.8, a, c * 0.8])),
);
const lengua = (x: number, z: number, r: number, alto: number, y: number) => vidriar(torno([[0, 0], [r, alto * 0.16], [r * 0.82, alto * 0.42], [r * 0.34, alto * 0.75], [0, alto]], 12).translate(x, y, z), (_x, h) => (h < y + alto * 0.3 ? '#fff0b8' : h < y + alto * 0.62 ? '#ffb347' : '#ff6a24'), (_x, h) => 0.85 - 0.6 * ((h - y) / alto), 1.5);
export const llamas = (): G => unir(lengua(0, 0, 0.3, 1.7, 0.78), lengua(0, 0, 0.17, 1.05, 0.82), ...vuelta(5, (c, s, _a, i) => lengua(c * 0.26, s * 0.26, 0.13, 0.75 + (i % 3) * 0.18, 0.76)), ...vuelta(7, (c, s, _a, i) => vidriar(new THREE.OctahedronGeometry(0.03).translate(c * 0.3, 1.6 + (i % 4) * 0.24, s * 0.3), '#ffc06a', 0.9, 1.6)));
/** Una brasa del mismo fuego, en un cuenco. */
export const brasa = (): G => unir(pieza(torno([[0, 0], [0.2, 0], [0.16, 0.06], [0.3, 0.2], [0.33, 0.32], [0.27, 0.32], [0, 0.2]], 18), PIEDRA, [0, 0, 0]), pieza(new THREE.TorusGeometry(0.31, 0.02, 6, 22), ORO, [0, 0.32, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), ...vuelta(6, (c, s, a) => pieza(new THREE.DodecahedronGeometry(0.075), '#ff8a3a', [c * 0.14, 0.26, s * 0.14], [1, 1, 1], [a, 0, a])));
export const llamita = (): G => unir(lengua(0, 0, 0.13, 0.62, 0.26), ...vuelta(3, (c, s) => lengua(c * 0.1, s * 0.1, 0.06, 0.34, 0.26)));
export const brasaChica = (): G => unir(brasa(), pieza(new THREE.ConeGeometry(0.11, 0.45, 9), '#ffb347', [0, 0.52, 0])).translate(0, -0.35, 0).scale(0.42, 0.42, 0.42);

/** Fuego largo, para el medio del salón: seguidos hacen uno solo. */
export const fogon = (): G => unir(
  ...[-0.42, 0.42].flatMap((x) => [-0.33, 0, 0.33].map((z, i) => pieza(tallada(new THREE.BoxGeometry(0.17, 0.26, 0.32, 2, 2, 2), 0.02), i % 2 ? '#66717d' : PIEDRA, [x, 0.13, z]))), caja([0.7, 0.05, 1], '#2f2a28', [0, 0.03, 0]),
  ...[[-0.12, 0.2], [0.13, -0.15], [0, 0.02]].map(([x, z], i) => pieza(new THREE.CylinderGeometry(0.06, 0.07, 0.62, 8), '#3b2a20', [x!, 0.12 + (i === 2 ? 0.1 : 0), z!], [1, 1, 1], [Math.PI / 2, 0, i * 0.5 - 0.3])),
);
export const llamasLargas = (): G => unir(...[[0, -0.3, 0.12, 0.62], [0.1, 0, 0.13, 0.78], [-0.1, 0.15, 0.1, 0.55], [0.04, 0.36, 0.11, 0.66], [-0.12, -0.12, 0.08, 0.42]].map(([x, z, r, a]) => lengua(x!, z!, r!, a!, 0.12)));

export const yunque = (): G => unir(
  pieza(torno([[0, 0], [0.3, 0], [0.3, 0.38], [0.27, 0.42], [0, 0.42]], 11), MADERA, [0, 0, 0]), ...[0.08, 0.33].map((y) => pieza(new THREE.TorusGeometry(0.3, 0.016, 6, 20), HIERRO, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])),
  caja([0.22, 0.1, 0.3], HIERRO, [0, 0.46, 0]), caja([0.13, 0.14, 0.2], '#555b63', [0, 0.57, 0]), caja([0.22, 0.13, 0.5], '#6c737c', [0, 0.69, -0.02]), pieza(new THREE.ConeGeometry(0.1, 0.34, 10), '#6c737c', [0, 0.7, 0.39], [1, 1, 0.85], [Math.PI / 2, 0, 0]),
  palo([0.05, 0.77, -0.2], [-0.32, 0.8, 0.02], 0.02, CLARA), caja([0.1, 0.1, 0.18], '#4a5058', [0.05, 0.81, -0.2], [0, 0.55, 0]),
);
export const telar = (): G => unir(
  ...[-0.42, 0.42].flatMap((x) => [caja([0.07, 1.5, 0.09], OSCURA, [x, 0.75, -0.2], [0.06, 0, 0]), caja([0.07, 0.07, 0.6], OSCURA, [x, 0.06, -0.05])]), ...[1.42, 0.4].map((y) => palo([-0.48, y, -0.18], [0.48, y, -0.18], 0.04, MADERA)),
  ...Array.from({ length: 15 }, (_, i) => palo([-0.35 + i * 0.05, 1.4, -0.16], [-0.35 + i * 0.05, 0.42, -0.14], 0.005, LANA)),
  piel(paño(14, 14, (u, v) => [(v - 0.5) * 0.74, 0.42 + u * 0.55, -0.13]), (x, y) => { const f = Math.floor((y - 0.42) * 22); return f % 4 === 0 ? ORO : (f + Math.floor((x + 1) * 13)) % 3 ? AZUL : LANA; }, 0.05), caja([0.7, 0.035, 0.05], CLARA, [0, 1.0, -0.11]),
  ...[[0.22, '#a8452f'], [0, LANA], [-0.22, AZUL]].map(([x, c]) => pieza(bola(0.08, 9), c as Color, [x as number, 0.08, 0.28])),
);
export const secadero = (): G => unir(
  ...[-0.42, 0.42].flatMap((x) => [palo([x, 0, -0.28], [x, 1.35, 0], 0.03, MADERA), palo([x, 0, 0.28], [x, 1.35, 0], 0.03, MADERA)]), ...[1.3, 0.85].map((y) => palo([-0.48, y, 0], [0.48, y, 0], 0.022, CLARA)),
  ...[1.28, 0.83].flatMap((y, f) => [-0.3, -0.1, 0.1, 0.3].map((x, i) => piel(en(miembro([[0, 0, 0, 0.012], [0, -0.06, 0, 0.022], [0, -0.17, 0, 0.045], [0, -0.28, 0, 0.03], [0, -0.33, 0, 0.012]], 8), [x, y, 0.01], [1, 1, 0.55], [0, i * 0.4 + f, 0]), (_x, h) => (h > -0.04 ? '#b0704a' : '#c98d5e'), 0.12))),
);
export const trono = (): G => unir(
  caja([0.9, 0.42, 0.7], OSCURA, [0, 0.21, -0.05]), caja([0.92, 0.08, 0.74], MADERA, [0, 0.46, -0.05]), caja([0.9, 1.35, 0.12], OSCURA, [0, 0.95, -0.38]), ...[-0.42, 0.42].flatMap((x) => [caja([0.12, 0.3, 0.66], MADERA, [x, 0.64, -0.05]), pieza(bola(0.075, 9), ORO, [x, 0.8, 0.27]), palo([x, 0.4, -0.38], [x, 1.85, -0.38], 0.06, MADERA), pieza(new THREE.ConeGeometry(0.075, 0.2, 8), ORO, [x, 1.95, -0.38])]),
  piel(paño(12, 10, (u, v) => [(v - 0.5) * 0.7 * (1 - Math.max(0, u - 0.8)), u < 0.5 ? 1.45 - u * 1.86 : 0.52, u < 0.5 ? -0.3 : -0.3 + (u - 0.5) * 1.25]), (x) => (Math.abs(x) > 0.28 ? '#cfc4b2' : '#e9e1d2'), 0.16), ...emblema(-0.3, 0.9).map((g) => g.translate(0, 1.42, 0)),
);
export const campana = (): G => unir(
  palo([-0.5, 0.95, 0], [0.5, 0.95, 0], 0.06, OSCURA), pieza(torno([[0, 0.78], [0.1, 0.78], [0.16, 0.7], [0.2, 0.42], [0.27, 0.18], [0.34, 0.08], [0.31, 0.06], [0.22, 0.2], [0.14, 0.62], [0, 0.68]], 24), '#a87f3c', [0, 0, 0]),
  ...[0.16, 0.46].map((y, i) => pieza(new THREE.TorusGeometry(i ? 0.2 : 0.29, 0.012, 6, 26), ORO, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0])), palo([0, 0.65, 0], [0, 0.1, 0], 0.014, HIERRO), pieza(bola(0.055, 9), HIERRO, [0, 0.06, 0]), pieza(new THREE.TorusGeometry(0.07, 0.022, 6, 14), HIERRO, [0, 0.85, 0]),
);
export const reja = (): G => unir(...[-0.4, -0.2, 0, 0.2, 0.4].map((x) => palo([x, 0, 0], [x, 1, 0], 0.028, HIERRO)), ...[0.15, 0.85].map((y) => caja([1, 0.07, 0.05], '#555b63', [0, y, 0])), caja([0.16, 0.2, 0.08], ORO, [0.1, 0.5, 0.03]));
/** Lente de un faro, partida, sobre un pie de piedra. */
export const lente = (): G => unir(
  pieza(torno([[0, 0], [0.4, 0], [0.36, 0.12], [0.24, 0.2], [0.22, 0.6], [0.34, 0.7], [0.36, 0.78], [0, 0.78]], 10), PIEDRA, [0, 0, 0]), ...[0.98, 1.16, 1.34, 1.52].map((y, i) => pieza(new THREE.TorusGeometry(0.3 - Math.abs(i - 1.5) * 0.05, 0.035, 8, 26, i === 2 ? 4.6 : 5.6), i % 2 ? '#ffd9a0' : HIELO, [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, i * 0.8])),
  ...vuelta(4, (c, s) => palo([c * 0.33, 0.78, s * 0.33], [c * 0.26, 1.66, s * 0.26], 0.018, ORO)), ...[[0.34, 0.2], [-0.3, 0.32], [0.1, -0.42]].map(([x, z], i) => pieza(cristal(), HIELO, [x!, 0.02, z!], [0.12, 0.26, 0.12], [0.9, i, 0.4])),
);
export const luzLente = (): G => unir(vidriar(new THREE.SphereGeometry(0.17, 14, 10).translate(0, 1.24, 0), '#ffd58a', 0.75, 1.6), vidriar(new THREE.SphereGeometry(0.3, 14, 10).translate(0, 1.24, 0), '#ffb45a', 0.18, 1.3));
export const atril = (): G => unir(
  pieza(torno([[0, 0], [0.26, 0], [0.22, 0.06], [0.05, 0.12], [0.045, 0.9], [0, 0.9]], 12), OSCURA, [0, 0, 0]), caja([0.62, 0.04, 0.42], MADERA, [0, 0.98, 0], [0.45, 0, 0]),
  ...[-1, 1].map((k) => piel(en(paño(4, 8, (u, v) => [k * v * 0.27, Math.sin(v * Math.PI) * 0.045, (u - 0.5) * 0.34]), [0, 1.02, 0.01], [1, 1, 1], [0.45, 0, 0]), (x, _y, z) => (Math.abs(x) > 0.05 && Math.abs(x) < 0.23 && Math.sin(z * 150) > 0.5 ? '#8a7a62' : '#efe6d2'), 0.03)), pieza(lamina(0.3, 0.07, 0.03, 0.2, 7), LANA, [0.2, 1.06, -0.1], [1, 1, 1], [0, 0.4, 0.9]),
);
/** Piel de oso extendida, para el piso. */
export const piso = (): G => piel(paño(22, 22, (u, v) => { const a = v * Math.PI * 2, r = u * (0.4 + 0.08 * Math.cos(a * 4 + 0.6) + 0.02 * Math.sin(a * 23)); return [Math.cos(a) * r * 1.12, 0.03 * (1 - u) + 0.012, Math.sin(a) * r]; }), (x, _y, z) => (Math.hypot(x, z) > 0.33 ? '#b9ab94' : '#d9cdb8'), 0.2);
