import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

const LADOS: readonly Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

/* ---- Invernadero ---- */
/** Aire que puede tener adentro como mucho, y qué parte del techo tiene que ser de vidrio. */
export const GRANDE = 700, DE_VIDRIO = 0.5;
/** Las celdas que están en un lugar cerrado con techo de vidrio. `desde` son las de las plantas. */
export function bajoVidrio(m: Mundo, desde: Iterable<number>, esVidrio: (num: number) => boolean): Set<number> {
  const adentro = new Set<number>(), afuera = new Set<number>();
  for (const i of desde) {
    if (adentro.has(i) || afuera.has(i)) continue;
    const vistas = new Set([i]);
    let abierto = false, techo = 0, vidrio = 0;
    for (const q of vistas) {
      const [x, y, z] = m.posicion(q);
      for (const [a, b, c] of LADOS) {
        if (!m.dentro(x + a, y + b, z + c)) { abierto = true; break; }
        const n = m.indice(x + a, y + b, z + c);
        if (afuera.has(n)) { abierto = true; break; }
        if (!m.solido(x + a, y + b, z + c)) { vistas.add(n); continue; }
        if (b === 1) { techo++; if (esVidrio(m.celdas[n]!)) vidrio++; }
      }
      if (abierto || vistas.size > GRANDE) { abierto = true; break; }
    }
    const va = !abierto && techo > 0 && vidrio >= techo * DE_VIDRIO ? adentro : afuera;
    for (const q of vistas) va.add(q);
  }
  return adentro;
}

/* ---- Aspersor ---- */
/** Bloques a los que moja para cada lado, y cuántos para arriba y para abajo. */
export const MOJA = 5, ALTO_MOJA = 2;
/** Le llega agua de un bloque de al lado o de abajo: quieta, corriendo o por un canal. */
export const conAgua = (m: Mundo, [x, y, z]: Vec3): boolean =>
  LADOS.some(([a, b, c]) => m.dentro(x + a, y + b, z + c) && (m.liquido(x + a, y + b, z + c)?.def.riega || m.cauces.get(m.indice(x + a, y + b, z + c))?.def.riega));
export const moja = ([ax, ay, az]: Vec3, [x, y, z]: Vec3): boolean => Math.abs(ax - x) <= MOJA && Math.abs(az - z) <= MOJA && Math.abs(ay - y) <= ALTO_MOJA;

/* ---- Compostera ---- */
/** Puntos que hacen falta para un abono, y abonos que guarda. */
export const HACE = 8, GUARDA = 16;
export interface Compost { puntos: number; abono: number }
/** Cuánto aporta cada cosa, 0 si no sirve. */
export function aporta(id: string, esFruto: (id: string) => boolean): number { return id.startsWith('jardin:semilla-') || id === 'base:fronda' || id.startsWith('hojarasca:brote') ? 1 : esFruto(id) ? 2 : 0; }
export function echar(c: Compost, puntos: number, k: number): number {
  let n = 0;
  for (; n < k && puntos && c.abono < GUARDA; n++) { c.puntos += puntos; while (c.puntos >= HACE) { c.puntos -= HACE; c.abono++; } }
  return n;
}

/* ---- Comedero ---- */
/** Lo que entra, y metros desde los que van a comer. */
export const LLENO = 32, LLEGAN = 8;
