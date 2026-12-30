import * as THREE from 'three';
import { miembro, paño, piel } from '../../render/animales';
import { como } from '../../render/materias';
import { bola, pieza, torno, tubo, type Tres } from '../../render/piezas';
import { BRONCE, caja, entre, FILO, GESTOS, hecho, HIERRO, OSCURA, PALO, palo, suave, va, vuelta, type Gesto } from './gestos';

/** Cómo se planta alguien que importa: lo hace siempre que está de pie y quieto, también mientras habla. Cada silueta es de una sola persona. */
export interface Porte extends Gesto { /** Sigue con el farol en la mano derecha, y el gesto dice dónde lo lleva. */ farol?: true }

const { sin, cos, PI } = Math;
/** De 0 a 1: cada `cada` segundos hace algo que dura `dura`, y entra y sale de a poco. */
const cada = (s: number, cada: number, dura: number, entra = 0.35): number => { const t = s % cada; return t > dura ? 0 : suave(t / entra) * suave((dura - t) / entra); };
const ARRIBA: Tres = [0, 1, 0], ABAJO: Tres = [0, -1, 0], ADELANTE: Tres = [0, 0, 1], ASA: Tres = [1, 0, 0];
const CADERA: Tres = [0.215, 0.99, 0.03], ESPALDA: Tres = [0.05, 1.03, -0.2];

/* ---- Lo que llevan ---- */
/** Clavada de punta, delante de los pies. */
const mandoble = () => hecho('metal', piel(paño(12, 4, (u, v) => { const x = (v - 0.5) * 2; return [x * 0.034 * Math.min(1, u * 9), 0.02 + u * 0.78, 0.3 + (1 - Math.abs(x)) * 0.007]; }), FILO, 0.03), piel(paño(12, 4, (u, v) => { const x = (0.5 - v) * 2; return [x * 0.034 * Math.min(1, u * 9), 0.02 + u * 0.78, 0.3 - (1 - Math.abs(x)) * 0.007]; }), FILO, 0.03), caja([0.24, 0.026, 0.032], BRONCE, [0, 0.81, 0.3]), pieza(new THREE.CylinderGeometry(0.015, 0.017, 0.17, 12), como('cuero', '#7a2f38'), [0, 0.9, 0.3]), pieza(bola(0.03, 14), BRONCE, [0, 1.005, 0.3]), pieza(bola(0.012, 8), como('loza', '#c23a4a'), [0, 1.005, 0.326]))();
/** Torcido, más alto que ella, con una rama que todavía brota. */
const baston = () => hecho('mate', piel(miembro([[-0.16, 0, 0.3, 0.024], [-0.13, 0.45, 0.27, 0.021], [-0.17, 0.95, 0.27, 0.021], [-0.13, 1.4, 0.26, 0.023], [-0.07, 1.68, 0.27, 0.02], [0.02, 1.71, 0.29, 0.016], [0.045, 1.6, 0.3, 0.011]], 9, 44), OSCURA, 0.16), ...([[-0.17, 1.48, 0.8], [-0.02, 1.76, 0.2], [0.06, 1.63, -0.9], [-0.1, 1.72, 1.4]] as const).map(([x, y, g]) => pieza(bola(0.042, 10), '#6f9a4a', [x, y, 0.28], [1.5, 0.3, 0.8], [0.3, 0, g])))();
const reloj = () => hecho('metal', pieza(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 26), BRONCE, [0, 0.046, 0]), pieza(new THREE.CylinderGeometry(0.034, 0.034, 0.003, 26), como('loza', '#f6efdd'), [0, 0.0545, 0]), caja([0.004, 0.002, 0.026], '#2a2320', [0, 0.057, 0.01]), caja([0.017, 0.002, 0.004], '#2a2320', [0.008, 0.057, 0]), pieza(new THREE.CylinderGeometry(0.04, 0.04, 0.006, 26), BRONCE, [0, 0.08, -0.048], [1, 1, 1], [-1.15, 0, 0]), pieza(tubo([[0, 0.046, 0.042], [0.03, 0.01, 0.07], [0.07, -0.08, 0.05], [0.09, -0.16, -0.02]], 0.0035, 1, 18, 5), BRONCE, [0, 0, 0]))();
const sable = () => hecho('metal', palo(-0.06, 0.06, 0.013, OSCURA), pieza(new THREE.TorusGeometry(0.06, 0.007, 6, 18, PI), BRONCE, [0, 0, 0.004], [1, 1, 1], [PI / 2, 0, -PI / 2]), caja([0.02, 0.014, 0.11], BRONCE, [0, 0.07, 0]), piel(paño(16, 2, (u, v) => [0, 0.075 + u * 0.68, -u * u * 0.13 + (v - 0.5) * 0.05 * (1 - u ** 4)]), FILO, 0.04))();
/** Un pincel del largo de un brazo, cargado de tinta. */
const pincel = () => hecho('mate', palo(-0.3, 0.42, 0.014, PALO), pieza(new THREE.CylinderGeometry(0.03, 0.018, 0.07, 16), BRONCE, [0, 0.45, 0]), piel(torno([[0.028, 0.48], [0.042, 0.54], [0.03, 0.62], [0, 0.7]], 18), (_x, y) => (y > 0.53 ? '#18171b' : '#d9cdb4'), 0.05))();
const cristal = () => hecho('metal', pieza(new THREE.OctahedronGeometry(0.075, 0), como('loza', '#f0a6d8'), [0, 0.1, 0], [0.75, 1.5, 0.75]), pieza(new THREE.OctahedronGeometry(0.03, 0), como('loza', '#ffe3f6'), [0.045, 0.06, 0.02], [0.8, 1.4, 0.8], [0, 0, -0.5]))();
const maza = () => hecho('hierro', palo(-0.14, 0.56, 0.018, OSCURA), caja([0.13, 0.15, 0.26], HIERRO, [0, 0.6, 0]), ...[-0.1, 0.1].map((z) => caja([0.142, 0.162, 0.026], BRONCE, [0, 0.6, z])))();
const tetera = () => hecho('loza', pieza(torno([[0, -0.15], [0.05, -0.15], [0.078, -0.11], [0.07, -0.06], [0.034, -0.042], [0, -0.04]], 22), '#4f8f86', [0, 0, 0]), pieza(bola(0.012, 8), '#c9e0d8', [0, -0.034, 0]), pieza(tubo([[0, -0.115, 0.065], [0, -0.1, 0.11], [0, -0.055, 0.135]], 0.012, 0.65, 10, 8), '#4f8f86', [0, 0, 0]), pieza(tubo([[0, -0.07, -0.06], [0, -0.01, -0.055], [0, 0.004, 0], [0, -0.01, 0.05], [0, -0.07, 0.06]], 0.0065, 1, 16, 6), OSCURA, [0, 0, 0]))();
const tacita = () => hecho('loza', pieza(torno([[0, 0.034], [0.022, 0.034], [0.036, 0.055], [0.04, 0.085], [0.035, 0.085], [0, 0.05]], 18), '#efe9df', [0, 0, 0]), pieza(new THREE.CylinderGeometry(0.034, 0.034, 0.003, 16), '#9a7a3a', [0, 0.076, 0]))();
const vela = () => hecho('mate', pieza(torno([[0, 0.034], [0.055, 0.036], [0.062, 0.05], [0, 0.045]], 18), BRONCE, [0, 0, 0]), pieza(new THREE.CylinderGeometry(0.02, 0.023, 0.1, 14), '#f3ead2', [0, 0.095, 0]), pieza(bola(0.014, 10), '#ffc14a', [0, 0.17, 0], [1, 1.9, 1]))();
/** Un honguito vivo, para hablarle de cerca. */
const hongo = () => hecho('mate', pieza(torno([[0, 0.034], [0.03, 0.034], [0.018, 0.06], [0.016, 0.12]], 14), '#efe4d2', [0, 0, 0]), piel(torno([[0, 0.185], [0.04, 0.175], [0.07, 0.14], [0.074, 0.12], [0.016, 0.122]], 24), (x, y, z) => (sin(x * 95) * sin(z * 95) > 0.45 && y > 0.13 ? '#f2e6cc' : '#8a5fa8'), 0.05))();
/** Más larga que un brazo, con la hebra roja que cuelga del ojo. */
const agujon = () => hecho('metal', piel(miembro([[0, -0.16, 0, 0.012], [0, 0.2, 0, 0.011], [0, 0.62, 0, 0.0015]], 8, 12), FILO, 0.02), pieza(new THREE.TorusGeometry(0.02, 0.006, 6, 16), FILO, [0, -0.19, 0], [0.7, 1.5, 1]), piel(tubo([[0, -0.19, 0], [0.05, -0.26, 0.03], [0.02, -0.38, 0.06], [0.07, -0.5, 0.02], [0.03, -0.6, 0.05]], 0.006, 0.7, 26, 6), '#c9463d', 0))();
const carretel = () => hecho('mate', ...[0.045, 0.125].map((y) => pieza(new THREE.CylinderGeometry(0.044, 0.044, 0.014, 20), PALO, [0, y, 0])), pieza(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 20), '#c9463d', [0, 0.085, 0]))();
const moneda = () => hecho('metal', pieza(new THREE.CylinderGeometry(0.03, 0.03, 0.007, 20), BRONCE, [0, 0, 0], [1, 1, 1], [PI / 2, 0, 0]))();

export const PORTES = {
  /* ---- Los de las islas, con su farol ---- */
  /** Tila: la dueña de casa. El farol abajo, y saluda con todo el brazo. */
  tila: { farol: true, cuadro(s) {
    const k = cada(s, 5.5, 2.6), a = sin(s * 9) * 0.09 * k;
    return { der: { en: [-0.2, 1.0, 0.2], eje: ASA }, izq: { en: va([0.09, 1.07, 0.2], [0.3 + a, 1.72, 0.08], k), palma: va([-0.4, 0, -1], ADELANTE, k) }, torso: [0, 0, -0.05 * k + sin(s * 1.6) * 0.02], mira: [-0.04, 0.06] };
  } },
  /** Ormo: el farero. La luz bien alta, la otra mano atrás y la vista lejos. */
  ormo: { farol: true, cuadro(s) {
    const g = sin(s * 0.4) * 0.32;
    return { der: { en: [-0.27, 1.76, 0.2], eje: ASA }, izq: { en: ESPALDA, palma: [0, 0, -1] }, torso: [-0.05, g, 0.03], mira: [-0.1, g * 0.7] };
  } },
  /** Pipa: no se queda quieta. Se rasca la cabeza y se le ocurre algo. */
  pipa: { farol: true, cuadro(s) {
    const u = s % 5, k = suave((u - 2.4) * 5) * suave((5 - u) * 4), rasca = (1 - k) * sin(s * 13) * 0.016;
    return { der: { en: [-0.25, 1.0 + k * 0.1, 0.16 + k * 0.1], eje: ASA }, izq: { en: va([0.115, 1.63 + rasca, 0.02], [0.22, 1.83, 0.16], k), palma: va([-1, 0, 0], ADELANTE, k) }, torso: [entre(0.07, -0.06, k), entre(0.1, -0.05, k), entre(0.05, 0, k)], mira: [entre(0.2, -0.22, k), entre(-0.2, 0.1, k)], salta: k * Math.abs(sin(s * 7)) * 0.05 };
  } },
  /** Lirio: escucha. La mano en la oreja, el cuerpo ladeado y el farol lejos, para que no zumbe. */
  lirio: { farol: true, cuadro(s) {
    const m = sin(s * 0.8);
    return { der: { en: [-0.42, 1.14 + m * 0.02, 0.14], eje: ASA }, izq: { en: [0.135, 1.56, 0.05], palma: ADELANTE }, torso: [0.05, 0.16, -0.13 + m * 0.02], mira: [0.1, -0.32 + m * 0.05] };
  } },
  /** Casilda: espera a alguien. Alza la lámpara y se hace visera con la mano. */
  casilda: { farol: true, cuadro(s) {
    const g = sin(s * 0.55) * 0.3;
    return { der: { en: [-0.2, 1.5, 0.38], eje: ASA }, izq: { en: [0.07, 1.6, 0.19], palma: [-0.2, -1, 0.1] }, torso: [0.2, g * 0.6, 0], mira: [-0.2, g * 0.5] };
  } },
  /** Baltasar: vende. Los brazos bien abiertos, y una reverencia. */
  baltasar: { farol: true, cuadro(s) {
    const k = cada(s, 6.5, 2.2, 0.6), m = sin(s * 1.5) * 0.03;
    return { der: { en: va([-0.5, 1.36 + m, 0.2], [-0.42, 1.2, 0.02], k), eje: ASA }, izq: { en: va([0.52, 1.4 - m, 0.2], [0.02, 1.1, 0.24], k), palma: va(ARRIBA, [0, 0, -1], k) }, torso: [entre(-0.06, 0.5, k), 0, 0], mira: [entre(-0.08, 0.1, k), 0] };
  } },
  /** Ámbar: cuida flores. Agachada, con la luz al ras y una palma que tantea la tierra. */
  ambar: { farol: true, cuadro(s) {
    const a = s * 1.1, k = cada(s, 7, 2, 0.5);
    return { der: { en: [-0.2, 0.96, 0.34], eje: ASA }, izq: { en: va([0.13 + cos(a) * 0.05, 0.93, 0.4 + sin(a) * 0.04], [0.14, 1.4, 0.32], k), palma: va(ABAJO, ARRIBA, k) }, torso: [entre(0.36, 0.08, k), 0.1, 0], mira: [entre(0.34, 0, k), 0.15] };
  } },
  /* ---- Quienes mandan ---- */
  /** La Corona: las dos manos en el pomo del mandoble. */
  reina: { piso: mandoble, cuadro(s) {
    const g = cada(s, 7, 2.4, 0.7) * 0.3;
    return { der: { en: [-0.02, 1.05, 0.3], palma: ABAJO }, izq: { en: [0.025, 1.085, 0.3], palma: ABAJO }, torso: [-0.03, 0, 0], mira: [-0.12, g] };
  } },
  /** Voltaje: antebrazos a escuadra y movimientos a saltos, como una aguja. */
  nucleo: { cuadro(s) {
    const t = Math.floor(s * 1.4), salto = (n: number) => sin(n * 12.9) , k = suave((s * 1.4 - t) * 6), g = entre(salto(t - 1), salto(t), k), alza = entre(salto((t - 1) * 1.7), salto(t * 1.7), k) * 0.09;
    return { der: { en: [-0.25, 1.17 + alza, 0.3], palma: ARRIBA }, izq: { en: [0.25, 1.17 - alza, 0.3], palma: ARRIBA }, torso: [0, 0, 0], mira: [-0.02, g * 0.45] };
  } },
  /** Cañón: un pulgar en el cinto y el reloj abierto en la otra. */
  anden: { util: reloj, cuadro(s) {
    const k = cada(s, 6, 3.4, 0.5);
    return { der: { en: va([-0.17, 1.08, 0.24], [-0.1, 1.27, 0.3], k), palma: [0, 1, -0.2] }, util: { eje: [0, 1, entre(0, -0.45, k)], frente: ADELANTE }, izq: { en: [0.15, 1.0, 0.13], palma: [-0.3, 0, -1] }, torso: [-0.04, -0.12, 0.06], mira: [entre(-0.05, 0.4, k), entre(0.25, -0.1, k)] };
  } },
  /** Selva: colgada de su bastón, con la oreja puesta en el piso. */
  liana: { piso: baston, cuadro(s) {
    const m = sin(s * 0.7);
    return { der: { en: [-0.165, 1.1, 0.27], eje: ARRIBA }, izq: { en: [-0.155, 1.22, 0.265], eje: ARRIBA }, torso: [0.24, -0.12, 0.09 + m * 0.03], mira: [0.05, 0.35 + m * 0.15] };
  } },
  /** Noche: un brazo cruza la capa hasta el mentón; el otro invita a pasar. */
  vigilia: { cuadro(s) {
    const k = cada(s, 7, 3.6, 0.9);
    return { der: { en: va([0.06, 1.38, 0.25], [0.02, 1.27, 0.24], k), palma: [0, -0.3, -1] }, izq: { en: va([0.2, 1.02, 0.12], [0.49, 1.3, 0.27], k), palma: va([-1, 0, 0], ARRIBA, k) }, torso: [-0.05, 0.22, 0], mira: [entre(0.12, -0.08, k), -0.16] };
  } },
  /** Escarcha: los dos puños en la cadera, el pecho afuera, y cada tanto una carcajada. */
  jarl: { cuadro(s) {
    const r = cada(s, 6.5, 2.2, 0.4), ja = r * Math.abs(sin(s * 11)) * 0.05;
    return { der: { en: [-0.225, 1.0, 0.03], palma: [1, 0, -0.3] }, izq: { en: [0.225, 1.0, 0.03], palma: [-1, 0, -0.3] }, torso: [-0.02 - r * 0.03 + ja, sin(s * 0.5) * 0.1, 0], mira: [-0.08 - r * 0.28, sin(s * 0.5) * 0.25] };
  } },
  /** Palmares: puño en la cadera y el sable hacia donde hay que ir. */
  capitan: { util: sable, largo: true, cuadro(s) {
    const m = sin(s * 0.9), eje: Tres = [-0.5, 0.42 + m * 0.05, 0.85];
    return { der: { en: [-0.38, 1.42 + m * 0.012, 0.3], eje }, util: { eje, frente: ABAJO }, izq: { en: CADERA, palma: [-1, 0, -0.3] }, torso: [-0.06, -0.26, 0.05], mira: [-0.06, -0.2] };
  } },
  /** Tinta: dibuja en el aire, con el pincel de un brazo de largo. */
  vineta: { util: pincel, largo: true, cuadro(s) {
    const a = s * 1.7, x = cos(a) * 0.12, y = sin(a * 2) * 0.09, eje: Tres = [-0.1 + x * 2.2, 0.55 + y * 2.5, 1];
    return { der: { en: [-0.24 + x, 1.32 + y, 0.32], eje }, util: { eje, frente: ARRIBA }, izq: { en: ESPALDA, palma: [0, 0, -1] }, torso: [-0.05, x * 0.8, -x * 0.3], mira: [-0.1 - y, x * 2 - 0.12] };
  } },
  /** Umbría: le susurra a un hongo que lleva en la palma. */
  micelio: { otro: hongo, cuadro(s) {
    const k = cada(s, 6, 3, 0.7);
    return { der: { en: [-0.02, 1.4 - k * 0.02, 0.24], palma: [1, 0, -0.2] }, izq: { en: [0.14, 1.23 + k * 0.05, 0.29], palma: ARRIBA }, otro: { eje: [sin(s * 1.3) * 0.12, 1, 0], frente: ADELANTE }, torso: [0.2, 0.12, 0.07], mira: [0.2, entre(0.1, 0.3, k)] };
  } },
  /** Prisma: mira el cielo a través de una piedra. */
  cenit: { util: cristal, cuadro(s) {
    const m = sin(s * 0.6);
    return { der: { en: [-0.2 + m * 0.05, 1.72, 0.26], palma: ARRIBA }, util: { eje: [m * 0.15, 1, 0], frente: [sin(s * 0.8), 0, cos(s * 0.8)] }, izq: { en: [0.3, 1.08, 0.24], palma: ARRIBA }, torso: [0.01, m * 0.12 - 0.06, 0], mira: [-0.42, -0.2] };
  } },
  /** Valle Cerezo: sirve el té desde bien alto, sin volcar una gota. */
  hanae: { util: tetera, otro: tacita, cuadro(s) {
    const k = cada(s, 6.5, 3.6, 0.8);
    return { der: { en: va([-0.12, 1.15, 0.28], [-0.1, 1.5, 0.28], k), eje: ADELANTE }, util: { eje: [0, 1, k * 0.8], frente: va(ADELANTE, [0.75, 0, 0.5], k) }, izq: { en: [0.09, 1.02, 0.33], palma: ARRIBA }, otro: { eje: ARRIBA, frente: ADELANTE }, torso: [0.06 + k * 0.05, 0, 0], mira: [entre(0.12, 0.34, k), 0.08] };
  } },
  /** Tierra Brasa: la maza al hombro y el otro puño en la cadera. */
  ascua: { util: maza, largo: true, cuadro(s) {
    const k = cada(s, 5, 0.9, 0.25), eje = va([-0.12, 0.86, -0.55], [-0.12, 1, -0.32], k);
    return { der: { en: [-0.2, 1.25 + k * 0.04, 0.2], eje }, util: { eje, frente: [0, 0.55, 0.86] }, izq: { en: CADERA, palma: [-1, 0, -0.3] }, torso: [-0.05, 0.14, -0.05], mira: [-0.05, -0.1] };
  } },
  /** Bosque: protege una llama con la mano. */
  vela: { otro: vela, cuadro(s) {
    const m = sin(s * 0.9) * 0.015;
    return { der: { en: [-0.05, 1.3 + m, 0.35], palma: [1, 0, -0.35] }, izq: { en: [0.06, 1.12 + m, 0.31], palma: ARRIBA }, otro: { eje: ARRIBA, frente: ADELANTE }, torso: [0.1, 0, m], mira: [0.28, 0.05] };
  } },
  /** Hongos: descalza y en silencio, con un dedo en la boca y una palma hacia el suelo. */
  escucha: { cuadro(s) {
    const m = sin(s * 0.8);
    return { der: { en: [-0.005, 1.385, 0.225], palma: [1, 0, -0.2] }, izq: { en: [0.38, 0.98 + m * 0.03, 0.2], palma: ABAJO }, torso: [0.1, 0.1, 0.08], mira: [0.12, 0.25 + m * 0.1] };
  } },
  /* ---- Los que mueven la historia ---- */
  /** La Costurera: puntadas de un brazo de largo, en una tela que no se ve. */
  costurera: { util: agujon, otro: carretel, largo: true, cuadro(s) {
    const u = vuelta(s, 3.4), k = u < 0.55 ? suave(u / 0.55) : 1 - suave((u - 0.55) / 0.45), eje: Tres = [entre(0.8, -0.35, k), entre(-0.5, 0.95, k), 0.35];
    return { der: { en: va([-0.05, 1.12, 0.36], [-0.36, 1.62, 0.24], k), eje }, util: { eje, frente: ADELANTE }, izq: { en: [0.21, 1.1, 0.27], palma: ARRIBA }, otro: { eje: ARRIBA, frente: ADELANTE }, torso: [0.06, entre(0.12, -0.16, k), 0], mira: [entre(0.25, -0.18, k), entre(0.05, -0.3, k)] };
  } },
  /** Nadie: un traje colgado de su percha. Cada tanto, un tirón lo endereza. */
  percha: { cuadro(s) {
    const t = cada(s, 5.2, 0.7, 0.12), m = sin(s * 1.1);
    return { der: { en: va([-0.36, 1.16 + m * 0.012, 0.13], [-0.42, 1.3, 0.12], t), palma: ABAJO }, izq: { en: va([0.36, 1.16 - m * 0.012, 0.13], [0.42, 1.3, 0.12], t), palma: ABAJO }, torso: [entre(0.17, -0.04, t), m * 0.1, m * 0.05], mira: [entre(0.38, -0.05, t), entre(0.3, 0, t)] };
  } },
  /** Nadie, por atacar: se abre como una capa. */
  acecha: { cuadro(s) {
    const m = sin(s * 21) * 0.012;
    return { der: { en: [-0.44, 1.68 + m, 0.2], palma: [0, -0.4, 1] }, izq: { en: [0.44, 1.68 - m, 0.2], palma: [0, -0.4, 1] }, torso: [0.16, 0, 0], mira: [0.05, m * 3] };
  } },
  /** Retazo, con lugar: se abraza al abrigo nuevo. */
  abrigo: { cuadro(s) {
    const m = sin(s * 0.9);
    return { der: { en: [0.02, 1.27, 0.215], palma: [0.2, 0, -1] }, izq: { en: [-0.01, 1.17, 0.225], palma: [-0.2, 0, -1] }, torso: [0.08, m * 0.09, m * 0.05], mira: [0.2 + m * 0.05, 0.14] };
  } },
  /** El mago del Círculo: una mano sostiene la varita sin tocarla y la otra llama al cielo. */
  circulo: { cuadro(s) {
    const m = sin(s * 1.3) * 0.02;
    return { der: { en: [-0.36, 1.12 + m, 0.27], palma: ARRIBA }, izq: { en: [0.36, 1.66 - m, 0.16], palma: ARRIBA }, torso: [-0.07, 0.12, 0.03], mira: [0.06, -0.1] };
  } },
  /** El mago, juntando luz: las dos manos bajo lo que va a tirar. */
  conjura: { cuadro(s) {
    const m = sin(s * 17) * 0.01;
    return { der: { en: [-0.4, 1.7 + m, 0.27], palma: [0, 0.7, 0.7] }, izq: { en: [-0.02, 1.7 - m, 0.33], palma: [-0.7, 0.4, 0.4] }, torso: [-0.1, -0.2, 0.04], mira: [-0.05, 0.1] };
  } },
  /** El Barón Cardo: manos atrás, pecho afuera, y un dedo que acusa. */
  baron: { cuadro(s) {
    const k = cada(s, 6, 2, 0.3), a = sin(s * 8) * 0.025 * k;
    return { der: { en: va([-0.05, 1.03, -0.2], [-0.15, 1.45 + a, 0.48], k), palma: va([0, 0, -1], [1, 0, 0], k) }, izq: { en: ESPALDA, palma: [0, 0, -1] }, torso: [entre(-0.11, 0.08, k), entre(0, 0.18, k), 0], mira: [entre(-0.2, 0, k), entre(0.1, -0.12, k)] };
  } },
  /** Pía Urraca: tira una moneda y la ataja sin mirarla. */
  pia: { suelto: moneda, cuadro(s) {
    const u = vuelta(s, 1.5), vuela = Math.min(1, u / 0.6), alto = 4 * vuela * (1 - vuela), toca = u < 0.08 || u > 0.55 ? 0.02 : 0;
    return { suelto: [-0.2, 1.24 + alto * 0.42, 0.29], der: { en: [-0.2, 1.19 + toca, 0.28], palma: ARRIBA }, izq: { en: CADERA, palma: [-1, 0, -0.3] }, torso: [-0.03, 0.12, 0.08], mira: [-0.02, 0.3 * suave(sin(s * 0.5) * 3)] };
  } },
  /** El Caballero Gris: de costado, con la capa cerrada en el pecho, y cada tanto mira por encima del hombro. */
  gris: { cuadro(s) {
    const k = cada(s, 7, 2.6, 0.5);
    return { der: { en: [0.02, 1.3, 0.185], palma: [0, 0, -1] }, izq: { en: [0.2, 0.92, -0.06], palma: [-1, 0, 0] }, torso: [0.03, -0.42, 0], mira: [0.06, entre(0.4, -0.5, k)] };
  } },
} as const satisfies Record<string, Porte>;

export type IdPorte = keyof typeof PORTES | keyof typeof GESTOS;
export const MOVIMIENTOS: Readonly<Record<IdPorte, Porte>> = { ...GESTOS, ...PORTES };

/** Quién lleva cada uno, por su id. */
const DE_QUIEN: Readonly<Record<string, IdPorte>> = {
  tila: 'tila', ormo: 'ormo', pipa: 'pipa', lirio: 'lirio', casilda: 'casilda', baltasar: 'baltasar', ambar: 'ambar',
  'costura-senor': 'cose', 'selva-senor': 'liana', 'noche-senor': 'vigilia', 'escarcha-senor': 'jarl', 'palmares-senor': 'capitan', 'tinta-senor': 'vineta', 'umbria-senor': 'micelio', 'prisma-senor': 'cenit', 'cerezo-senor': 'hanae', 'brasa-senor': 'ascua',
  'costurera': 'costurera', 'nadie': 'percha', 'retazo-cosido': 'abrigo', 'mago-circulo': 'circulo', 'corte-cardo': 'baron', 'corte-pia': 'pia', 'corte-gris': 'gris', 'corte-aldara': 'reina',
};
/** Quien manda en cada ciudad, por su tierra. */
const DE_CUSTODIA: Readonly<Record<string, IdPorte>> = { corona: 'reina', voltaje: 'nucleo', vapor: 'anden', selva: 'liana', noche: 'vigilia', palmares: 'capitan', tinta: 'vineta', escarcha: 'jarl', bosque: 'vela', cerezos: 'hanae', hongos: 'escucha', prisma: 'cenit', volcan: 'ascua' };
export const porteDe = (p: { id: string; bioma: string }): IdPorte | null => (p.id === 'custodia' ? DE_CUSTODIA[p.bioma] : DE_QUIEN[p.id]) ?? null;
