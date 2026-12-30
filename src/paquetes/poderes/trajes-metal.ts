import * as THREE from 'three';
import type { Color } from '../../motor/tipos';
import { en, miembro, paño, par, piel, torso } from '../../render/animales';
import { estampa } from '../../render/estampa';
import { como } from '../../render/materias';
import { pieza, vuelta } from '../../render/piezas';
import { cuelga } from '../habitantes/talle';
import { CABEZA, conRodilleras, cara, pantalon, pecho, prenda, type Ropa } from '../habitantes/persona';

type G = THREE.BufferGeometry;
const capucha = (mas: number, tono: Parameters<typeof piel>[1], variacion = 0.05): G => piel(torso(CABEZA.map(([y, z, a, f]) => [y, z, a + mas, f + mas]), 40, 34), tono, variacion);
const cinto = (color: Color, grueso = 0.014): G => pieza(new THREE.TorusGeometry(0.155, grueso, 8, 30), color, [0, 0.95, 0], [1.02, 0.78, 1.6], [Math.PI / 2, 0, 0]);
const remache = (x: number, y: number, afuera: number, color: Color): G => pieza(new THREE.SphereGeometry(0.0085, 8, 6), color, [x, y, pecho(x, y, afuera)], [1, 1, 0.6]);

const nariz = (color: Color): G => pieza(new THREE.BoxGeometry(0.018, 0.075, 0.03), color, [0, 0.106, cara(0, 0.1) + 0.012], [1, 1, 1], [-0.12, 0, 0]);

/* ---- Armazón ---- */
export const VERDIN = como('metal', '#3f8f86'), VERDIN_OSCURO = como('metal', '#2a5f5c'), COBRE = como('metal', '#c07a45'), VAPOR = '#8ff0ea', HOLLIN = como('hierro', '#30343a');
/** Cobre y verdín: casco de buzo con una ventana redonda, caldera en el pecho y dos tubos en la espalda. */
export function deChapa(): Ropa {
  const placa = (x: number, y: number, a: number, h: number) => piel(en(new THREE.BoxGeometry(a, h, 0.026, 3, 3, 1), [x, y, pecho(x, y, 0.01)], [1, 1, 1], [0, x * 4, 0]), VERDIN, 0.08);
  return {
    tela: 'loza',
    cabeza: [
      capucha(0.016, (_x, y) => (y < 0.03 ? COBRE : VERDIN)),
      // La ventana, con su aro y sus tornillos.
      pieza(new THREE.CylinderGeometry(0.05, 0.05, 0.014, 26), VAPOR, [0, 0.112, cara(0, 0.112) + 0.014], [1, 1, 1], [Math.PI / 2 - 0.05, 0, 0]),
      pieza(new THREE.TorusGeometry(0.053, 0.0105, 10, 30), COBRE, [0, 0.112, cara(0, 0.112) + 0.02], [1, 1, 1], [-0.05, 0, 0]),
      ...vuelta(6, (c, s) => pieza(new THREE.SphereGeometry(0.0062, 8, 6), HOLLIN, [c * 0.053, 0.112 + s * 0.053, cara(0, 0.112) + 0.031])),
      ...par(pieza(new THREE.CylinderGeometry(0.03, 0.034, 0.03, 16), COBRE, [0.094, 0.11, 0.0], [1, 1, 1], [0, 0, Math.PI / 2])),
      pieza(new THREE.TorusGeometry(0.075, 0.012, 8, 26, Math.PI), COBRE, [0, 0.165, 0], [0.5, 1, 1.1], [0, Math.PI / 2, 0]),
    ],
    ropa: [
      prenda((_x, y) => (y > 1.32 ? COBRE : y < 0.9 ? HOLLIN : VERDIN_OSCURO), 0.012, 0, 'trajes-metal-5'),
      ...par(placa(0.082, 1.27, 0.1, 0.1)), ...par(placa(0.055, 1.05, 0.095, 0.11)),
      ...par(remache(0.115, 1.305, 0.03, COBRE)), ...par(remache(0.05, 1.305, 0.03, COBRE)), ...par(remache(0.09, 1.09, 0.03, COBRE)), ...par(remache(0.09, 1.01, 0.03, COBRE)),
      // La caldera: un ojo de luz con su aro.
      pieza(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 24), VAPOR, [0, 1.18, pecho(0, 1.18, 0.024)], [1, 1, 1], [Math.PI / 2, 0, 0]),
      pieza(new THREE.TorusGeometry(0.041, 0.01, 10, 28), COBRE, [0, 1.18, pecho(0, 1.18, 0.028)]),
      ...par(estampa(en(new THREE.SphereGeometry(0.076, 20, 14), [0.196, 1.33, 0], [1.05, 0.82, 1.05]), (_x, y) => (y < 1.305 ? COBRE : VERDIN), 0.06, 'trajes-metal-4')),
      ...par(pieza(new THREE.CylinderGeometry(0.036, 0.042, 0.3, 16), COBRE, [0.062, 1.17, -0.158])),
      ...par(pieza(new THREE.SphereGeometry(0.036, 14, 8), VERDIN, [0.062, 1.32, -0.158])),
      ...par(pieza(new THREE.CylinderGeometry(0.03, 0.05, 0.06, 16), HOLLIN, [0.062, 1.0, -0.158])),
      cinto(COBRE),
    ],
    piernas: conRodilleras(pantalon((y) => (Math.abs(y - 0.62) < 0.012 ? COBRE : y > 0.62 ? HOLLIN : VERDIN_OSCURO), COBRE, 0.3), par(piel(en(new THREE.SphereGeometry(0.056, 16, 12), [0.09, 0.5, 0.034], [1, 1.15, 0.8]), VERDIN, 0.06))),
    manga: VERDIN_OSCURO, puno: COBRE,
  };
}

/* ---- Baluarte ---- */
export const VERDE = '#2f6b4f', VERDE_OSCURO = '#214a3a', MARFIL = como('loza', '#efe4c8'), SOL = como('metal', '#e9b949'), CUERO = como('cuero', '#7a4f33');
/** Verde y marfil, con un sol bordado, casco abierto y una falda de tiras de cuero. */
export function deGuardia(): Ropa {
  const sol = pecho(0, 1.2, 0.012);
  return {
    tela: 'lino',
    cabeza: [
      // El casco deja la cara libre y baja por los costados.
      capucha(0.013, (x, y, z) => (z > 0.03 && y < 0.15 && Math.abs(x) < 0.056 ? VERDE_OSCURO : VERDE)),
      pieza(new THREE.TorusGeometry(0.09, 0.0085, 8, 34), SOL, [0, 0.168, -0.002], [1, 1.2, 1.4], [Math.PI / 2, 0, 0]),
      ...par(pieza(new THREE.SphereGeometry(0.0145, 14, 10), MARFIL, [0.031, 0.119, cara(0.031, 0.119) + 0.009], [1.4, 0.65, 0.6], [0, 0.3, 0])),
      // La barra que tapa la nariz.
      nariz(SOL),
      // La cresta, de adelante hacia atrás.
      ...Array.from({ length: 9 }, (_, i): G => { const a = -0.55 + i * 0.27; return pieza(new THREE.BoxGeometry(0.02, 0.055, 0.034), MARFIL, [0, 0.135 + Math.cos(a) * 0.125, -Math.sin(a) * 0.115], [1, 1, 1], [-a, 0, 0]); }),
    ],
    ropa: [
      prenda((x, y) => (y > 1.33 || y < 0.89 ? MARFIL : Math.abs(x) > 0.105 ? MARFIL : VERDE), 0.007, 0, 'trajes-metal-3'),
      pieza(new THREE.SphereGeometry(0.03, 18, 10), SOL, [0, 1.2, sol], [1, 1, 0.35]),
      ...vuelta(8, (c, s, a) => { const x = c * 0.056, y = 1.2 + s * 0.056; return pieza(new THREE.ConeGeometry(0.01, 0.036, 4), SOL, [x, y, pecho(x, y, 0.012)], [1, 1, 0.4], [0, 0, a - Math.PI / 2]); }),
      ...par(piel(en(new THREE.SphereGeometry(0.066, 18, 12), [0.185, 1.335, 0], [1.1, 0.7, 1.1]), VERDE, 0.06)),
      ...par(pieza(new THREE.TorusGeometry(0.066, 0.007, 8, 24), SOL, [0.187, 1.322, 0], [1.1, 1.1, 1], [Math.PI / 2, 0, 0])),
      // La correa que lleva el escudo.
      piel(miembro(Array.from({ length: 15 }, (_, i): [number, number, number, number] => { const t = i / 14, x = -0.125 + t * 0.25, y = 1.315 - t * 0.33; return [x, y, pecho(x, y, 0.006), 0.012]; }), 6, 40), CUERO, 0.08),
      cinto(CUERO), pieza(new THREE.CylinderGeometry(0.027, 0.027, 0.014, 8), SOL, [0, 0.95, 0.132], [1, 1, 1], [Math.PI / 2, 0, 0]),
      ...vuelta(14, (c, s, a) => cuelga(piel(en(new THREE.BoxGeometry(0.05, 0.19, 0.012), [c * 0.168, 0.845, s * 0.128], [1, 1, 1], [0, Math.PI / 2 - a, 0]), CUERO, 0.12))),
    ],
    piernas: pantalon((y) => (y > 0.5 ? VERDE_OSCURO : Math.abs(y - 0.45) < 0.012 ? SOL : MARFIL), CUERO, 0.3),
    manga: VERDE, puno: CUERO,
  };
}

/* ---- Imán ---- */
export const HIERRO = como('hierro', '#4a515d'), HIERRO_OSCURO = como('hierro', '#2c313b'), CARMIN = '#8c4a5e', ESTANO = como('metal', '#c4cad4'), COBRIZO = como('metal', '#c98a5a');
/** Hierro y carmín: una herradura imantada en el pecho, máscara de limaduras y un manto corto. */
export function deImanes(): Ropa {
  const manto = estampa(paño(12, 30, (u, v) => {
    const a = (v - 0.5) * 2, ang = a * 2.2, r = 0.15 + u * 0.1;
    return [Math.sin(ang) * r * 1.12, 1.375 - u * 0.36 - Math.cos(a * 9) * 0.012 * u, -Math.cos(ang) * r * 0.86 - 0.012];
  }), (_x, y) => (y < 1.055 ? COBRIZO : CARMIN), 0.07, 'trajes-metal-2');
  const herradura = Array.from({ length: 21 }, (_, i): [number, number, number, number] => { const a = -0.35 + (i / 20) * (Math.PI + 0.7), x = Math.cos(a) * 0.058, y = 1.185 + Math.sin(a) * 0.066; return [x, y, pecho(x, y, 0.016), 0.0135]; });
  return {
    tela: 'seda',
    cabeza: [
      capucha(0.01, (_x, y, z) => (z > 0.02 && y < 0.085 ? ESTANO : HIERRO_OSCURO)),
      nariz(HIERRO),
      // Púas de limadura, como las que se le paran a un imán.
      ...[-2, -1, 0, 1, 2].map((i) => pieza(new THREE.ConeGeometry(0.014, 0.075 - Math.abs(i) * 0.012, 5), i % 2 ? COBRIZO : HIERRO, [i * 0.03, 0.262 - Math.abs(i) * 0.013, -0.01], [1, 1, 1], [0, 0, -i * 0.24])),
      ...par(pieza(new THREE.BoxGeometry(0.036, 0.0125, 0.007), COBRIZO, [0.032, 0.119, cara(0.032, 0.119) + 0.011], [1, 1, 1], [0, 0.32, -0.16])),
    ],
    ropa: [
      prenda((x, y, z) => (y > 1.33 || y < 0.89 ? HIERRO_OSCURO : Math.abs(Math.atan2(x, z)) > 1.05 && Math.abs(Math.atan2(x, z)) < 2.1 ? CARMIN : HIERRO), 0.007, 0, 'trajes-metal-1'),
      estampa(miembro(herradura, 8, 60), (_x, y) => (y < 1.182 ? ESTANO : COBRIZO), 0, 'trajes-metal-0'),
      // Una esquirla que cuelga entre las puntas.
      pieza(new THREE.OctahedronGeometry(0.018), ESTANO, [0, 1.135, pecho(0, 1.135, 0.02)], [0.7, 1.7, 0.5]),
      cinto(HIERRO_OSCURO), pieza(new THREE.OctahedronGeometry(0.03), COBRIZO, [0, 0.95, 0.13], [1, 1, 0.5]),
      manto,
    ],
    piernas: pantalon((y) => (Math.abs(y - 0.44) < 0.013 ? COBRIZO : HIERRO_OSCURO), HIERRO, 0.36),
    manga: HIERRO, puno: HIERRO_OSCURO,
  };
}
