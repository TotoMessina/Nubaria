import * as THREE from 'three';
import type { Color } from '../../../motor/tipos';
import { en, paño, piel } from '../../../render/animales';
import { bola, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../../render/piezas';
import { vidriar } from '../../../render/vidrio';

type G = THREE.BufferGeometry;
const LATON = '#d9ae58', BRONCE = '#a9783c', MADERA = '#8a5f3e', CLARA = '#b98f5f', CAL = '#efe6d6', AZUL = '#2f5f8f', NOCHE = '#26304f', PAPEL = '#f0e5ca', PIEDRA = '#c49c87', ROSA = '#ffc4ef', CIELO = '#bfe9ff', ARENA = '#e2b48c';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam, 2, 2, 2), 0.008), color, pos, [1, 1, 1], giro);
const vara = (p: Tres[], r: number, color: Color, punta = 1, tramos = p.length * 3, lados = 7) => pieza(tubo(p, r, punta, tramos, lados), color, [0, 0, 0]);
const patas = (x: number, z: number, alto: number) => [[-x, -z], [x, -z], [-x, z], [x, z]].map(([a, b]) => vara([[a! * 1.1, 0, b! * 1.1], [a!, alto, b!]], 0.04, MADERA));
const aro = (r: number, g: number, color: Color, pos: Tres, giro: Tres = [Math.PI / 2, 0, 0]) => pieza(new THREE.TorusGeometry(r, g, 7, 32), color, pos, [1, 1, 1], giro);
/** Una estrella de puntas largas y cortas, de frente. */
const estrella = (r: number, puntas: number, hondo: number): G => {
  const f = new THREE.Shape();
  for (let i = 0; i < puntas * 2; i++) { const a = (i / (puntas * 2)) * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r * 0.42 : r; if (i) f.lineTo(Math.cos(a) * q, Math.sin(a) * q); else f.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  return new THREE.ExtrudeGeometry(f, { depth: hondo, bevelEnabled: false });
};

/** El caño de un telescopio, apuntando hacia arriba y adelante, con aros de latón. `largo` va del ocular a la boca. */
const cano = (largo: number, r: number, alto: number, giro: number): G[] => {
  const pone = (g: G) => en(g, [0, alto, 0], [1, 1, 1], [giro, 0, 0]);
  return [
    piel(pone(torno([[r * 0.42, -largo * 0.42], [r * 0.45, -largo * 0.2], [r * 0.7, -largo * 0.18], [r * 0.72, largo * 0.1], [r, largo * 0.12], [r, largo * 0.55], [r * 1.12, largo * 0.56], [r * 1.12, largo * 0.6], [r * 0.9, largo * 0.6], [r * 0.9, largo * 0.5]], 28)), AZUL, 0.05),
    ...[-0.19, 0.11, 0.34, 0.56].map((k, i) => pieza(pone(torno([[r * (i ? 1.02 : 0.74), largo * k - r * 0.12], [r * (i ? 1.12 : 0.82), largo * k], [r * (i ? 1.02 : 0.74), largo * k + r * 0.12]], 28)), LATON, [0, 0, 0])),
    pieza(pone(torno([[0, -largo * 0.5], [r * 0.3, -largo * 0.5], [r * 0.36, -largo * 0.42], [0, -largo * 0.41]], 18)), BRONCE, [0, 0, 0]),
    // El buscador, un telescopio chiquito montado encima.
    pieza(en(torno([[r * 0.16, 0], [r * 0.16, largo * 0.34], [r * 0.24, largo * 0.36], [r * 0.24, largo * 0.4]], 14), [0, alto + Math.cos(giro) * 0 + r * 1.25 * Math.sin(giro), -r * 1.25 * Math.cos(giro)], [1, 1, 1], [giro, 0, 0]), LATON, [0, 0, 0]),
  ];
};
const lente = (largo: number, r: number, alto: number, giro: number): G => vidriar(en(new THREE.SphereGeometry(r * 0.9, 20, 8).scale(1, 0.18, 1), [0, alto + Math.cos(giro) * largo * 0.55, Math.sin(giro) * largo * 0.55]).applyMatrix4(new THREE.Matrix4()), CIELO, 0.6, 1.3);
/** El telescopio del observatorio: ocupa toda la sala. */
export const telescopio = (): G => unir(
  pieza(torno([[0, 0], [1.05, 0], [1.05, 0.12], [0.8, 0.18], [0.5, 0.24], [0.34, 0.6], [0.26, 1.3], [0.3, 1.42], [0, 1.44]], 28), PIEDRA, [0, 0, 0]), aro(0.92, 0.035, LATON, [0, 0.16, 0]), aro(0.31, 0.04, LATON, [0, 1.36, 0]),
  ...[-1, 1].map((k) => vara([[k * 0.22, 1.36, 0], [k * 0.5, 1.65, 0], [k * 0.46, 2.15, 0]], 0.08, BRONCE)), ...[-1, 1].map((k) => pieza(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 18), LATON, [k * 0.44, 2.15, 0], [1, 1, 1], [0, 0, Math.PI / 2])),
  ...cano(3.6, 0.36, 2.15, 0.85),
  // La rueda graduada con la que se apunta.
  aro(0.62, 0.03, LATON, [0.58, 2.15, 0], [0, Math.PI / 2, 0]), ...vuelta(12, (c, s) => vara([[0.58, 2.15, 0], [0.58, 2.15 + c * 0.62, s * 0.62]], 0.009, BRONCE, 1, 2, 5)), ...vuelta(24, (c, s) => pieza(bola(0.022, 6), PAPEL, [0.585, 2.15 + c * 0.62, s * 0.62])),
  // El banquito de quien mira.
  ...[[-0.14, -0.1], [0.14, -0.1], [0, 0.14]].map(([x, z]) => vara([[x! * 1.3, 0, -1.28 + z! * 1.3], [x!, 0.42, -1.28 + z!]], 0.022, MADERA)), pieza(new THREE.CylinderGeometry(0.2, 0.18, 0.06, 18), CLARA, [0, 0.45, -1.28]),
);
export const lenteTelescopio = (): G => lente(3.6, 0.36, 2.15, 0.85);
/** Una mira de tres patas para las terrazas. */
export const mira = (): G => unir(...vuelta(3, (c, s) => vara([[c * 0.32, 0, s * 0.32], [c * 0.05, 0.74, s * 0.05]], 0.022, MADERA)), aro(0.15, 0.012, LATON, [0, 0.36, 0]), pieza(bola(0.06, 10), LATON, [0, 0.79, 0]), ...cano(0.86, 0.088, 0.9, 1.15));
export const lenteMira = (): G => lente(0.86, 0.088, 0.9, 1.15);

/** Las esferas del cielo, con sus brazos, sobre una mesa redonda. */
export const planetario = (): G => unir(
  pieza(torno([[0, 0], [0.3, 0], [0.26, 0.06], [0.09, 0.12], [0.08, 0.5], [0.44, 0.58], [0.46, 0.64], [0, 0.64]], 30), MADERA, [0, 0, 0]), pieza(new THREE.CylinderGeometry(0.41, 0.41, 0.012, 30), NOCHE, [0, 0.65, 0]), ...[0.18, 0.28, 0.38].map((r) => aro(r, 0.005, LATON, [0, 0.66, 0])),
  vara([[0, 0.64, 0], [0, 1.0, 0]], 0.018, LATON), pieza(bola(0.085, 16), '#ffd27a', [0, 1.04, 0]),
  ...([[0.18, 0.4, 0.035, '#c98a6a'], [0.28, 2.5, 0.05, '#5fa7a0'], [0.38, 4.3, 0.06, '#8f7fc0']] as const).flatMap(([r, a, g, c], i) => { const x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.84 + i * 0.06; return [vara([[0, 0.8 - i * 0.05, 0], [x, 0.8 - i * 0.05, z], [x, y, z]], 0.007, BRONCE, 1, 6, 5), pieza(bola(g, 14), c, [x, y + g, z])]; }), aro(0.09, 0.008, LATON, [Math.cos(4.3) * 0.38, 1.02, Math.sin(4.3) * 0.38], [1.2, 0.3, 0]),
);
/** Una lámpara con una lente adelante, sobre una columna. */
export const lampara = (): G => unir(
  pieza(torno([[0, 0], [0.3, 0], [0.28, 0.07], [0.13, 0.12], [0.11, 0.42], [0.2, 0.46], [0, 0.47]], 24), CAL, [0, 0, 0]), aro(0.12, 0.014, LATON, [0, 0.24, 0]),
  piel(en(torno([[0, -0.2], [0.13, -0.2], [0.17, -0.08], [0.17, 0.1], [0.12, 0.2], [0.14, 0.24], [0.1, 0.24], [0.1, 0.1]], 24), [0, 0.62, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), LATON, 0.06), pieza(torno([[0.05, 0], [0.05, 0.1], [0.1, 0.12], [0, 0.16]], 14), BRONCE, [0, 0.78, -0.03]),
);
export const luzLampara = (): G => vidriar(new THREE.SphereGeometry(0.115, 16, 10).scale(1, 1, 0.45).translate(0, 0.62, 0.23), ROSA, 0.95, 1.7);
/** Un espejo de dos caras sobre un pie que gira. */
export const espejo = (): G => unir(
  pieza(torno([[0, 0], [0.26, 0], [0.24, 0.06], [0.07, 0.1], [0.055, 0.26], [0, 0.27]], 22), CAL, [0, 0, 0]), aro(0.2, 0.016, LATON, [0, 0.07, 0]),
  pieza(new THREE.TorusGeometry(0.33, 0.034, 9, 40), LATON, [0, 0.62, 0]), ...vuelta(8, (c, s) => pieza(bola(0.03, 8), BRONCE, [c * 0.37, 0.62 + s * 0.37, 0])), pieza(new THREE.CylinderGeometry(0.32, 0.32, 0.012, 36), '#8fa9b8', [0, 0.62, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
);
export const luna = (): G => unir(...[-1, 1].map((k) => vidriar(new THREE.CircleGeometry(0.31, 34).translate(0, 0.62, k * 0.012), (x, y) => (Math.abs(x + y - 0.7) < 0.05 ? '#ffffff' : '#cfeaf5'), 0.75, 1.15)));

/** Farol de lata calada con forma de estrella. */
export const farol = (): G => unir(
  vara([[0, 1.02, 0], [0, 0.72, 0]], 0.01, BRONCE, 1, 3, 5), pieza(new THREE.ConeGeometry(0.1, 0.1, 8), LATON, [0, 0.72, 0]),
  ...vuelta(8, (c, s) => vara([[c * 0.03, 0.69, s * 0.03], [c * 0.19, 0.5, s * 0.19], [c * 0.03, 0.27, s * 0.03]], 0.011, LATON, 1, 7, 5)), aro(0.19, 0.012, LATON, [0, 0.5, 0]), pieza(new THREE.ConeGeometry(0.05, 0.12, 8), LATON, [0, 0.22, 0], [1, 1, 1], [Math.PI, 0, 0]),
);
export const luzFarol = (): G => unir(vidriar(new THREE.OctahedronGeometry(0.17, 1).translate(0, 0.49, 0), (_x, y) => (y > 0.55 ? '#ffc6d8' : y < 0.42 ? '#b9e2ff' : '#ffe6a8'), 0.72, 1.45), vidriar(new THREE.SphereGeometry(0.07, 10, 8).translate(0, 0.49, 0), '#fff3cf', 1, 1.8));

const colgante = (cuerpo: Color, anillo: Color): G => unir(vara([[0, 1.02, 0], [0, 0.74, 0]], 0.009, BRONCE, 1, 3, 5), pieza(bola(0.25, 20), cuerpo, [0, 0.5, 0]), pieza(new THREE.TorusGeometry(0.37, 0.022, 7, 40), anillo, [0, 0.5, 0], [1, 1, 0.5], [1.25, 0.25, 0]), ...vuelta(3, (c, s, _a, i) => pieza(bola(0.045 - i * 0.008, 9), anillo, [c * 0.4, 0.5 + s * 0.12, s * 0.38])));
/** Un astro de vidrio colgado, apagado y prendido. */
export const apagado = (): G => colgante('#5c6474', '#7c7466');
export const astro = (): G => colgante('#e8c37a', LATON);
export const luzAstro = (): G => unir(vidriar(new THREE.SphereGeometry(0.265, 20, 14).translate(0, 0.5, 0), (_x, y) => (y > 0.6 ? '#fff0c0' : y > 0.44 ? '#ffd6a0' : '#ffb9c9'), 0.62, 1.6), ...vuelta(9, (c, s, _a, i) => vidriar(new THREE.OctahedronGeometry(0.02).translate(c * 0.42, 0.34 + (i % 4) * 0.11, s * 0.42), CIELO, 0.9, 1.7)));

/** Paño de noche con una estrella de ocho puntas y tres rayas de bruma. */
export const estandarte = (): G => unir(
  piel(paño(18, 12, (u, v) => { const x = v - 0.5, corte = u > 0.8 ? 1 - Math.abs(((x * 4 + 8.5) % 1) - 0.5) * 0.12 : 1; return [x * 0.74, 0.94 - u * 1.5 * corte, -0.41 + Math.sin(u * 5 + v * 4) * 0.016 + u * 0.03]; }), (x, y) => (y > 0.84 || Math.abs(x) > 0.32 ? LATON : y < -0.1 && Math.floor((y + 1) * 14) % 2 ? '#c98a9a' : NOCHE), 0.05),
  vara([[-0.46, 0.97, -0.4], [0.46, 0.97, -0.4]], 0.026, MADERA), ...[-0.46, 0.46].map((x) => pieza(new THREE.OctahedronGeometry(0.06), LATON, [x, 0.97, -0.4])), pieza(estrella(0.24, 8, 0.02), '#f3dfa6', [0, 0.38, -0.365]),
);
/** Reloj de sol de piedra. */
export const reloj = (): G => unir(
  pieza(torno([[0, 0], [0.4, 0], [0.38, 0.08], [0.17, 0.14], [0.15, 0.56], [0.45, 0.66], [0.47, 0.76], [0, 0.77]], 30), CAL, [0, 0, 0]), aro(0.42, 0.014, LATON, [0, 0.77, 0]), pieza(estrella(0.27, 8, 0.008), AZUL, [0, 0.772, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]),
  ...vuelta(12, (c, s, a, i) => caja([i % 3 ? 0.05 : 0.09, 0.008, 0.016], BRONCE, [c * 0.36, 0.776, s * 0.36], [0, -a, 0])), piel(paño(2, 6, (u, v) => [u * 0.004, 0.775 + v * 0.3 * (1 - u * 0), -0.2 + v * 0.0 + (1 - v) * 0.34]), LATON, 0), vara([[0, 0.775, 0.14], [0, 1.08, -0.2], [0, 0.775, -0.2]], 0.014, LATON, 1, 8, 6),
);
/** Reloj de arena, del tamaño de un chico. */
export const arena = (): G => unir(
  ...[0.04, 0.9].map((y) => pieza(torno([[0, -0.035], [0.27, -0.035], [0.29, 0], [0.27, 0.035], [0, 0.035]], 26), MADERA, [0, y, 0])), ...vuelta(3, (c, s) => vara([[c * 0.24, 0.05, s * 0.24], [c * 0.255, 0.47, s * 0.255], [c * 0.24, 0.89, s * 0.24]], 0.02, LATON)),
  pieza(torno([[0, 0.08], [0.17, 0.08], [0.15, 0.17], [0.05, 0.25], [0, 0.29]], 20), ARENA, [0, 0, 0]), pieza(torno([[0, 0.49], [0.03, 0.51], [0.12, 0.62], [0.14, 0.66], [0, 0.63]], 20), ARENA, [0, 0, 0]), vara([[0, 0.5, 0], [0, 0.27, 0]], 0.006, ARENA, 1, 2, 5),
);
export const vidrioArena = (): G => vidriar(torno([[0.16, 0.075], [0.19, 0.16], [0.16, 0.3], [0.03, 0.46], [0.03, 0.49], [0.16, 0.64], [0.19, 0.78], [0.16, 0.865]], 24), CIELO, 0.3);
/** Horno de soplar vidrio, con una caña y su burbuja. */
export const horno = (): G => unir(
  pieza(torno([[0, 0], [0.45, 0], [0.47, 0.4], [0.4, 0.68], [0.22, 0.86], [0.13, 0.9], [0.12, 1.05], [0, 1.05]], 24), PIEDRA, [0, 0, -0.04]), aro(0.465, 0.02, '#8f5140', [0, 0.36, -0.04]), pieza(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 20), '#3a2620', [0, 0.45, 0.4], [1, 1, 1], [Math.PI / 2 - 0.1, 0, 0]), pieza(new THREE.TorusGeometry(0.18, 0.03, 8, 24), '#8f5140', [0, 0.45, 0.415], [1, 1, 1], [-0.1, 0, 0]),
  vara([[0.36, 0.02, 0.42], [0.42, 1.0, 0.2]], 0.014, BRONCE), caja([0.2, 0.1, 0.16], CLARA, [-0.36, 0.05, 0.36]),
);
export const fuegoHorno = (): G => unir(vidriar(new THREE.SphereGeometry(0.14, 14, 9).scale(1, 1, 0.4).translate(0, 0.45, 0.42), '#ff9a40', 0.9, 1.7), vidriar(new THREE.SphereGeometry(0.1, 14, 10).scale(1, 1.25, 1).translate(0.43, 1.08, 0.17), '#ff9fd0', 0.55, 1.2), ...['#8fe0d0', '#ffd27a'].map((c, i) => vidriar(torno([[0.02, 0], [0.05, 0.01], [0.055, 0.07], [0.02, 0.12], [0.03, 0.15]], 12).translate(-0.4 + i * 0.09, 0.1, 0.36), c as Color, 0.6, 1.1)));
/** Banco de pulir lentes, a pedal. */
export const pulidor = (): G => unir(
  caja([0.96, 0.07, 0.5], CLARA, [0, 0.66, 0]), ...patas(0.4, 0.18, 0.64), aro(0.27, 0.026, MADERA, [0.42, 0.34, 0.24], [0, 0, 0]), ...vuelta(6, (c, s) => vara([[0.42, 0.34, 0.24], [0.42 + c * 0.27, 0.34 + s * 0.27, 0.24]], 0.012, MADERA, 1, 2, 5)), vara([[-0.2, 0.05, 0.26], [0.42, 0.34, 0.24]], 0.012, BRONCE), caja([0.24, 0.03, 0.2], MADERA, [-0.24, 0.04, 0.2]),
  pieza(torno([[0, 0], [0.05, 0], [0.05, 0.12], [0.17, 0.14], [0.17, 0.17], [0, 0.17]], 22), LATON, [0.1, 0.695, 0]), pieza(torno([[0, 0], [0.07, 0], [0.09, 0.05], [0, 0.05]], 14), ARENA, [-0.18, 0.695, 0.1]),
);
export const lentes = (): G => unir(...([[0.1, 0.885, 0, 0.14], [-0.34, 0.72, -0.08, 0.1], [-0.2, 0.72, -0.12, 0.07]] as const).map(([x, y, z, r]) => vidriar(new THREE.SphereGeometry(r, 18, 8).scale(1, 0.22, 1).translate(x, y, z), CIELO, 0.62, 1.2)));
/** Mesa con una carta del cielo y un compás. */
export const carta = (): G => unir(
  caja([0.98, 0.07, 0.7], CLARA, [0, 0.72, 0]), ...patas(0.4, 0.26, 0.7), piel(en(paño(8, 12, (u, v) => [(v - 0.5) * 0.84, Math.sin(v * Math.PI) * -0.01 + (Math.abs(v - 0.5) > 0.44 ? 0.03 : 0), (u - 0.5) * 0.54]), [0, 0.775, 0]), NOCHE, 0.05),
  ...Array.from({ length: 16 }, (_, i) => pieza(bola(0.009 + (i % 3) * 0.004, 6), PAPEL, [Math.sin(i * 2.4) * 0.33 * Math.sqrt(i / 16), 0.775, Math.cos(i * 2.4) * 0.22 * Math.sqrt(i / 16)])), aro(0.19, 0.004, LATON, [0.02, 0.776, 0]), ...[-1, 1].map((k) => vara([[0.26, 1.0, 0.02], [0.26 + k * 0.05, 0.775, 0.02 + k * 0.03]], 0.009, LATON, 0.4, 3, 5)), pieza(bola(0.018, 8), LATON, [0.26, 1.01, 0.02]), pieza(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10), PAPEL, [-0.1, 0.8, -0.29], [1, 1, 1], [0, 0, Math.PI / 2]),
);
/** Un mueble con un cajón abierto, lleno de cartas lacradas. */
export const cartas = (): G => unir(
  caja([0.9, 0.86, 0.44], MADERA, [0, 0.47, -0.18]), caja([0.98, 0.05, 0.52], CLARA, [0, 0.92, -0.17]), ...[0.24, 0.48].map((y) => caja([0.8, 0.2, 0.02], CLARA, [0, y, 0.045])), ...[0.24, 0.48].map((y) => pieza(bola(0.025, 8), LATON, [0, y, 0.07])),
  caja([0.8, 0.03, 0.36], CLARA, [0, 0.64, 0.2]), ...[-1, 1].map((k) => caja([0.03, 0.14, 0.36], CLARA, [k * 0.39, 0.7, 0.2])), caja([0.8, 0.14, 0.03], CLARA, [0, 0.7, 0.38]),
  ...Array.from({ length: 7 }, (_, i) => caja([0.28, 0.17, 0.012], i % 3 ? PAPEL : '#e2d3b2', [-0.2 + (i % 2) * 0.36 + Math.sin(i * 3) * 0.03, 0.75 + (i % 3) * 0.012, 0.08 + i * 0.038], [-0.22, 0, Math.sin(i * 5) * 0.06])), ...[0, 1, 2].map((i) => caja([0.26, 0.012, 0.17], PAPEL, [-0.22 + i * 0.22, 0.955 + (i % 2) * 0.004, -0.14], [0, i * 0.7 - 0.5, 0])), ...[0, 1, 2].map((i) => pieza(new THREE.CylinderGeometry(0.026, 0.028, 0.012, 12), '#a3303c', [-0.22 + i * 0.22, 0.969, -0.14])),
);
/** Una celosía de estrellas, de pared a pared. */
export const celosia = (): G => unir(...[0.03, 0.97].map((y) => caja([1, 0.06, 0.1], CAL, [0, y, 0])), ...[-0.47, 0.47].map((x) => caja([0.06, 0.94, 0.1], CAL, [x, 0.5, 0])), ...[0.27, 0.73].flatMap((y) => [-0.22, 0.22].map((x) => pieza(new THREE.TorusGeometry(0.15, 0.022, 4, 8), CAL, [x, y, 0]))), ...[0.27, 0.73].flatMap((y) => [-0.22, 0.22].flatMap((x) => [0, 1, 2, 3].map((k) => { const a = (k * Math.PI) / 4; return vara([[x - Math.cos(a) * 0.24, y - Math.sin(a) * 0.24, 0], [x + Math.cos(a) * 0.24, y + Math.sin(a) * 0.24, 0]], 0.011, CAL, 1, 1, 4); }))));

export const chico = (f: () => G, k: number, y: number) => (): G => f().translate(0, -y, 0).scale(k, k, k);
