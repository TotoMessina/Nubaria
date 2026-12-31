import { hash2 } from '../../motor/azar';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import { suelo, type Suelos } from '../silvestre/siembra';

/** Celdas a la redonda que ocupa un lugar: ahí tiene que haber suelo propio, cielo abierto y nada construido. */
export const RADIO = 6;
/** Cuántos puntos se prueban, y qué parte del ruedo tiene que estar a la misma altura para quedarse con ése sin seguir buscando. */
const PRUEBAS = 1100, SOBRA = 0.97;
const DISCO: readonly (readonly [number, number])[] = Array.from({ length: (RADIO * 2 + 1) ** 2 }, (_, i) => [(i % (RADIO * 2 + 1)) - RADIO, Math.floor(i / (RADIO * 2 + 1)) - RADIO] as const).filter(([a, b]) => Math.hypot(a, b) <= RADIO + 0.3).sort((p, q) => Math.hypot(...p) - Math.hypot(...q));

/** De 0 a 1: qué tan parejo es el ruedo. 0 si en algún lado hay un árbol, agua, algo construido o un barranco. */
export function parejo(m: Mundo, s: Suelos, bioma: string, x: number, z: number): number {
  const medio = suelo(m, s, x, z);
  if (!medio || medio.bioma !== bioma || medio.hoja !== null) return 0;
  let iguales = 0;
  for (const [a, b] of DISCO) {
    const q = suelo(m, s, x + a, z + b), h = q ? Math.abs(q.y - medio.y) : 9;
    if (!q || q.hoja !== null || h > (Math.hypot(a, b) < 3 ? 1 : 2)) return 0;
    if (!h) iguales++;
  }
  return iguales / DISCO.length;
}
/**
 * El lugar más parejo de un dominio, siempre el mismo con la misma semilla y el mismo suelo. `sirve` dice dónde se puede.
 * `cerca`, si está, suma algo a la nota de cada punto: por ejemplo, estar a la orilla del agua.
 */
export function buscarSitio(m: Mundo, s: Suelos, bioma: string, [cx, cz]: readonly [number, number], [ancho, alto]: readonly [number, number], semilla: number, sirve: (x: number, z: number) => boolean, cerca?: (x: number, y: number, z: number) => number): Vec3 | null {
  let mejor: Vec3 | null = null, nota = 0;
  for (let i = 0; i < PRUEBAS; i++) {
    const x = Math.floor(cx + (hash2(i, 11, semilla) - 0.5) * ancho * 0.9), z = Math.floor(cz + (hash2(i, 29, semilla) - 0.5) * alto * 0.9);
    if (!sirve(x, z)) continue;
    const p = parejo(m, s, bioma, x, z);
    if (!p) continue;
    const y = suelo(m, s, x, z)!.y + 1, k = cerca?.(x, y, z) ?? 0, n = p + k;
    if (n > nota) { nota = n; mejor = [x, y, z]; if (p >= SOBRA && (k > 0 || !cerca)) break; }
  }
  return mejor;
}
/** Si hay agua a no más de esos metros. */
export const orilla = (m: Mundo, r = 11) => (x: number, y: number, z: number): number => { for (let k = 0; k < 16; k++) for (const d of [RADIO + 1, r]) { const a = (k * Math.PI) / 8, p = Math.round(x + Math.cos(a) * d), q = Math.round(z + Math.sin(a) * d); if (m.dentro(p, y, q) && [1, 2, 3].some((h) => m.liquido(p, y - h, q))) return 0.5; } return 0; };
