import * as THREE from 'three';
import { miembro, en, esfera, lomo, paño, piel } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { como, completar, type Materia } from '../../render/materias';
import type { Color } from '../../motor/tipos';
import { bola, pieza, torno, tubo, unir, type Tres } from '../../render/piezas';

type G = THREE.BufferGeometry;

/** Dónde va una mano, en metros desde los pies: x positiva es su izquierda, z es adelante. */
export interface Mano {
  en: Tres;
  /** Si agarra algo, hacia dónde apunta lo que agarra. */
  eje?: Tres;
  /** Si no, hacia dónde mira la palma. Sin decir nada, hacia adentro. */
  palma?: Tres;
}
/** Cómo se para una herramienta: hacia dónde va su eje (+y del modelo) y su frente (+z). */
export interface Rumbo { eje: Tres; frente: Tres }
/** Un instante de un gesto. */
export interface Cuadro {
  der: Mano;
  izq: Mano;
  /** Lo de la mano derecha y lo de la izquierda. */
  util?: Rumbo;
  otro?: Rumbo;
  /** Dónde está lo que no va en ninguna mano. */
  suelto?: Tres;
  /** Cuánto se inclina, gira y se ladea el tronco. */
  torso?: Tres;
  /** Hacia dónde mira: abajo es positivo; el costado, hacia su izquierda. */
  mira?: readonly [abajo: number, costado: number];
  /** Metros que se levanta del suelo. */
  salta?: number;
}
export interface Gesto {
  util?: () => G;
  otro?: () => G;
  suelto?: () => G;
  /** Se hace contra algo apoyado en el piso: el tronco se mueve, pero eso y las manos se quedan en su lugar. */
  piso?: () => G;
  /** Necesita lugar adelante. */
  largo?: true;
  cuadro(s: number): Cuadro;
}

const { sin, cos, PI } = Math;
export const suave = (u: number): number => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
export const entre = (a: number, b: number, k: number): number => a + (b - a) * k;
export const va = (a: Tres, b: Tres, k: number): Tres => [entre(a[0], b[0], k), entre(a[1], b[1], k), entre(a[2], b[2], k)];
export const vuelta = (s: number, dura: number): number => (s / dura) % 1;
/** Sube despacio, cae de golpe y rebota: 0 es apoyado y 1 arriba del todo. */
export const golpe = (u: number): number => (u < 0.55 ? suave(u / 0.55) : u < 0.62 ? 1 : u < 0.72 ? 1 - ((u - 0.62) / 0.1) ** 2 : u < 0.86 ? 0.13 * sin(((u - 0.72) / 0.14) * PI) : 0);
/** Un punto más adelante sobre un palo: donde va la otra mano. */
const sobre = (p: Tres, [x, y, z]: Tres, lejos: number): Tres => { const l = Math.hypot(x, y, z); return [p[0] + (x / l) * lejos, p[1] + (y / l) * lejos, p[2] + (z / l) * lejos]; };

/* ---- Lo que llevan en las manos. Se agarran del origen; el eje va hacia +y y el frente hacia +z. ---- */
export const PALO = como('mate', '#8a6238'), OSCURA = como('mate', '#5d3f26'), HIERRO = como('hierro', '#6f747b'), FILO = como('metal', '#aeb4ba'), BRONCE = como('metal', '#b98a3e'), PAPEL = '#efe4c8', LINO = '#d9cdb4', BARRO = '#a5603c';
export const palo = (de: number, a: number, r = 0.012, tono = PALO): G => piel(miembro([[0, de, 0, r * 0.95], [0, (de + a) / 2, 0, r], [0, a, 0, r * 0.95]], 8, 6), tono, 0.08);
export const caja = (tam: Tres, tono: Color, pos: Tres, giro: Tres = [0, 0, 0]): G => pieza(new THREE.BoxGeometry(...tam), tono, pos, [1, 1, 1], giro);
export const hecho = (de: Materia, ...g: G[]) => (): G => completar(unir(...g.map((x) => x.clone())), de);

const martillo = () => hecho('mate', palo(-0.07, 0.24), caja([0.05, 0.052, 0.12], HIERRO, [0, 0.25, 0.01]), caja([0.036, 0.04, 0.05], HIERRO, [0, 0.25, -0.07]))();
/** Tenaza con una barra al rojo. */
const tenaza = () => hecho('hierro', ...[-1, 1].map((k) => piel(miembro([[k * 0.018, -0.08, 0, 0.006], [k * 0.012, 0.06, 0, 0.006], [-k * 0.012, 0.13, 0, 0.006], [-k * 0.016, 0.2, 0, 0.006]], 6, 10), HIERRO, 0.05)), caja([0.026, 0.13, 0.026], '#ff8a3c', [0, 0.23, 0]))();
const azada = () => hecho('mate', palo(-0.24, 0.9, 0.014), caja([0.12, 0.012, 0.13], HIERRO, [0, 0.89, 0.065], [0.28, 0, 0]))();
const pico = () => hecho('mate', palo(-0.12, 0.88, 0.015), piel(miembro([[0, 0.82, -0.24, 0.005], [0, 0.86, -0.12, 0.016], [0, 0.875, 0, 0.022], [0, 0.86, 0.12, 0.016], [0, 0.82, 0.26, 0.004]], 8, 14), HIERRO, 0.06))();
const escoba = () => hecho('mate', palo(-0.3, 0.86, 0.013), piel(en(torno([[0, 0.02], [0.026, 0.02], [0.034, -0.03], [0.075, -0.2], [0.07, -0.215], [0, -0.21]], 14), [0, 0.86, 0], [1.3, -1, 0.6]), (_x, y) => (y < 0.91 ? '#8a3a30' : '#c9a658'), 0.16))();
const rastrillo = () => hecho('mate', palo(-0.3, 1.04, 0.013), caja([0.32, 0.022, 0.024], OSCURA, [0, 1.04, 0]), ...Array.from({ length: 7 }, (_, i) => caja([0.011, 0.012, 0.075], OSCURA, [(i - 3) * 0.048, 1.04, 0.045])))();
const pluma = () => hecho('algodon', piel(miembro([[0, -0.07, 0, 0.0015], [0, 0, 0, 0.003], [0, 0.12, -0.01, 0.0026]], 6, 6), '#e8e2d2', 0), piel(paño(8, 2, (u, v) => [(v - 0.5) * 0.05 * sin(PI * Math.min(1, u * 0.9 + 0.12)), 0.02 + u * 0.19, -0.012 * u - Math.abs(v - 0.5) * 0.012]), '#f2eee4', 0.05))();
/** Abierto y apoyado en la palma: las hojas miran hacia +y y lo de arriba de la página, hacia +z. */
const libro = () => hecho('algodon',
  ...[-1, 1].flatMap((k) => [
    caja([0.13, 0.007, 0.185], como('cuero', '#7a3b2c'), [k * 0.066, 0.036 + 0.008, 0], [0, 0, k * 0.12]), caja([0.12, 0.016, 0.172], PAPEL, [k * 0.062, 0.036 + 0.019, 0], [0, 0, k * 0.12]),
    ...[0, 1, 2, 3, 4].map((i) => caja([0.084 - (i % 3) * 0.012, 0.001, 0.005], '#6b5a4a', [k * 0.062, 0.036 + 0.0285, 0.055 - i * 0.026], [0, 0, k * 0.12])),
  ]))();
const tela = () => hecho('algodon', estampa(paño(10, 10, (u, v) => { const x = (v - 0.5) * 0.24, cae = Math.max(0, u - 0.35); return [x, 0.012 - cae * 0.36 + sin(v * 11) * 0.008 * u, 0.09 - Math.min(u, 0.35) * 0.4 - sin(cae * 3) * 0.05]; }), (x) => (Math.abs(x) > 0.092 ? '#d8a23c' : '#7a4a6a'), 0.07))();
const aguja = () => hecho('metal', piel(miembro([[0, -0.05, 0, 0.0035], [0, 0.03, 0, 0.0035], [0, 0.1, 0, 0.001]], 6, 5), FILO, 0), piel(tubo([[0, -0.05, 0], [0.02, -0.1, 0.02], [-0.01, -0.16, 0.02], [0.015, -0.22, 0.01]], 0.0025, 0.6, 12, 4), '#c8483c', 0))();
const cuenco = () => hecho('mate', pieza(torno([[0, 0.034], [0.05, 0.036], [0.092, 0.068], [0.112, 0.118], [0.104, 0.12], [0.085, 0.082], [0, 0.076]], 22), BARRO, [0, 0, 0]), pieza(new THREE.CylinderGeometry(0.094, 0.094, 0.004, 20), '#d9a24e', [0, 0.1, 0]))();
const cuchara = () => hecho('mate', palo(-0.1, 0.17, 0.0085), pieza(bola(0.026, 10), PALO, [0, 0.19, 0], [1, 1.25, 0.5]))();
const mortero = () => hecho('mate', pieza(torno([[0, 0.034], [0.05, 0.036], [0.044, 0.056], [0.072, 0.08], [0.082, 0.15], [0.07, 0.15], [0.058, 0.09], [0, 0.08]], 20), como('hierro', '#8d8a84'), [0, 0, 0]))();
const mano = () => hecho('mate', piel(miembro([[0, -0.07, 0, 0.013], [0, 0.03, 0, 0.011], [0, 0.12, 0, 0.016], [0, 0.145, 0, 0.019]], 9, 9), como('hierro', '#a5a29b'), 0.05))();
const cuchillo = () => hecho('mate', palo(-0.05, 0.05, 0.012, OSCURA), caja([0.004, 0.12, 0.024], FILO, [0, 0.11, 0.002]))();
/** Un pájaro a medio tallar. */
const talla = () => hecho('mate', piel(en(lomo([[-0.09, 0.02, 0.012, 0.008], [-0.04, 0.01, 0.032, 0.03], [0.02, 0.012, 0.036, 0.038], [0.06, 0.038, 0.026, 0.026], [0.09, 0.044, 0.008, 0.008]], 10, 14), [0, 0.09, 0]), '#c79a62', 0.14), palo(-0.05, 0.07, 0.016, '#b58a55'))();
const jarro = () => hecho('mate', pieza(torno([[0, 0.034], [0.042, 0.034], [0.046, 0.06], [0.043, 0.13], [0.047, 0.145], [0.04, 0.145], [0.037, 0.06], [0, 0.05]], 18), PALO, [0, 0, 0]), ...[0.06, 0.12].map((y) => pieza(new THREE.TorusGeometry(0.0455, 0.004, 6, 22), BRONCE, [0, y, 0], [1, 1, 1], [PI / 2, 0, 0])), pieza(new THREE.TorusGeometry(0.03, 0.007, 6, 14), OSCURA, [0.056, 0.09, 0], [0.8, 1.1, 1]))();
/** Hecho un bollo adentro del puño, con las puntas colgando. */
const trapo = () => hecho('algodon', piel(en(esfera(0.034, 12), [0, -0.004, 0.022], [1.15, 1, 0.85]), LINO, 0.12), ...[-1, 1].map((k) => piel(paño(6, 4, (u, v) => [k * 0.02 + (v - 0.5) * 0.04 * (1 - u * 0.6) + k * u * 0.012, -0.015 - u * 0.06, 0.026 + sin(v * 4 + u * 3) * 0.008]), LINO, 0.12)))();
const masa = () => hecho('mate', piel(en(esfera(0.07, 16), [0, 0, 0], [1.05, 0.78, 0.9]), '#ecd9ae', 0.05))();
/** Un caballete con un tronco a medio cortar. */
const caballete = () => hecho('mate', piel(miembro([[-0.34, 0.74, 0.42, 0.06], [0, 0.74, 0.42, 0.063], [0.34, 0.74, 0.42, 0.058]], 12, 6), (x) => (Math.abs(x) > 0.325 ? '#d8b27a' : OSCURA), 0.14), ...[-0.22, 0.22].flatMap((x) => [-1, 1].map((k) => piel(miembro([[x, 0.8, 0.42 + k * 0.09, 0.016], [x, 0, 0.42 - k * 0.2, 0.018]], 6, 3), PALO, 0.08))))();
const cilindro = () => hecho('metal', pieza(torno([[0, 0], [0.085, 0], [0.085, 0.03], [0.058, 0.04], [0.055, 0.5], [0.064, 0.51], [0.064, 0.53], [0, 0.535]], 18), BRONCE, [0, 0, 0.36]))();
const lampara = () => hecho('hierro', pieza(torno([[0, 0.036], [0.05, 0.036], [0.054, 0.05], [0, 0.052]], 14), BRONCE, [0, 0, 0]), pieza(torno([[0.04, 0.052], [0.05, 0.1], [0.04, 0.15]], 14), '#ffe0a0', [0, 0, 0]), pieza(torno([[0.056, 0.15], [0.03, 0.18], [0, 0.19]], 14), BRONCE, [0, 0, 0]))();
const serrucho = () => hecho('hierro', piel(paño(12, 3, (u, v) => [0, 0.03 + u * 0.4, -0.04 + v * (0.095 - u * 0.045) - (v === 1 ? 0.006 * (Math.round(u * 12) % 2) : 0)]), FILO, 0.05), piel(miembro([[0, -0.035, -0.03, 0.011], [0, 0, -0.012, 0.013], [0, 0.04, -0.02, 0.012]], 8, 8), OSCURA, 0.06))();
const catalejo = () => hecho('metal', ...[[0.021, -0.05, 0.11], [0.0255, 0.08, 0.13], [0.031, 0.19, 0.12]].map(([r, y, l], i) => pieza(new THREE.CylinderGeometry(r!, r!, l!, 16), i % 2 ? como('cuero', '#6b3d26') : BRONCE, [0, y!, 0])), pieza(new THREE.TorusGeometry(0.031, 0.005, 6, 18), BRONCE, [0, 0.25, 0], [1, 1, 1], [PI / 2, 0, 0]))();
const regadera = () => hecho('hierro', pieza(torno([[0, -0.22], [0.068, -0.22], [0.072, -0.2], [0.06, -0.08], [0.052, -0.08], [0, -0.1]], 18), como('metal', '#7f9a94'), [0, 0, 0]), piel(miembro([[0, -0.19, 0.06, 0.013], [0, -0.13, 0.15, 0.011], [0, -0.06, 0.23, 0.01]], 8, 8), como('metal', '#7f9a94'), 0.04), pieza(new THREE.CylinderGeometry(0.032, 0.012, 0.03, 12), BRONCE, [0, -0.045, 0.245], [1, 1, 1], [0.95, 0, 0]), pieza(tubo([[0, -0.09, -0.055], [0, -0.01, -0.06], [0, 0, 0], [0, -0.03, 0.05], [0, -0.085, 0.05]], 0.0075, 1, 14, 6), HIERRO, [0, 0, 0]))();
const cana = () => hecho('mate', piel(miembro([[0, -0.18, 0, 0.013], [0, 0.4, 0, 0.0095], [0, 1.0, -0.03, 0.006], [0, 1.5, -0.12, 0.0028]], 7, 16), '#b18a4c', 0.08), pieza(new THREE.CylinderGeometry(0.024, 0.024, 0.026, 14), HIERRO, [0, 0.09, 0.028], [1, 1, 1], [0, 0, PI / 2]))();
const moneda = () => hecho('metal', pieza(new THREE.CylinderGeometry(0.024, 0.024, 0.005, 18), BRONCE, [0, 0.055, 0.012], [1, 1, 1], [PI / 2, 0, 0]))();
const canasta = () => hecho('mate', piel(torno([[0, 0.034], [0.085, 0.036], [0.115, 0.11], [0.12, 0.112], [0.11, 0.115], [0.088, 0.05], [0, 0.048]], 26), (x, y, z) => (sin(Math.atan2(x, z) * 26) * sin(y * 260) > 0 ? '#b98a4a' : '#94682f'), 0.08), ...([[0, 0, '#b8413a'], [0.05, 0.03, '#d9a033'], [-0.05, 0.03, '#7f9a3a'], [0.01, -0.055, '#c9632f']] as const).map(([x, z, c]) => pieza(bola(0.034, 10), c, [x, 0.108, z])))();
const campanita = () => hecho('metal', palo(-0.05, 0.06, 0.012, OSCURA), pieza(torno([[0, 0.06], [0.022, 0.066], [0.034, 0.1], [0.055, 0.15], [0.05, 0.152], [0.026, 0.1], [0, 0.08]], 18), BRONCE, [0, 0, 0]), pieza(bola(0.013, 8), HIERRO, [0, 0.148, 0]))();
/** El parche queda en y = 0. */
const tambor = () => hecho('mate', pieza(torno([[0, -0.24], [0.1, -0.24], [0.15, -0.12], [0.142, 0], [0.135, 0.002], [0, 0.002]], 24), '#9a4f35', [0, 0, 0]), pieza(new THREE.CylinderGeometry(0.137, 0.137, 0.006, 24), como('cuero', '#e2cfa8'), [0, 0.003, 0]), ...[-0.012, -0.21].map((y) => pieza(new THREE.TorusGeometry(y > -0.1 ? 0.143 : 0.114, 0.007, 6, 26), OSCURA, [0, y, 0], [1, 1, 1], [PI / 2, 0, 0])), piel(tubo([[-0.14, -0.02, -0.03], [-0.13, 0.2, -0.17], [-0.075, 0.41, -0.25], [0, 0.44, -0.33], [0.075, 0.41, -0.25], [0.13, 0.2, -0.17], [0.14, -0.02, -0.03]], 0.008, 1, 30, 6), como('cuero', '#6b3d26'), 0.05))();
/** La caja a la altura de la panza y el mango hacia su izquierda. */
const laud = () => hecho('mate', piel(en(esfera(0.15, 20), [-0.03, 0, -0.012], [1.12, 0.88, 0.36]), '#a8642f', 0.07), pieza(new THREE.CylinderGeometry(0.13, 0.13, 0.008, 24), '#d9ab66', [-0.03, 0, 0.032], [1.13, 1, 0.88], [PI / 2, 0, 0]), pieza(new THREE.CylinderGeometry(0.032, 0.032, 0.004, 16), '#2c1d14', [0.02, 0, 0.0375], [1, 1, 1], [PI / 2, 0, 0]), caja([0.34, 0.034, 0.022], OSCURA, [0.27, 0, 0.026]), caja([0.09, 0.046, 0.018], OSCURA, [0.465, 0.004, 0.006], [0, 0.5, 0]), caja([0.014, 0.075, 0.012], OSCURA, [-0.1, 0, 0.04]), ...[-1.5, -0.5, 0.5, 1.5].map((k) => caja([0.52, 0.0022, 0.0022], '#f3ead2', [0.16, k * 0.008, 0.046])))();
const pelota = () => hecho('algodon', estampa(esfera(0.062, 16), (x, _y, z) => (Math.floor(((Math.atan2(x, z) + PI) / PI) * 3) % 2 ? '#c8483c' : '#efe2c4'), 0.03))();
/** Una barra en T, para bombear de a dos manos. */
const palanca = () => hecho('hierro', piel(miembro([[-0.17, 0, 0, 0.013], [0.17, 0, 0, 0.013]], 8, 4), PALO, 0.06), palo(-0.5, 0, 0.012, HIERRO))();

/* ---- Los gestos ---- */
const ARRIBA: Tres = [0, 1, 0], ABAJO: Tres = [0, -1, 0], ADELANTE: Tres = [0, 0, 1];
/** Algo apoyado en la palma izquierda, delante del pecho. */
const enPalma = (en: Tres, inclina = 0): Pick<Cuadro, 'izq' | 'otro'> => ({ izq: { en, palma: [0, 1, -inclina] }, otro: { eje: [0, 1, -inclina], frente: ADELANTE } });

/** Golpear con algo de mango largo, a dos manos. */
const cavar = (util: () => G, dura: number, arriba: number): Gesto => ({
  util, largo: true,
  cuadro(s) {
    const k = golpe(vuelta(s, dura)), eje: Tres = [0.05, entre(-0.82, arriba, k), entre(0.62, 0.6, k)], en = va([-0.03, 1.08, 0.21], [-0.08, 1.14, 0.22], k), frente: Tres = [0, entre(-0.6, -0.4, k), entre(-0.8, -0.2, k)];
    return { der: { en, eje }, izq: { en: sobre(en, eje, 0.15), eje }, util: { eje, frente }, torso: [entre(0.34, 0.04, k), entre(-0.05, -0.16, k), 0], mira: [entre(0.35, 0.25, k), 0] };
  },
});
/** Llevar algo de mango largo de un lado al otro contra el piso. */
const barrer = (util: () => G, dura: number, tira: boolean): Gesto => ({
  util, largo: true,
  cuadro(s) {
    const a = sin(s * (2 * PI / dura)), alza = Math.max(0, cos(s * (2 * PI / dura))) * 0.05, eje: Tres = tira ? [0.1, -0.86, 0.62 + a * 0.22] : [0.12 + a * 0.4, -0.9, 0.5], en: Tres = [-0.07 - (tira ? 0 : a * 0.04), 1.12 + alza, 0.19 + (tira ? a * 0.05 : 0)];
    return { der: { en, eje }, izq: { en: sobre(en, eje, 0.17), eje }, util: { eje, frente: tira ? [0, -0.7, -0.7] : ADELANTE }, torso: [0.16 + (tira ? a * 0.05 : 0), tira ? 0 : a * 0.2, 0], mira: [0.42, tira ? 0 : a * 0.15] };
  },
});
/** Leer, con o sin pluma: cada tanto levanta la vista. */
const leer = (escribe: boolean): Gesto => ({
  ...(escribe ? { util: pluma } : {}), otro: libro,
  cuadro(s) {
    const renglon = vuelta(s, 2.6), piensa = suave((sin(s * 0.55) - 0.72) * 9), base: Tres = [0.07, 1.06, 0.31], pasa = suave((sin(s * 0.8) - 0.8) * 8);
    const der: Mano = escribe
      ? { en: va([entre(-0.045, 0.045, renglon), 1.185 + Math.abs(sin(s * 13)) * 0.006, 0.31 - Math.floor(vuelta(s, 10.4) * 4) * 0.012], [-0.09, 1.3, 0.24], piensa), eje: [-0.25, 0.85, -0.4] }
      : { en: va([-0.14, 1.09, 0.29], [0.05, 1.17, 0.3], pasa), palma: [0.4, pasa > 0.5 ? -0.8 : 0.8, 0] };
    return { der, ...enPalma(base, 0.45), ...(escribe ? { util: { eje: [-0.25, 0.85, -0.4], frente: [1, 0, 0] } } : {}), torso: [0.05, 0, 0], mira: [entre(0.42, -0.08, piensa), entre(0.05 - renglon * 0.08, -0.3, piensa)] };
  },
});
/** Frotar con un trapo lo que se tiene en la otra mano. */
const frotar = (otro: () => G): Gesto => ({
  util: trapo, otro,
  cuadro(s) {
    const a = s * 5, mira = suave((sin(s * 0.6) - 0.6) * 6), alza = mira * 0.12, y = 1.1 + alza;
    return { der: { en: [-0.035 + cos(a) * 0.018 - mira * 0.12, y + 0.1 + sin(a) * 0.035 - mira * 0.12, 0.34], palma: [1, 0, 0] }, util: { eje: ARRIBA, frente: [1, 0, 0.2] }, izq: { en: [0.06, y, 0.32], palma: ARRIBA }, otro: { eje: [sin(a) * 0.08, 1, 0], frente: ADELANTE }, torso: [0.04, 0, 0], mira: [entre(0.36, 0.1, mira), 0.08] };
  },
});

export const GESTOS = {
  martilla: { util: martillo, otro: tenaza, cuadro(s) {
    const k = golpe(vuelta(s, 1.25)), eje: Tres = [0.12, entre(-0.12, 0.85, k), entre(1, -0.35, k)];
    return { der: { en: va([-0.12, 1.03, 0.27], [-0.25, 1.42, 0.14], k), eje }, util: { eje, frente: [0, entre(-1, -0.2, k), entre(-0.1, 1, k)] }, izq: { en: [0.13, 0.94, 0.3], eje: [-0.42, 0, 1] }, otro: { eje: [-0.42, 0, 1], frente: ARRIBA }, torso: [entre(0.16, 0.02, k), entre(0.08, -0.14, k), 0], mira: [0.4, 0.05] };
  } },
  amasa: { suelto: masa, cuadro(s) {
    const a = s * 3.6, e = (sin(a) + 1) / 2, d = cos(a) * 0.03, y = 1.07 + sin(a * 0.5) * 0.02;
    return { suelto: [0, y, 0.33], der: { en: [-0.062 - e * 0.02, y + 0.03 + d, 0.32], palma: [1, -0.5, 0.1] }, izq: { en: [0.062 + e * 0.02, y - 0.03 - d, 0.32], palma: [-1, 0.6, 0.1] }, torso: [0.09 + e * 0.05, 0, d * 0.6], mira: [0.42, 0] };
  } },
  escribe: leer(true),
  lee: leer(false),
  cose: { util: aguja, otro: tela, cuadro(s) {
    const u = vuelta(s, 1.9), k = u < 0.6 ? suave(u / 0.6) : 1 - suave((u - 0.6) / 0.4), eje: Tres = [entre(0.9, -0.2, k), entre(-0.35, 0.7, k), 0.3];
    return { der: { en: va([-0.045, 1.13, 0.34], [-0.27, 1.27, 0.29], k), eje }, util: { eje, frente: ADELANTE }, izq: { en: [0.08, 1.1, 0.33], palma: [-0.2, 1, -0.2] }, otro: { eje: [0, 1, -0.25], frente: ADELANTE }, torso: [0.07, 0, 0], mira: [0.42, entre(0.05, -0.12, k)] };
  } },
  revuelve: { util: cuchara, otro: cuenco, cuadro(s) {
    const a = s * 3.4, eje: Tres = [0.18 + cos(a) * 0.14, -1, sin(a) * 0.14 + 0.05];
    return { der: { en: [-0.02 + cos(a) * 0.028, 1.265, 0.31 + sin(a) * 0.028], eje }, util: { eje, frente: ADELANTE }, ...enPalma([0.06, 1.0, 0.32]), torso: [0.07, 0, cos(a) * 0.012], mira: [0.4, 0.06] };
  } },
  muele: { util: mano, otro: mortero, cuadro(s) {
    const k = Math.abs(sin(s * 3.6)), a = s * 1.7, eje: Tres = [0.12 + cos(a) * 0.08, -1, sin(a) * 0.08];
    return { der: { en: [0.035, 1.22 + k * 0.055, 0.32], eje }, util: { eje, frente: ADELANTE }, ...enPalma([0.06, 1.0, 0.32]), torso: [0.09 - k * 0.03, 0, 0], mira: [0.4, 0.05] };
  } },
  talla: { util: cuchillo, otro: talla, cuadro(s) {
    const u = vuelta(s, 1.3), k = u < 0.45 ? suave(u / 0.45) : 1 - suave((u - 0.45) / 0.55), gira = sin(s * 0.7) * 0.4;
    return { der: { en: va([-0.075, 1.21, 0.27], [-0.1, 1.15, 0.38], k), eje: [0.9, 0.1, 0.35] }, util: { eje: [0.9, 0.1, 0.35], frente: [-0.3, -0.2, 1] }, izq: { en: [0.06, 1.1, 0.33], eje: [-0.15, 1, 0.1] }, otro: { eje: [-0.15, 1, 0.1], frente: [gira, 0, 1] }, torso: [0.06, 0, 0], mira: [0.4, 0.04] };
  } },
  limpia: frotar(jarro),
  lustra: frotar(lampara),
  serrucha: { util: serrucho, piso: caballete, largo: true, cuadro(s) {
    const a = sin(s * 5.2), eje: Tres = [0.03, -0.3, 1], en = sobre([-0.12, 0.93, 0.2], eje, a * 0.085);
    return { der: { en, eje }, util: { eje, frente: [0, -1, -0.5] }, izq: { en: [0.15, 0.84, 0.4], palma: ABAJO }, torso: [0.24, a * 0.06, 0], mira: [0.38, 0] };
  } },
  cava: cavar(azada, 1.9, 0.35),
  pica: cavar(pico, 1.7, 0.9),
  barre: barrer(escoba, 1.6, false),
  rastrilla: barrer(rastrillo, 2.2, true),
  riega: { util: regadera, largo: true, cuadro(s) {
    const echa = suave((sin(s * 0.9) + 0.35) * 2.2), lado = sin(s * 1.6) * 0.09 * echa, eje: Tres = [0, 1, echa * 0.75];
    return { der: { en: [-0.16 + lado, entre(0.92, 1.02, echa), entre(0.16, 0.36, echa)], eje: [0, -echa * 0.75, 1] }, util: { eje, frente: [0, -echa * 0.75, 1] }, izq: { en: [0.2, 0.96, 0.1], palma: [-1, 0, 0.2] }, torso: [0.14 * echa, -lado, 0], mira: [0.42 * echa + 0.05, -lado] };
  } },
  otea: { util: catalejo, cuadro(s) {
    const baja = suave((sin(s * 0.45) - 0.55) * 5), gira = sin(s * 0.28) * 0.5, eje = va([0.12, 0.04, 1], [0.2, 0.75, 0.6], baja), en = va([-0.045, 1.575, 0.21], [-0.1, 1.12, 0.26], baja);
    return { der: { en, eje }, util: { eje, frente: ARRIBA }, izq: baja > 0.5 ? { en: va([0.045, 1.57, 0.36], [0.1, 1.1, 0.24], baja), palma: [-1, 0, 0] } : { en: sobre(en, eje, 0.17 * (1 - baja)), eje }, torso: [-0.03, gira, 0], mira: [entre(0, -0.05, baja), 0] };
  } },
  pesca: { util: cana, largo: true, cuadro(s) {
    const u = vuelta(s, 7), tira = u > 0.86 ? sin(((u - 0.86) / 0.14) * PI) : 0, eje: Tres = [0.05, 0.5 + tira * 0.7 + sin(s * 1.3) * 0.02, 1], en: Tres = [-0.13, 0.99 + tira * 0.08, 0.2];
    return { der: { en, eje }, util: { eje, frente: [0, -1, 0.5] }, izq: { en: sobre(en, eje, 0.22), eje }, torso: [0.05 - tira * 0.16, 0, 0], mira: [0.22 - tira * 0.15, 0.05] };
  } },
  ofrece: { util: moneda, otro: canasta, cuadro(s) {
    const k = suave(sin(s * 1.1) * 1.6), llama = sin(s * 4) * 0.02 * k;
    return { der: { en: va([-0.15, 1.05, 0.26], [-0.22, 1.32 + llama, 0.33], k), eje: [0, 1, 0.1] }, util: { eje: [0, 1, 0.1], frente: ADELANTE }, ...enPalma([0.13, 1.0, 0.29]), torso: [0.03, -0.1 * k, 0], mira: [0.05 - k * 0.1, -0.2 * sin(s * 0.5)] };
  } },
  campanea: { util: campanita, cuadro(s) {
    const toca = suave(sin(s * 0.8) * 3 + 0.8), a = sin(s * 9) * 0.55 * toca, en = va([-0.17, 1.0, 0.27], [-0.25, 1.5, 0.25], toca);
    return { der: { en: [en[0] + a * 0.05, en[1], en[2]], eje: [a, toca > 0.5 ? 1 : 0.6, 0.2] }, util: { eje: [a, 1, 0.2], frente: ADELANTE }, izq: { en: [0.14, 1.0, 0.2], palma: [-0.6, 0, -1] }, torso: [0, 0, a * 0.03], mira: [-0.05, 0] };
  } },
  toca: { suelto: laud, cuadro(s) {
    const a = sin(s * 7), traste = Math.floor(vuelta(s, 4) * 4) * 0.028;
    return { suelto: [0, 1.06, 0.25], der: { en: [-0.05, 1.06 + a * 0.045, 0.32], palma: [0.3, 0, -1] }, izq: { en: [0.27 + traste, 1.05, 0.29], palma: [0, 0.5, -1] }, torso: [0, sin(s * 1.75) * 0.07, sin(s * 3.5) * 0.03], mira: [0.1 + sin(s * 3.5) * 0.05, 0.12] };
  } },
  /** Con la guitarra que ya lleva colgada quien toca en una fiesta. */
  guitarrea: { cuadro(s) {
    const a = sin(s * 7), traste = Math.floor(vuelta(s, 4) * 4) * 0.022;
    return { der: { en: [0.02, 1.07 + a * 0.05, 0.315], palma: [0.3, 0, -1] }, izq: { en: [0.34 + traste, 1.165 + traste * 0.25, 0.285], palma: [0, 0.5, -1] }, torso: [0.02, 0, 0], mira: [0.12 + sin(s * 3.5) * 0.06, 0.15] };
  } },
  tamborilea: { suelto: tambor, cuadro(s) {
    const g = (d: number) => Math.max(0, sin(s * 7 + d)) ** 0.7 * 0.13;
    return { suelto: [0, 1.0, 0.29], der: { en: [-0.07, 1.035 + g(0), 0.3], palma: ABAJO }, izq: { en: [0.07, 1.035 + g(PI), 0.3], palma: ABAJO }, torso: [0.05, 0, sin(s * 3.5) * 0.04], mira: [0.14 + sin(s * 7) * 0.04, 0] };
  } },
  teclea: { cuadro(s) {
    const g = (d: number) => Math.max(0, sin(s * 11 + d) * sin(s * 2.3 + d * 2)) * 0.035, lleva = sin(s * 0.9) * 0.05;
    return { der: { en: [-0.1 + lleva, 1.0 + g(0), 0.38], palma: ABAJO }, izq: { en: [0.1 + lleva * 0.6, 1.0 + g(2), 0.38], palma: ABAJO }, torso: [0.1, lleva * 0.6, 0], mira: [0.3, lleva * 2] };
  } },
  bombea: { suelto: palanca, piso: cilindro, cuadro(s) {
    const k = (sin(s * 3) + 1) / 2, y = entre(0.86, 1.08, k);
    return { suelto: [0, y, 0.36], der: { en: [-0.12, y, 0.36], eje: [1, 0, 0] }, izq: { en: [0.12, y, 0.36], eje: [-1, 0, 0] }, torso: [entre(0.32, 0.08, k), 0, 0], mira: [0.25, 0] };
  } },
  /** Quien manda o cuida: habla con las manos, despacio. */
  preside: { cuadro(s) {
    const k = suave(sin(s * 0.7) * 1.8), d = suave(sin(s * 0.7 + 2.4) * 1.8);
    return { der: { en: va([-0.05, 1.04, 0.24], [-0.36, 1.14, 0.29], k), palma: va([0.3, 0.2, -1], [0.3, 1, 0], k) }, izq: { en: va([0.05, 1.05, 0.25], [0.36, 1.14, 0.29], d), palma: va([-0.3, 0.2, -1], [-0.3, 1, 0], d) }, torso: [0, (d - k) * 0.08, 0], mira: [-0.04, (d - k) * 0.35] };
  } },
  /** Quien hace guardia: se lleva la mano a la frente y mira lejos. */
  vigila: { cuadro(s) {
    const k = suave((sin(s * 0.5) - 0.1) * 3), gira = sin(s * 0.35) * 0.45;
    return { der: { en: va([-0.2, 0.98, 0.13], [-0.075, 1.625, 0.17], k), palma: va([1, 0, 0], [0.2, -1, 0.1], k) }, izq: { en: [0.21, 0.98, 0.1], palma: [-1, 0, 0] }, torso: [-0.03, gira * 0.5, 0], mira: [-0.04, gira] };
  } },
  juega: { suelto: pelota, cuadro(s) {
    const u = vuelta(s, 1.05), alto = 4 * u * (1 - u), junta = Math.abs(u - 0.5) * 2, y = 1.08 - (1 - junta) * 0.03;
    return { suelto: [sin(s * 0.9) * 0.03, 1.16 + alto * 0.62, 0.34], der: { en: [-0.1 - (1 - junta) * 0.06, y, 0.32], palma: [0.4, 1, 0] }, izq: { en: [0.1 + (1 - junta) * 0.06, y, 0.32], palma: [-0.4, 1, 0] }, torso: [0, 0, 0], mira: [-0.05 - alto * 0.32, 0], salta: Math.max(0, sin(u * PI)) * 0.025 };
  } },
} as const satisfies Record<string, Gesto>;
export type IdGesto = keyof typeof GESTOS;
/** Hace falta lugar adelante: contra su puesto, la herramienta lo atravesaría. */
export const esLargo = (id: IdGesto): boolean => !!(GESTOS[id] as Gesto).largo;

/* ---- A quién le toca cada uno ---- */
/** Los oficios de los pueblos propios. */
const DE_OFICIO: Record<string, IdGesto> = { huerta: 'cava', pesca: 'pesca', cantera: 'pica', carpinteria: 'serrucha', cocina: 'revuelve', faroles: 'lustra', obra: 'martilla', telar: 'cose', molino: 'muele', bote: 'martilla' };
export const gestoDeOficio = (oficio: string): IdGesto => DE_OFICIO[oficio] ?? 'barre';
/** Los de las ciudades: primero por cómo dice que se llama lo que hace, después por quién es. */
const DE_TAREA: Record<string, IdGesto> = {
  'el fuego': 'preside', 'custodia del fuego': 'preside', 'los relojes': 'lustra', 'la huerta': 'cava', 'las redes': 'cose', 'el pan': 'amasa', 'las pieles': 'cose', 'las mantas': 'cose', 'los sombreros': 'cose', 'los dobleces': 'cose', 'las lianas': 'cose', 'los trineos': 'martilla', 'los techos': 'martilla', 'los techos de cobre': 'martilla',
  'las conservas': 'revuelve', 'las velas': 'lustra', 'el papel': 'amasa', 'los cables': 'martilla', 'los azulejos': 'limpia', 'la limpieza de cristales': 'limpia', 'los cocos': 'ofrece', 'el carbón': 'pica', 'los finales': 'lee', 'pasear': 'lee', 'la siesta': 'pesca', 'las cabras': 'barre', 'quien dibuja': 'escribe',
};
const DE_ROL: Record<string, IdGesto> = {
  custodia: 'preside', mercader: 'ofrece', tabernera: 'limpia', herrero: 'martilla', tornero: 'lustra', fundidora: 'revuelve', fuellera: 'bombea', aprendiz: 'barre', archivera: 'escribe', cronista: 'escribe', escriba: 'escribe', calculista: 'escribe', cartografa: 'escribe', correctora: 'escribe', lector: 'lee', bibliotecaria: 'lee', maestro: 'lee',
  panadero: 'amasa', boticaria: 'muele', botica: 'muele', tejedora: 'cose', redera: 'cose', tallador: 'talla', perlera: 'talla', carpintero: 'serrucha', astillero: 'serrucha', relojero: 'lustra', vidriero: 'bombea', pulidora: 'limpia', farolero: 'lustra', jardinero: 'cava', jardinera: 'riega', criadora: 'riega', aguatera: 'riega', apicultora: 'revuelve', nodriza: 'revuelve',
  tintorera: 'revuelve', tintorero: 'revuelve', destilador: 'revuelve', bodeguero: 'limpia', tamborero: 'tamborilea', juglar: 'toca', campanera: 'campanea', pescador: 'pesca', lenador: 'pica', buscador: 'pica', cavadora: 'pica', rastrillo: 'rastrilla', puentera: 'martilla', mecanica: 'martilla', imprentero: 'bombea', telegrafista: 'teclea', locutor: 'teclea', pantalla: 'teclea', comisario: 'escribe',
  vigia: 'otea', guardia: 'vigila', caballero: 'vigila', velador: 'vigila', jinete: 'vigila', rastreador: 'vigila', corsario: 'vigila', corsaria: 'otea', centinela: 'vigila', trazo: 'vigila', cartera: 'lee', cartero: 'lee', noble: 'preside', nina: 'juega', nino: 'juega', chispa: 'juega', vecino: 'barre', vecina: 'barre',
};
/** Qué hace alguien de una ciudad mientras trabaja, o mientras se queda en un lugar si anda de ronda. */
export const gestoDe = (rol: { id: string; oficio: string }): IdGesto | null => DE_TAREA[rol.oficio] ?? DE_ROL[rol.id] ?? null;
