import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, miembro, paño, par, piel, torso } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { como } from '../../render/materias';
import type { Tela } from '../../render/brazo';
import { pieza, unir } from '../../render/piezas';
import { CABEZA, conRodilleras, cara, pantalon, pecho, prenda, TRONCO, type Ropa } from '../habitantes/persona';
import type { Traje } from '../ropa/viva';
import type { Rol } from './reglas';
import { COBRE, COBRIZO, CUERO as CORREA, deChapa, deGuardia, deImanes, ESTANO, HIERRO, HIERRO_OSCURO, MARFIL, SOL, VAPOR, VERDE, VERDIN, VERDIN_OSCURO } from './trajes-metal';

export const HILO = '#74e0cc';
/* ---- Quien hila ---- */
const TINTA = '#33254a', LINO = '#efe3cb', CIRUELA = '#7d3f66', BOTON = '#1c1626', GUANTE = como('cuero', '#4a3566');
/** Puntadas en rombos, como un acolchado. `a` es el ángulo o el costado, y `b`, la altura. */
const rombos = (a: number, b: number, fino = 0.1): boolean => { const f = (v: number) => Math.abs(v - Math.round(v)); return f(a + b) < fino || f(a - b) < fino; };

/** Un hilo que baja en zigzag por el pecho. Con su espejo, cierra el traje como un cordón. */
const cruzado = (): THREE.BufferGeometry => piel(miembro(Array.from({ length: 41 }, (_, i): [number, number, number, number] => {
  const t = i / 40, x = 0.088 * (Math.abs(((t * 5) % 2) - 1) * 2 - 1), y = 1.325 - t * 0.33;
  return [x, y, pecho(x, y, 0.0065), 0.0042];
}), 7, 120), HILO, 0);
/** Cruces de hilo sobre un botón grande. */
const ojo = (): THREE.BufferGeometry => unir(
  pieza(new THREE.CylinderGeometry(0.0255, 0.0255, 0.008, 22), LINO, [0.033, 0.12, cara(0.033, 0.12) + 0.009], [1, 1, 1], [Math.PI / 2 - 0.08, 0, -0.3]),
  pieza(new THREE.CylinderGeometry(0.019, 0.019, 0.009, 22), BOTON, [0.0333, 0.12, cara(0.033, 0.12) + 0.0098], [1, 1, 1], [Math.PI / 2 - 0.08, 0, -0.3]),
  ...[0.78, -0.78].map((g) => pieza(new THREE.BoxGeometry(0.022, 0.0035, 0.003), HILO, [0.0338, 0.12, cara(0.033, 0.12) + 0.0148], [1, 1, 1], [0, 0.3, g])),
);
/** El traje entero: capucha con ojos de botón, torso acolchado con una aguja enhebrada y botas altas. */
function deHilos(): Ropa {
  return {
    tela: 'seda',
    cabeza: [
      estampa(torso(CABEZA.map(([y, z, a, f]) => [y, z, a + 0.007, f + 0.007]), 40, 34), (x, y, z) => (Math.abs(x) < 0.0028 ? HILO : z > 0.02 && y < 0.075 ? CIRUELA : TINTA), 0.05, 'trajes-6'),
      ...par(ojo()),
    ],
    ropa: [
      prenda((x, y, z) => { const a = Math.atan2(x, z) / Math.PI; return y > 1.33 || y < 0.89 ? CIRUELA : Math.abs(a) > 0.36 && Math.abs(a) < 0.64 ? CIRUELA : TINTA; }, 0.004, 0, 'trajes-5'),
      ...par(cruzado()),
      // La aguja en el pecho, cruzada, con su hebra.
      pieza(new THREE.CylinderGeometry(0.0045, 0.0015, 0.2, 8), LINO, [0, 1.2, pecho(0, 1.2, 0.012)], [1, 1, 1], [0, 0, -0.75]),
      pieza(new THREE.TorusGeometry(0.0105, 0.0032, 6, 14), LINO, [0.074, 1.28, pecho(0.07, 1.28, 0.012)], [0.7, 1.3, 1], [0, 0.3, -0.75]),
      pieza(new THREE.TorusGeometry(0.152, 0.011, 8, 30), LINO, [0, 0.95, 0], [1.02, 0.77, 1.6], [Math.PI / 2, 0, 0]),
      piel(en(new THREE.SphereGeometry(0.026, 14, 10), [0, 0.95, 0.128], [1, 1, 0.6]), (x, y) => (Math.sin((x + y) * 420) > 0.3 ? HILO : LINO), 0),
    ],
    piernas: pantalon((y) => (Math.abs(y - 0.46) < 0.012 || Math.abs(y - 0.62) < 0.008 ? HILO : TINTA), CIRUELA, 0.4),
    manga: TINTA, puno: CIRUELA,
  };
}
/** Lo que se ve en los brazos: mangas con puntadas y guantes. */
const telaDeHilos = (): Tela & { piel: Color } => ({ manga: (x, y, z) => (rombos((Math.atan2(y, x) / Math.PI) * 3, z * 7, 0.09) ? HILO : TINTA), puno: CIRUELA, costura: HILO, corta: false, tela: 'seda', piel: GUANTE });

/* ---- Coloso ---- */
const PIEDRA = como('mate', '#5d6168'), PIEDRA_OSCURA = como('mate', '#43474e'), BRASA = '#ff9d4d', CUERO = como('cuero', '#6b4630');
/** Una grieta encendida que sigue el pecho por esos puntos. */
const grieta = (color: Color, grueso: number, ...puntos: readonly (readonly [number, number])[]): THREE.BufferGeometry => piel(miembro(puntos.flatMap(([x, y], i): [number, number, number, number][] => {
  const [a, b] = puntos[i + 1] ?? [x, y], n = i < puntos.length - 1 ? 5 : 1;
  return Array.from({ length: n }, (_, q) => { const u = x + ((a - x) * q) / n, v = y + ((b - y) * q) / n; return [u, v, pecho(u, v, 0.02), grueso]; });
}), 6, puntos.length * 10), color, 0);
/** Placas de piedra sobre cuero, con un corazón encendido y las grietas que le salen. */
function dePiedra(): Ropa {
  const losa = (x: number, y: number, a: number, h: number, giro = 0) => piel(en(new THREE.BoxGeometry(a, h, 0.03, 3, 3, 1), [x, y, pecho(x, y, 0.008)], [1, 1, 1], [0, x * 4, giro]), x > 0.05 ? PIEDRA_OSCURA : PIEDRA, 0.16);
  return {
    tela: 'mate',
    cabeza: [
      estampa(torso(CABEZA.map(([y, z, a, f]) => [y, z, a + 0.012, f + 0.012]), 40, 34), (_x, y) => (y > 0.14 ? PIEDRA_OSCURA : PIEDRA), 0.16, 'trajes-4'),
      // Cejas de roca y dos rendijas encendidas.
      ...par(piel(en(new THREE.BoxGeometry(0.06, 0.02, 0.03), [0.034, 0.142, cara(0.034, 0.142) + 0.012], [1, 1, 1], [0, 0.3, 0.16]), PIEDRA_OSCURA, 0.1)),
      ...par(pieza(new THREE.BoxGeometry(0.034, 0.012, 0.006), BRASA, [0.032, 0.119, cara(0.032, 0.119) + 0.014], [1, 1, 1], [0, 0.32, 0.12])),
      piel(en(new THREE.BoxGeometry(0.07, 0.03, 0.03), [0, 0.028, cara(0, 0.03) + 0.008]), PIEDRA_OSCURA, 0.12),
    ],
    ropa: [
      prenda((_x, y) => (y < 0.9 ? CUERO : PIEDRA_OSCURA), 0.012, 0, 'trajes-3'),
      ...par(losa(0.066, 1.25, 0.12, 0.13, 0.05)), ...par(losa(0.05, 1.11, 0.085, 0.09)), ...par(losa(0.045, 1.01, 0.075, 0.08)),
      ...par(piel(en(new THREE.IcosahedronGeometry(0.088, 1), [0.2, 1.335, 0], [1.15, 0.85, 1.1]), PIEDRA, 0.2)),
      ...par(piel(en(new THREE.IcosahedronGeometry(0.045, 0), [0.225, 1.4, 0.01], [1, 0.9, 1]), PIEDRA_OSCURA, 0.12)),
      pieza(new THREE.IcosahedronGeometry(0.038, 0), BRASA, [0, 1.19, pecho(0, 1.19, 0.03)], [1, 1.2, 0.6]),
      grieta(BRASA, 0.0055, [0.02, 1.21], [0.05, 1.25], [0.06, 1.3], [0.095, 1.315]), grieta(BRASA, 0.0055, [-0.02, 1.2], [-0.055, 1.225], [-0.09, 1.215], [-0.11, 1.26]), grieta(BRASA, 0.0055, [0, 1.16], [0.012, 1.1], [-0.014, 1.04], [0.006, 0.97]),
      pieza(new THREE.TorusGeometry(0.16, 0.018, 8, 30), CUERO, [0, 0.95, 0], [1.02, 0.79, 1.6], [Math.PI / 2, 0, 0]),
    ],
    piernas: conRodilleras(pantalon((y) => (y > 0.6 ? CUERO : Math.abs(y - 0.5) < 0.012 ? BRASA : PIEDRA_OSCURA), PIEDRA, 0.34), par(piel(en(new THREE.IcosahedronGeometry(0.062, 1), [0.09, 0.5, 0.034], [1, 1.1, 0.8]), PIEDRA, 0.18))),
    manga: PIEDRA_OSCURA, puno: PIEDRA,
  };
}

/* ---- Centella ---- */
const NOCHE = '#22345f', CIELO = '#4d6f96', LATON = como('metal', '#e6b84a'), LUZ = '#fff0a0', CAPA = '#6a5490';
/** Cae de los hombros y se abre abajo. */
const capa = (): THREE.BufferGeometry => estampa(paño(18, 30, (u, v) => {
  const a = (v - 0.5) * 2, ancho = 0.15 + u * 0.15, onda = Math.cos(a * 11) * 0.02 * u;
  return [a * ancho, 1.375 - u * 1.02 - Math.abs(a) * 0.02 * u, -0.095 - Math.sin(Math.min(1, u * 2.2) * Math.PI * 0.5) * 0.06 - u * 0.07 + Math.abs(a) ** 3 * 0.07 + onda];
}), (_x, y) => (y < 0.4 ? LATON : CAPA), 0.07, 'trajes-2');
/** Azul de noche con un rayo de latón, vincha y capa. */
function deRayo(): Ropa {
  const [, , an, fo] = TRONCO[4]!;
  return {
    tela: 'seda',
    cabeza: [
      estampa(torso(CABEZA.map(([y, z, a, f]) => [y, z, a + 0.008, f + 0.008]), 40, 34), (_x, y) => (y < 0.085 ? CIELO : NOCHE), 0.05, 'trajes-1'),
      // La vincha con su rayo, y los ojos que brillan.
      pieza(new THREE.TorusGeometry(0.086, 0.0075, 8, 34), LATON, [0, 0.166, -0.002], [1, 1.2, 1.5], [Math.PI / 2, 0, 0]),
      ...[[0.008, 0.192, 0.5], [-0.004, 0.17, -0.7], [0.004, 0.15, 0.5]].map(([x, y, g]) => pieza(new THREE.BoxGeometry(0.011, 0.03, 0.007), LUZ, [x!, y!, cara(0, y!) + 0.02], [1, 1, 1], [0, 0, -g!])),
      ...par(pieza(new THREE.SphereGeometry(0.015, 14, 10), LUZ, [0.031, 0.119, cara(0.031, 0.119) + 0.004], [1.35, 0.7, 0.6], [0, 0.3, 0.15])),
    ],
    ropa: [
      prenda((x, y, z) => (y > 1.33 || y < 0.885 ? LATON : Math.abs(Math.atan2(x, z)) > 1.05 && Math.abs(Math.atan2(x, z)) < 2.1 ? CIELO : NOCHE), 0.006, 0, 'trajes-0'),
      grieta(LATON, 0.013, [0.055, 1.31], [-0.03, 1.18], [0.034, 1.165], [-0.045, 1.0]), grieta(LUZ, 0.007, [0.055, 1.312], [-0.03, 1.182], [0.034, 1.167], [-0.045, 1.002]),
      ...par(piel(en(new THREE.SphereGeometry(0.062, 18, 12), [an + 0.022, 1.335, 0], [1.1, 0.62, fo * 9]), LATON, 0.06)),
      pieza(new THREE.TorusGeometry(0.153, 0.012, 8, 30), LATON, [0, 0.95, 0], [1.02, 0.77, 1.6], [Math.PI / 2, 0, 0]),
      capa(),
    ],
    piernas: pantalon((y) => (Math.abs(y - 0.4) < 0.014 ? LATON : NOCHE), CIELO, 0.38),
    manga: NOCHE, puno: LATON,
  };
}

/** Cómo se ve cada rol: de cuerpo entero y en los brazos. */
export const TRAJES: Readonly<Record<Rol, Pick<Traje, 'armar' | 'tela' | 'ancho'>>> = {
  hilo: { armar: deHilos, tela: telaDeHilos },
  coloso: { armar: dePiedra, ancho: 1.22, tela: () => ({ manga: (x, y, z) => (Math.sin(z * 26 + Math.atan2(y, x) * 2) > 0.94 ? BRASA : PIEDRA_OSCURA), puno: PIEDRA, costura: BRASA, corta: false, tela: 'mate', piel: '#777b82' }) },
  centella: { armar: deRayo, tela: () => ({ manga: (_x, _y, z) => ((z * 6) % 1 < 0.12 ? LATON : NOCHE), puno: LATON, costura: LUZ, corta: false, tela: 'seda', piel: '#5a7ea6' }) },
  armazon: { armar: deChapa, ancho: 1.1, tela: () => ({ manga: (_x, _y, z) => ((z * 7) % 1 < 0.14 ? COBRE : (z * 7) % 1 < 0.2 ? VAPOR : VERDIN_OSCURO), puno: COBRE, costura: COBRE, corta: false, tela: 'loza', piel: VERDIN }) },
  baluarte: { armar: deGuardia, ancho: 1.06, tela: () => ({ manga: (_x, _y, z) => ((z * 4) % 1 < 0.1 ? SOL : VERDE), puno: CORREA, costura: MARFIL, corta: false, piel: '#a5764f' }) },
  iman: { armar: deImanes, tela: () => ({ manga: (x, y, z) => (Math.sin(z * 30 + Math.atan2(y, x)) > 0.9 ? COBRIZO : HIERRO), puno: HIERRO_OSCURO, costura: ESTANO, corta: false, piel: '#6b7380' }) },
};
