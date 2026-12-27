import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, piel } from '../../render/animales';
import { bola, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import { vidriar } from '../../render/vidrio';

/** Todos miran hacia +z y se apoyan en y = 0. */
type G = THREE.BufferGeometry;
const MADERA = '#9a6f45', OSCURA = '#5a3a26', CAOBA = '#6b3328', LATON = '#c79a4a', MARFIL = '#f3ecdc', NEGRO = '#1d1a1c', MARMOL = '#dcd8d0';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam), 0.004), color, pos, [1, 1, 1], giro);
const LADOS = [-1, 1] as const;

export const piano = (): G => unir(
  caja([0.98, 0.62, 0.34], CAOBA, [0, 0.31, -0.29]), caja([0.98, 0.5, 0.26], CAOBA, [0, 0.86, -0.33]), caja([1, 0.04, 0.34], OSCURA, [0, 1.12, -0.31]),
  ...LADOS.flatMap((k) => [caja([0.05, 0.56, 0.07], OSCURA, [k * 0.45, 0.28, 0.14]), caja([0.05, 0.16, 0.36], CAOBA, [k * 0.465, 0.66, 0.04])]),
  caja([0.9, 0.06, 0.34], CAOBA, [0, 0.58, 0.04]), caja([0.86, 0.025, 0.2], MARFIL, [0, 0.625, 0.08]),
  // Las teclas: una raya fina entre blancas y las negras de a dos y de a tres.
  ...Array.from({ length: 20 }, (_, i) => pieza(new THREE.BoxGeometry(0.003, 0.004, 0.2), '#8d8578', [-0.409 + i * 0.043, 0.638, 0.08])),
  ...Array.from({ length: 20 }, (_, i) => i).filter((i) => ![2, 6].includes(i % 7)).map((i) => pieza(new THREE.BoxGeometry(0.022, 0.022, 0.115), NEGRO, [-0.409 + i * 0.043, 0.645, 0.036])),
  // Atril con la partitura.
  caja([0.42, 0.24, 0.015], OSCURA, [0, 0.85, -0.17], [-0.2, 0, 0]), ...LADOS.map((k) => caja([0.17, 0.2, 0.006], MARFIL, [k * 0.09, 0.865, -0.155], [-0.2, k * -0.06, 0])),
  ...LADOS.flatMap((k) => Array.from({ length: 4 }, (_, i) => pieza(new THREE.BoxGeometry(0.13, 0.004, 0.003), '#5b5660', [k * 0.09, 0.81 + i * 0.036, -0.139 - i * 0.0075], [1, 1, 1], [-0.2, 0, 0]))),
  ...LADOS.map((k) => pieza(torno([[0, 0], [0.04, 0], [0.012, 0.025], [0.012, 0.09], [0.03, 0.1], [0, 0.1]], 12), LATON, [k * 0.38, 1.14, -0.3])),
  ...LADOS.map((k) => pieza(new THREE.CylinderGeometry(0.014, 0.016, 0.1, 10), MARFIL, [k * 0.38, 1.28, -0.3])),
  ...LADOS.map((k) => pieza(new THREE.BoxGeometry(0.04, 0.015, 0.1), LATON, [k * 0.06, 0.04, -0.08])),
);
export const tocadiscos = (): G => unir(
  caja([0.62, 0.52, 0.5], MADERA, [0, 0.32, 0]), caja([0.66, 0.04, 0.54], OSCURA, [0, 0.6, 0]), caja([0.66, 0.05, 0.54], OSCURA, [0, 0.06, 0]),
  ...LADOS.map((k) => caja([0.27, 0.4, 0.02], '#b98a5a', [k * 0.145, 0.33, 0.255])), ...LADOS.map((k) => pieza(bola(0.014), LATON, [k * 0.03, 0.33, 0.272])),
  pieza(new THREE.CylinderGeometry(0.2, 0.2, 0.018, 36), NEGRO, [-0.03, 0.635, 0.02]),
  ...[0.17, 0.14, 0.11].map((x) => pieza(new THREE.TorusGeometry(x, 0.002, 4, 36), '#4a4650', [-0.03, 0.645, 0.02], [1, 1, 1], [Math.PI / 2, 0, 0])), pieza(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 24), '#b5493b', [-0.03, 0.637, 0.02]),
  pieza(tubo([[0.26, 0.62, -0.17], [0.26, 0.69, -0.17], [0.2, 0.69, -0.06], [0.08, 0.655, 0.06]], 0.009, 1, 14, 7), LATON, [0, 0, 0]),
  // La bocina, abierta como una flor.
  pieza(tubo([[0.24, 0.62, -0.2], [0.24, 0.8, -0.22], [0.16, 0.92, -0.2], [0.06, 0.97, -0.1]], 0.02, 1.4, 16, 9), LATON, [0, 0, 0]),
  piel(en(torno([[0.024, 0], [0.034, 0.06], [0.06, 0.13], [0.12, 0.2], [0.21, 0.245], [0.216, 0.24]], 32), [0.06, 0.965, -0.12], [1, 1, 1], [1.15, 0, 0.1]), (x, y, z) => (Math.sin(Math.atan2(x - 0.06, y - 1) * 8) > 0.82 ? '#a87a30' : z > 0.02 ? '#e2b85c' : LATON), 0.05),
);
const RELOJ_Y = 1.5;
export const reloj = (): G => unir(
  caja([0.52, 0.34, 0.36], CAOBA, [0, 0.19, -0.24]), caja([0.56, 0.05, 0.4], OSCURA, [0, 0.025, -0.24]), caja([0.4, 0.86, 0.28], CAOBA, [0, 0.79, -0.26]), caja([0.26, 0.7, 0.01], '#2a1a16', [0, 0.79, -0.117]),
  caja([0.5, 0.48, 0.34], CAOBA, [0, RELOJ_Y - 0.03, -0.25]), caja([0.56, 0.04, 0.4], OSCURA, [0, 1.225, -0.24]), caja([0.56, 0.04, 0.4], OSCURA, [0, 1.73, -0.24]),
  pieza(new THREE.CylinderGeometry(0.19, 0.19, 0.01, 32, 1, false, Math.PI / 2, Math.PI), CAOBA, [0, 1.74, -0.12], [1.2, 1, 0.75], [Math.PI / 2, 0, 0]), pieza(bola(0.035), LATON, [0, 1.92, -0.13]),
  pieza(new THREE.CylinderGeometry(0.185, 0.185, 0.02, 36), MARFIL, [0, RELOJ_Y, -0.075], [1, 1, 1], [Math.PI / 2, 0, 0]), pieza(new THREE.TorusGeometry(0.187, 0.014, 8, 36), LATON, [0, RELOJ_Y, -0.068]),
  ...vuelta(12, (c, s, a, i) => pieza(new THREE.BoxGeometry(0.01, i % 3 ? 0.022 : 0.04, 0.004), NEGRO, [c * 0.152, RELOJ_Y + s * 0.152, -0.063], [1, 1, 1], [0, 0, a - Math.PI / 2])),
  // Siempre las diez y diez, como en la vidriera.
  pieza(new THREE.BoxGeometry(0.014, 0.095, 0.004), NEGRO, [-0.036, RELOJ_Y + 0.026, -0.06], [1, 1, 1], [0, 0, 0.95]), pieza(new THREE.BoxGeometry(0.01, 0.135, 0.004), NEGRO, [0.055, RELOJ_Y + 0.036, -0.058], [1, 1, 1], [0, 0, -1]), pieza(bola(0.013), LATON, [0, RELOJ_Y, -0.058]),
  // Péndulo y pesas.
  pieza(new THREE.CylinderGeometry(0.005, 0.005, 0.5, 6), LATON, [0.02, 0.86, -0.1], [1, 1, 1], [0, 0, 0.07]), pieza(new THREE.CylinderGeometry(0.06, 0.06, 0.014, 24), LATON, [0.037, 0.6, -0.1], [1, 1, 1], [Math.PI / 2, 0, 0]),
  ...LADOS.map((k) => pieza(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 10), LATON, [k * 0.095, 0.95 + k * 0.05, -0.105])),
);
const espejado = (alto: number, ancho: number, y: number, z: number, incl = 0): G => vidriar(new THREE.PlaneGeometry(ancho, alto, 24, 40).rotateX(incl).translate(0, y, z), (x, h) => { const d = (x + h * 0.7 + 3) % 0.7; return d < 0.13 || (d > 0.2 && d < 0.24) ? '#f4fbff' : h > y ? '#a9c6d2' : '#7f9aa8'; }, 0.96);
export const espejo = (): G => unir(
  ...LADOS.flatMap((k) => [caja([0.05, 1.5, 0.05], OSCURA, [k * 0.37, 0.78, 0]), caja([0.05, 0.05, 0.5], OSCURA, [k * 0.37, 0.05, 0]), pieza(bola(0.036), LATON, [k * 0.37, 1.55, 0]), pieza(bola(0.028), LATON, [k * 0.335, 0.95, 0])]),
  caja([0.74, 0.04, 0.04], OSCURA, [0, 0.16, 0]),
  unir(...LADOS.flatMap((k) => [caja([0.05, 1.32, 0.04], LATON, [k * 0.285, 0, 0]), caja([0.62, 0.05, 0.04], LATON, [0, k * 0.66, 0])]), caja([0.54, 1.28, 0.012], '#8fb0bd', [0, 0, -0.004])).rotateX(-0.06).translate(0, 0.95, 0),
);
export const vidrioEspejo = (): G => espejado(1.28, 0.53, 0.95, 0.014, -0.06);
export const ropero = (): G => unir(
  caja([0.94, 1.7, 0.5], MADERA, [0, 0.95, -0.2]), caja([1, 0.07, 0.58], OSCURA, [0, 1.83, -0.2]), caja([0.98, 0.06, 0.54], OSCURA, [0, 0.1, -0.2]),
  ...LADOS.flatMap((k) => LADOS.map((q) => pieza(bola(0.045), OSCURA, [k * 0.42, 0.04, -0.2 + q * 0.2]))),
  ...LADOS.flatMap((k) => [caja([0.44, 1.6, 0.025], '#b98a5a', [k * 0.228, 0.96, 0.06]), caja([0.32, 0.62, 0.02], MADERA, [k * 0.228, 1.34, 0.07]), caja([0.32, 0.62, 0.02], MADERA, [k * 0.228, 0.58, 0.07]), pieza(bola(0.022), LATON, [k * 0.045, 0.96, 0.085])]),
  pieza(torno([[0, 0], [0.09, 0], [0.12, 0.03], [0.07, 0.06], [0, 0.07]], 20), LATON, [0, 1.865, -0.15], [1.4, 1, 0.7]),
);
export const lampara = (): G => unir(
  pieza(torno([[0, 0], [0.19, 0], [0.19, 0.03], [0.06, 0.055], [0.022, 0.09], [0.018, 0.7], [0.034, 0.73], [0.018, 0.76], [0.016, 1.45], [0, 1.45]], 22), LATON, [0, 0, 0]),
  pieza(tubo([[0.09, 1.34, 0], [0.09, 1.16, 0]], 0.003), LATON, [0, 0, 0]), pieza(bola(0.012), LATON, [0.09, 1.15, 0]), pieza(new THREE.TorusGeometry(0.25, 0.008, 6, 32), LATON, [0, 1.36, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
);
export const brilloLampara = (): G => unir(
  vidriar(new THREE.CylinderGeometry(0.13, 0.25, 0.32, 28, 6, true).translate(0, 1.52, 0), (_x, y) => (y < 1.39 || y > 1.66 ? '#c98a4a' : '#ffdf9a'), 0.92, 1.15), vidriar(new THREE.SphereGeometry(0.05, 12, 9).translate(0, 1.5, 0), '#fff4cf', 1, 1.8),
);
/** Cuelga del techo: llega hasta y = 1. */
export const arana = (): G => unir(
  pieza(new THREE.CylinderGeometry(0.09, 0.05, 0.04, 16), LATON, [0, 0.98, 0]), pieza(new THREE.CylinderGeometry(0.009, 0.009, 0.42, 8), LATON, [0, 0.77, 0]),
  pieza(torno([[0, 0.24], [0.03, 0.26], [0.055, 0.33], [0.025, 0.4], [0.05, 0.46], [0.02, 0.56], [0, 0.58]], 18), LATON, [0, 0, 0]), pieza(bola(0.03), '#bfe0ea', [0, 0.2, 0]),
  ...vuelta(6, (c, s) => unir(
    pieza(tubo([[c * 0.03, 0.42, s * 0.03], [c * 0.18, 0.28, s * 0.18], [c * 0.34, 0.32, s * 0.34], [c * 0.37, 0.42, s * 0.37]], 0.011, 1, 14, 7), LATON, [0, 0, 0]),
    pieza(torno([[0, 0], [0.045, 0.01], [0.05, 0.022], [0, 0.018]], 14), LATON, [c * 0.37, 0.42, s * 0.37]), pieza(new THREE.CylinderGeometry(0.014, 0.016, 0.1, 10), MARFIL, [c * 0.37, 0.485, s * 0.37]),
    ...[0.14, 0.24, 0.34].map((q, i) => pieza(new THREE.OctahedronGeometry(0.02), '#cfeaf2', [c * q, 0.24 - Number(i === 1) * 0.03 + i * 0.02, s * q], [0.8, 1.5, 0.8])),
  )),
);
export const brilloArana = (): G => unir(...vuelta(6, (c, s) => vidriar(torno([[0, 0], [0.016, 0.014], [0.021, 0.03], [0.011, 0.065], [0, 0.095]], 9).translate(c * 0.37, 0.535, s * 0.37), (_x, y) => (y < 0.565 ? '#fff0b0' : y < 0.6 ? '#ffc04a' : '#ff8a2a'), 0.95, 1.9)));
export const globo = (): G => unir(
  pieza(torno([[0, 0], [0.2, 0], [0.18, 0.035], [0.05, 0.08], [0.04, 0.4], [0.075, 0.44], [0, 0.46]], 20), OSCURA, [0, 0, 0]),
  pieza(new THREE.TorusGeometry(0.29, 0.012, 8, 40), LATON, [0, 0.76, 0]), pieza(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 8), LATON, [0, 0.76, 0], [1, 1, 1], [0, 0, 0.4]),
  // Nubaria: islas verdes en un mar de nubes.
  piel(en(new THREE.SphereGeometry(0.255, 48, 34), [0, 0.76, 0], [1, 1, 1], [0, 0, 0.4]), (x, y, z) => { const k = Math.sin(x * 23 + 1) * Math.sin(y * 21 + 2) + Math.sin(z * 25 - x * 14) * 0.7 + Math.sin(y * 34 + z * 11) * 0.35; return k > 0.72 ? '#5f9150' : k > 0.6 ? '#c9b27c' : k < -0.8 ? '#eef4f5' : '#6fa9c4'; }, 0.05),
);
export const busto = (): G => unir(
  caja([0.5, 0.06, 0.5], '#b9b4ab', [0, 0.03, 0]), caja([0.38, 0.66, 0.38], MARMOL, [0, 0.38, 0]), caja([0.48, 0.05, 0.48], '#c9c4bb', [0, 0.735, 0]), caja([0.24, 0.09, 0.01], LATON, [0, 0.5, 0.195]), pieza(torno([[0, 0], [0.12, 0], [0.09, 0.03], [0.06, 0.07], [0, 0.08]], 22), MARMOL, [0, 0.76, 0]),
  // Hombros, cuello y cabeza con una corona de laureles.
  piel(en(new THREE.SphereGeometry(0.5, 26, 14), [0, 0.92, 0], [0.5, 0.24, 0.28]), MARMOL, 0.04), piel(en(new THREE.CylinderGeometry(0.055, 0.075, 0.16, 18), [0, 1.06, 0.004]), MARMOL, 0.04),
  piel(en(new THREE.SphereGeometry(0.5, 26, 19), [0, 1.24, 0.012], [0.2, 0.28, 0.235]), MARMOL, 0.04), piel(en(new THREE.SphereGeometry(0.5, 30, 22), [0, 1.285, -0.018], [0.218, 0.225, 0.235]), (x, y, z) => (Math.sin(Math.atan2(x, z) * 19 + y * 60) > 0.4 ? '#c5c0b6' : MARMOL), 0.05),
  pieza(new THREE.ConeGeometry(0.018, 0.06, 6), MARMOL, [0, 1.225, 0.133], [1, 1, 0.9], [-0.25, 0, 0]), ...LADOS.flatMap((k) => [pieza(bola(0.015), '#c5c0b6', [k * 0.036, 1.262, 0.112]), pieza(bola(0.02), MARMOL, [k * 0.1, 1.235, 0.01], [0.5, 1.2, 0.8])]), pieza(new THREE.BoxGeometry(0.05, 0.008, 0.01), '#b3aea4', [0, 1.172, 0.112]),
  ...LADOS.flatMap((k) => Array.from({ length: 7 }, (_, i) => { const a = 0.35 + i * 0.36; return pieza(bola(0.022, 7), LATON, [k * Math.sin(a) * 0.113, 1.315 + Math.sin(i * 2) * 0.004, Math.cos(a) * 0.12 - 0.008], [0.45, 0.9, 1.2], [0, k * a, 0.4 * k]); })),
);

const chico = (g: G, k: number, y: number) => g.scale(k, k, k).translate(0, y, 0);
const luna = (alto: number, ancho: number, y: number, z: number) => pieza(new THREE.PlaneGeometry(ancho, alto), '#b5d0da', [0, y, z]);
export const chicos = {
  piano: () => chico(piano(), 0.3, -0.18), tocadiscos: () => chico(tocadiscos(), 0.34, -0.18), reloj: () => chico(reloj(), 0.22, -0.2), ropero: () => chico(ropero(), 0.22, -0.2), globo: () => chico(globo(), 0.34, -0.18), busto: () => chico(busto(), 0.28, -0.2),
  espejo: () => chico(unir(espejo(), luna(1.26, 0.52, 0.95, 0.03)), 0.24, -0.2),
  lampara: () => chico(unir(lampara(), pieza(new THREE.CylinderGeometry(0.13, 0.25, 0.32, 20), '#ffdf9a', [0, 1.52, 0])), 0.24, -0.2),
  arana: () => chico(unir(arana(), ...vuelta(6, (c, s) => pieza(new THREE.ConeGeometry(0.02, 0.09, 7), '#ffb84a', [c * 0.37, 0.58, s * 0.37]))), 0.36, -0.2),
};
