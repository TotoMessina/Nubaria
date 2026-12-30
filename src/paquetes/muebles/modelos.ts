import * as THREE from 'three';
import { seToma } from '../../render/brazo';
import type { Color } from '../../motor/tipos';
import { en, piel } from '../../render/animales';
import { bola, lamina, pieza, tallada, torno, tubo, unir, vuelta, type Tres } from '../../render/piezas';
import { vidriar } from '../../render/vidrio';

type G = THREE.BufferGeometry;
const MADERA = '#9a6f45', OSCURA = '#6d4a2e', CLARA = '#b98a5a', METAL = '#3d3b3a', LATON = '#b8924a';
const caja = (tam: Tres, color: Color, pos: Tres, giro: Tres = [0, 0, 0]) => pieza(tallada(new THREE.BoxGeometry(...tam), 0.004), color, pos, [1, 1, 1], giro);
const chico = (g: G, k: number, y: number) => g.scale(k, k, k).translate(0, y, 0);
const LADOS = [-1, 1] as const;

/* ---------- Ventana ---------- */
export const ventana = () => unir(
  ...LADOS.flatMap((k) => [caja([0.09, 1, 0.16], OSCURA, [k * 0.455, 0.5, 0]), caja([0.82, 0.09, 0.16], OSCURA, [0, 0.5 + k * 0.455, 0])]),
  caja([0.045, 0.82, 0.07], MADERA, [0, 0.5, 0]), caja([0.82, 0.045, 0.07], MADERA, [0, 0.5, 0]),
  caja([1, 0.04, 0.3], CLARA, [0, 0.02, 0]),
);
/** Casi transparente, con unos reflejos en diagonal. */
export const vidrioVentana = () => vidriar(new THREE.PlaneGeometry(0.82, 0.82, 24, 24).translate(0, 0.5, 0), '#d5e6ee', (x, y) => {
  const d = (x + y * 0.8 + 3) % 0.62;
  return 0.1 + (d < 0.09 ? 0.16 : d > 0.14 && d < 0.17 ? 0.1 : 0);
});
export const ventanaChica = () => chico(unir(ventana(), pieza(new THREE.BoxGeometry(0.82, 0.82, 0.02), '#bcd6e2', [0, 0.5, 0])), 0.32, -0.16);

/* ---------- Faroles ---------- */
const VELA: [number, number][] = [[0, 0], [0.035, 0], [0.035, 0.09], [0.012, 0.1], [0, 0.1]];
/** Farol de metal y vidrio con una vela, apoyado en `y`. Mide unos 0,42. */
const farol = (y: number, z = 0) => [
  pieza(torno([[0, 0], [0.13, 0], [0.14, 0.02], [0.11, 0.045], [0, 0.05]], 6), METAL, [0, y, z]),
  ...vuelta(6, (c, s) => caja([0.014, 0.26, 0.014], METAL, [c * 0.108, y + 0.17, z + s * 0.108])),
  pieza(torno([[0, 0], [0.145, 0], [0.13, 0.025], [0.05, 0.1], [0.03, 0.12], [0, 0.125]], 6), METAL, [0, y + 0.29, z]),
  pieza(new THREE.TorusGeometry(0.035, 0.008, 6, 14), LATON, [0, y + 0.44, z]),
  pieza(torno(VELA, 10), '#efe6cf', [0, y + 0.045, z]),
];
const llama = (x: number, y: number, z: number, r: number, alto: number) =>
  vidriar(torno([[0, 0], [r * 0.7, alto * 0.12], [r, alto * 0.3], [r * 0.55, alto * 0.65], [0, alto]], 9).translate(x, y, z), (_x, q) => (q - y < alto * 0.3 ? '#fff0b0' : q - y < alto * 0.7 ? '#ffc04a' : '#ff8a2a'), 0.95, 1.9);
const brilloFarol = (y: number, z = 0) => unir(
  llama(0, y + 0.14, z, 0.024, 0.1),
  vidriar(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 6, 1, true).translate(0, y + 0.17, z), '#ffcf86', 0.3, 1.1),
);
const COLGADO = 0.3, EN_PARED: Tres = [0, 0.3, -0.24];
export const farolMesa = () => unir(...farol(0));
export const brilloMesa = () => brilloFarol(0);
export const farolColgante = () => unir(
  ...farol(COLGADO),
  ...[0, 1, 2, 3].map((i) => pieza(new THREE.TorusGeometry(0.026, 0.007, 5, 10), METAL, [0, COLGADO + 0.495 + i * 0.042, 0], [0.7, 1, 1], [0, (i % 2) * (Math.PI / 2), 0])),
  pieza(torno([[0, 0], [0.02, 0], [0.07, 0.035], [0, 0.04]], 10), METAL, [0, 0.96, 0]),
);
export const brilloColgante = () => brilloFarol(COLGADO);
export const farolPared = () => unir(
  ...farol(EN_PARED[1], EN_PARED[2]),
  caja([0.12, 0.34, 0.03], METAL, [0, 0.72, -0.485]),
  pieza(tubo([[0, 0.62, -0.47], [0, 0.72, -0.4], [0, 0.84, -0.32], [0, 0.84, -0.24], [0, 0.77, -0.24]], 0.013, 0.8, 14, 6), METAL, [0, 0, 0]),
);
export const brilloPared = () => brilloFarol(EN_PARED[1], EN_PARED[2]);
/** En la mano y en la mochila el vidrio se ve lleno de luz. */
const conLuz = (g: G, y: number, z = 0) => unir(g, pieza(new THREE.CylinderGeometry(0.095, 0.095, 0.23, 6), '#ffd27a', [0, y + 0.17, z]));
export const farolMesaChico = () => seToma('asa', chico(conLuz(farolMesa(), 0), 0.65, -0.14), 0, 0.165, 0);
export const farolColganteChico = () => seToma('asa', chico(conLuz(farolColgante(), COLGADO), 0.45, -0.3), 0, 0.09, 0);
export const farolParedChico = () => chico(conLuz(farolPared(), EN_PARED[1], EN_PARED[2]), 0.5, -0.3).translate(0, 0, 0.14);

/* ---------- Mesa y silla ---------- */
/** La tapa llega a los bordes: varias juntas hacen una mesa larga. */
export const mesa = () => unir(
  ...[-2, -1, 0, 1, 2].map((i) => caja([1, 0.06, 0.196], i % 2 ? MADERA : CLARA, [0, 0.97, i * 0.2])),
  ...LADOS.flatMap((k) => [caja([0.05, 0.1, 0.78], OSCURA, [k * 0.4, 0.89, 0]), caja([0.78, 0.1, 0.05], OSCURA, [0, 0.89, k * 0.4])]),
  ...LADOS.flatMap((x) => LADOS.map((z) => pieza(torno([[0, 0], [0.035, 0], [0.045, 0.05], [0.03, 0.12], [0.045, 0.4], [0.036, 0.62], [0.055, 0.7], [0.055, 0.92], [0, 0.93]], 9), OSCURA, [x * 0.4, 0, z * 0.4]))),
);
export const silla = () => unir(
  ...LADOS.flatMap((x) => [
    caja([0.055, 0.46, 0.055], OSCURA, [x * 0.2, 0.23, 0.2]), caja([0.055, 1.02, 0.055], OSCURA, [x * 0.2, 0.51, -0.21], [-0.05, 0, 0]),
    caja([0.03, 0.03, 0.38], MADERA, [x * 0.2, 0.2, 0]),
  ]),
  ...[-1, 0, 1].map((i) => caja([0.152, 0.045, 0.48], i ? MADERA : CLARA, [i * 0.155, 0.48, 0])),
  caja([0.42, 0.11, 0.035], CLARA, [0, 0.95, -0.235], [-0.05, 0, 0]), caja([0.42, 0.06, 0.03], CLARA, [0, 0.66, -0.22], [-0.05, 0, 0]),
  ...[-1, 0, 1].map((i) => caja([0.035, 0.26, 0.02], MADERA, [i * 0.1, 0.79, -0.225], [-0.05, 0, 0])),
  // Almohadón tejido.
  piel(en(bola(1, 16), [0, 0.525, 0.01], [0.2, 0.04, 0.2]), (x, _y, z) => (Math.sin(x * 55) * Math.sin(z * 55) > 0.35 ? '#d6b06a' : '#8f3f38'), 0.08),
);

/* ---------- Estante ---------- */
const TAPAS: Color[] = ['#7b2f2a', '#2f4f63', '#5b6b35', '#a9803d', '#4a3557', '#8c5a34', '#2d5a4c', '#c9b99a'];
export const estante = () => unir(
  ...LADOS.map((k) => caja([0.06, 1, 0.42], OSCURA, [k * 0.47, 0.5, -0.27])),
  caja([0.9, 1, 0.03], MADERA, [0, 0.5, -0.47]),
  ...[0.03, 0.35, 0.67, 0.975].map((y) => caja([0.92, 0.05, 0.41], CLARA, [0, y, -0.27])),
  ...[0, 1, 2].flatMap((fila) => {
    const y = 0.055 + fila * 0.32, libros: G[] = [];
    let x = -0.42;
    for (let i = 0; x < 0.36; i++) {
      const h = (i * 7 + fila * 5) % 11, ancho = 0.045 + (h % 4) * 0.012, alto = 0.17 + (h % 5) * 0.018, color = TAPAS[(i * 3 + fila * 2) % TAPAS.length]!;
      // Cada tanto queda un hueco, con un libro recostado.
      const cae = h === 9 ? 0.22 : 0;
      libros.push(caja([ancho, alto, 0.24], color, [x + ancho / 2 + cae * 0.12, y + alto / 2, -0.23], [0, 0, cae]));
      if (h % 3 === 0) libros.push(caja([ancho + 0.004, 0.012, 0.244], LATON, [x + ancho / 2 + cae * 0.12, y + alto * 0.75, -0.23], [0, 0, cae]));
      x += ancho + 0.006 + (cae ? 0.07 : 0);
    }
    return libros;
  }),
);

/* ---------- Hogar a leña ---------- */
const PIEDRAS: Color[] = ['#7d7a75', '#6b6864', '#8a857d', '#5f5c59'];
export const hogar = () => {
  const piedra = (x: number, y: number, z: number, a: number, h: number, p: number, i: number) => pieza(tallada(new THREE.BoxGeometry(a, h, p, 2, 2, 2), 0.013), PIEDRAS[(i * 5 + Math.round(y * 9)) % 4]!, [x, y, z]);
  return unir(
    caja([0.98, 0.98, 0.05], '#3a3431', [0, 0.49, -0.47]), caja([1, 0.07, 1], '#57534f', [0, 0.035, 0]),
    ...[0, 1, 2, 3].flatMap((f) => LADOS.flatMap((k) => (f % 2 ? [[-0.23, 0.5], [0.25, 0.44]] : [[-0.3, 0.36], [0.17, 0.56]]).map(([z, p], i) => piedra(k * 0.4, 0.155 + f * 0.17, z!, 0.19, 0.16, p!, f * 3 + i + k)))),
    ...[-0.33, 0, 0.33].map((x, i) => piedra(x, 0.84, 0, 0.32, 0.17, 0.94, i)),
    caja([1, 0.07, 1], OSCURA, [0, 0.965, 0]),
    // Leños cruzados sobre las brasas.
    ...([[-0.05, 0.13, 0.1, 0.1], [0.05, 0.13, -0.08, -0.12], [0, 0.22, 0.02, 0.7]] as const).map(([x, y, z, a]) => pieza(torno([[0, 0], [0.05, 0], [0.056, 0.1], [0.05, 0.42], [0, 0.42]], 9), '#4f3524', [x - 0.21 * Math.cos(a), y, z + 0.21 * Math.sin(a)], [1, 1, 1], [0, a, -Math.PI / 2])),
  );
};
export const fuego = () => unir(
  ...([[0, 0.2, 0.05, 0.1, 0.44], [-0.13, 0.17, 0.08, 0.075, 0.3], [0.13, 0.17, 0, 0.08, 0.34], [0.05, 0.17, 0.17, 0.05, 0.2], [-0.06, 0.18, -0.09, 0.06, 0.32]] as const).map(([x, y, z, r, h]) => llama(x, y, z, r, h)),
  ...vuelta(9, (c, s, _a, i) => vidriar(new THREE.OctahedronGeometry(0.03 + (i % 3) * 0.008).translate(c * 0.17, 0.09, s * 0.17 + 0.03), i % 2 ? '#ff6a24' : '#ff9a3c', 1, 1.5)),
);
export const hogarChico = () => chico(unir(hogar(), pieza(new THREE.ConeGeometry(0.16, 0.42, 8), '#ff9a3c', [0, 0.4, 0.15])), 0.3, -0.15);

/* ---------- Alfombra, cuadro y maceta ---------- */
export const alfombra = () => unir(
  piel(en(new THREE.BoxGeometry(0.96, 0.022, 0.96, 32, 1, 32), [0, 0.012, 0]), (x, _y, z) => {
    const b = Math.max(Math.abs(x), Math.abs(z)), r = Math.abs(x) + Math.abs(z);
    return b > 0.43 ? '#d9c79c' : b > 0.37 ? '#2f4858' : r < 0.12 ? '#d9c79c' : r < 0.22 ? '#2f4858' : r < 0.31 ? '#c99b52' : '#8a3a33';
  }, 0.12),
);
/** Una isla al atardecer, pintada. */
export const cuadro = () => unir(
  ...LADOS.flatMap((k) => [caja([0.05, 0.62, 0.045], LATON, [k * 0.385, 0.55, -0.475]), caja([0.82, 0.05, 0.045], LATON, [0, 0.55 + k * 0.285, -0.475])]),
  piel(en(new THREE.PlaneGeometry(0.74, 0.54, 52, 40), [0, 0.55, -0.482]), (x, y0) => {
    const y = y0 - 0.55, isla = 0.03 - (x - 0.05) ** 2 * 5, abajo = -0.12 + Math.abs(x - 0.05) * 0.7 + Math.sin(x * 40) * 0.012;
    if (Math.hypot(x - 0.13, y - 0.115) < 0.055 || (Math.abs(x - 0.02) < 0.009 && y < 0.1 && y > 0)) return y > 0.06 ? '#4d6236' : '#5a3d28';
    if (y < isla && y > abajo && Math.abs(x - 0.05) < 0.2) return y > isla - 0.035 ? '#6f8440' : '#6d5747';
    if (Math.hypot(x + 0.2, y - 0.07) < 0.05) return '#fbe3a0';
    return y < -0.15 + Math.sin(x * 18) * 0.012 ? '#d8d2d6' : y < -0.02 ? '#e9a071' : y < 0.12 ? '#c98a86' : '#7a86a8';
  }, 0.05),
);
export const maceta = () => unir(
  pieza(torno([[0, 0], [0.13, 0], [0.18, 0.24], [0.205, 0.245], [0.205, 0.3], [0.175, 0.3], [0.165, 0.26], [0, 0.26]], 18), '#a9603d', [0, 0, 0]),
  pieza(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 14), '#3c2c20', [0, 0.262, 0]),
  ...vuelta(11, (_c, _s, a, i) => pieza(lamina(0.3 + (i % 3) * 0.06, 0.1, 0.12 + (i % 2) * 0.1, 0.3).rotateZ(0.65 + (i % 4) * 0.2), i % 2 ? '#4f7038' : '#64863f', [0, 0.27, 0], [1, 1, 1], [0, a * 1.7, 0])),
  ...vuelta(4, (c, s, a, i) => unir(
    pieza(tubo([[0, 0.27, 0], [c * 0.06, 0.45, s * 0.06], [c * 0.11, 0.6 + i * 0.03, s * 0.11]], 0.007, 0.7, 6, 5), '#5a7a3a', [0, 0, 0]),
    ...vuelta(5, (_x, _y, b) => pieza(lamina(0.055, 0.045, -0.02, 0.2, 3), '#c2574a', [c * 0.11, 0.6 + i * 0.03, s * 0.11], [1, 1, 1], [0, a + b, 0.4])),
    pieza(bola(0.014, 6), '#e8c257', [c * 0.11, 0.607 + i * 0.03, s * 0.11]),
  )),
);
export const mesaChica = () => chico(mesa(), 0.28, -0.14);
export const sillaChica = () => chico(silla(), 0.32, -0.16);
export const estanteChico = () => chico(estante(), 0.32, -0.16).translate(0, 0, 0.08);
export const alfombraChica = () => chico(alfombra(), 0.32, 0).rotateX(0.5);
export const cuadroChico = () => chico(cuadro(), 0.42, -0.23).translate(0, 0, 0.2);
export const macetaChica = () => chico(maceta(), 0.45, -0.15);
