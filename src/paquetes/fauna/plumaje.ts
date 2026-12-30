import * as THREE from 'three';
import { lomo, miembro, piel, type Corte } from '../../render/animales';
import { entreTonos, Manto } from '../../render/manto';
import { completar } from '../../render/materias';
import { unir } from '../../render/piezas';

type G = THREE.BufferGeometry;
/** Un ala abierta, del hombro (en el origen) hacia +x: la parte de adentro llega a la muñeca y la de afuera sigue desde ahí. */
export interface Ala {
  /** Largo hasta la muñeca, y de la muñeca a la punta. */
  dentro: number;
  fuera: number;
  /** De adelante hacia atrás. */
  fondo: number;
  /** Dónde está el borde de adelante a esa parte del largo. */
  frente: (u: number) => number;
  hombro: string;
  medio: string;
  vuelo: string;
  /** Color de la punta de las de atrás, y de cada pluma larga según qué tan afuera está: raíz y punta. */
  borde: string;
  larga: (t: number) => [string, string];
  /** Plumas de la punta separadas, como dedos. */
  dedos?: boolean;
}
export function alaDentro(a: Ala): G {
  const p = new Manto(), n = Math.max(6, Math.round(a.dentro / 0.052)), paso = a.dentro / n, c = 0.4;
  for (let i = 0; i <= n; i++) { const u = i / n; p.hoja({ de: [u * a.dentro, -0.002, a.frente(u) - a.fondo * 0.3], hacia: [0.05 + u * 0.08, 0, -1], mira: [0, 1, 0], largo: a.fondo * (0.74 - Math.abs(u - 0.5) * 0.08), ancho: paso * 1.75, cae: 0.006, contraste: c, tramos: 3, tono: a.vuelo, punta: a.borde }); }
  for (let i = 0; i <= n; i++) { const u = (i + 0.3) / (n + 0.6); p.hoja({ de: [u * a.dentro, 0.007, a.frente(u) - a.fondo * 0.12], hacia: [0.05, 0, -1], mira: [0, 1, 0], largo: a.fondo * 0.44, ancho: paso * 1.6, cae: 0.006, contraste: c, tramos: 3, tono: a.medio, punta: entreTonos(a.medio, a.borde, 0.35) }); }
  for (let i = 0; i <= n; i++) { const u = i / n; p.hoja({ de: [u * a.dentro, 0.014, a.frente(u) + a.fondo * 0.02], hacia: [0.03, 0, -1], mira: [0, 1, 0.1], largo: a.fondo * 0.26, ancho: paso * 1.5, cae: 0.008, contraste: c, tramos: 3, tono: a.hombro, punta: entreTonos(a.hombro, a.medio, 0.4) }); }
  return unir(p.pieza(), completar(piel(miembro([0, 0.33, 0.66, 1].map((u) => [u * a.dentro, 0.002, a.frente(u), a.fondo * (0.1 - u * 0.035)] as [number, number, number, number]), 7, 9), a.hombro, 0.04), 'pelaje'));
}
export function alaFuera(a: Ala): G {
  const p = new Manto(), n = 9, L = a.fuera, f0 = a.frente(1) * 0;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), g = 0.1 + t * (a.dedos ? 1.32 : 1.2), [raiz, punta] = a.larga(t);
    p.hoja({ de: [L * 0.46 * t, 0.001 * i, f0 - a.fondo * 0.24 * (1 - t)], hacia: [Math.sin(g), a.dedos ? 0.06 * t : 0, -Math.cos(g)], mira: [0, 1, 0], largo: a.fondo * 0.78 * (1 - t) + L * 0.6 * t, ancho: a.fondo * (a.dedos ? 0.2 : 0.26) * (1 - t * 0.3), cae: a.dedos ? -0.03 * t : 0.01, contraste: 0.4, tono: raiz, punta });
  }
  for (let i = 0; i < 6; i++) { const t = i / 5, g = 0.1 + t * 1.1; p.hoja({ de: [L * 0.4 * t, 0.009, f0 - a.fondo * 0.04], hacia: [Math.sin(g), 0, -Math.cos(g)], mira: [0, 1, 0], largo: a.fondo * 0.42 * (1 - t * 0.3), ancho: a.fondo * 0.24, cae: 0.006, contraste: 0.4, tramos: 3, tono: a.medio, punta: entreTonos(a.medio, a.borde, 0.3) }); }
  return unir(p.pieza(), completar(piel(miembro([[0, 0.002, 0, a.fondo * 0.065], [L * 0.25, 0.004, -0.004, a.fondo * 0.05], [L * 0.52, 0.004, -0.016, a.fondo * 0.02]], 7, 6), a.hombro, 0.04), 'pelaje'));
}
/** El ala plegada contra el costado derecho (+x), con las puntas hacia atrás. */
export function alaPlegada(z0: number, z1: number, y: number, x: number, alto: number, a: Pick<Ala, 'hombro' | 'medio' | 'vuelo' | 'borde'>, punta: string): G {
  const p = new Manto(), L = z1 - z0, forma: Corte[] = [[z0 + L * 0.35, y - alto * 0.1, 0.004, alto * 0.3], [z0 + L * 0.6, y, 0.014, alto * 0.75], [z0 + L * 0.85, y + alto * 0.1, 0.018, alto * 0.8], [z1, y + alto * 0.15, 0.006, alto * 0.35]];
  for (let i = 0; i < 6; i++) p.hoja({ de: [x + 0.006, y - alto * 0.55 + i * alto * 0.24, z0 + L * (0.5 - i * 0.015)], hacia: [-0.06, 0.02 + (i - 3) * -0.02, -1], mira: [1, 0.25, 0], largo: L * (0.5 - Math.abs(i - 3) * 0.03), ancho: alto * 0.5, cae: 0.02, contraste: 0.5, tono: a.vuelo, punta });
  for (let i = 0; i < 6; i++) p.hoja({ de: [x + 0.012, y - alto * 0.62 + i * alto * 0.27, z0 + L * (0.72 - Math.abs(i - 3) * 0.02)], hacia: [0, 0.03, -1], mira: [1, 0.25, 0], largo: L * 0.3, ancho: alto * 0.48, alza: 0.004, cae: 0.01, contraste: 0.5, tramos: 3, tono: a.medio, punta: a.borde });
  for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) p.hoja({ de: [x + 0.014, y - alto * 0.5 + (i + f * 0.5) * alto * 0.27, z0 + L * (0.82 + f * 0.1 - Math.abs(i - 2) * 0.02)], hacia: [0, 0, -1], mira: [1, 0.25, 0.1], largo: L * 0.17, ancho: alto * 0.42, alza: 0.004, cae: 0.006, contraste: 0.5, tramos: 3, tono: a.hombro, punta: entreTonos(a.hombro, a.borde, 0.3) });
  return unir(completar(piel(lomo(forma, 9, 10).translate(x, 0, 0), a.medio, 0.04), 'pelaje'), p.pieza());
}
/** Cola en abanico, desde ese punto hacia atrás. */
export function abanico(p: Manto, n: number, [x, y, z]: readonly [number, number, number], largo: number, ancho: number, abre: number, tono: string, punta: string): Manto {
  for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2; p.hoja({ de: [x + k * ancho * 0.22, y + 0.002 * (i % 2) - Math.abs(k) * 0.001, z], hacia: [k * abre, 0.02, -1], mira: [0, 1, 0], largo: largo * (1 - Math.abs(k) * 0.03), ancho, contraste: 0.4, tono, punta }); }
  return p;
}
