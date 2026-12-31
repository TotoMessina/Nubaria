import { hash2, Ruido } from '../../motor/azar';
import { esquina, TROZO, type Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';
import type { Cosa } from './formas';
import { SECTORES, type Siembra } from './sectores';

/** Lo que se sabe de cada bloque: de qué bioma es suelo, y si es de un árbol. */
export interface Suelos { de: readonly (string | undefined)[]; hojas: Uint8Array }
/** Cinco valores por cada una: lugar, giro y tamaño. */
export type Sembrado = Map<Cosa, number[]>;
/** Hasta cuánto se baja por adentro de una copa buscando el suelo, y lo que hace falta para que algo cuelgue. */
const COPA = 26, CUELGA = 4;
/** Metros a lo grande desde el medio, donde el suelo también tiene que ser propio del lugar. */
const RUEDO = 4;

/** El suelo del lugar en esa columna, pasando por entre las hojas. null si es de otra cosa, está tapado o lo ocupa algo. */
export function suelo(m: Mundo, s: Suelos, x: number, z: number): { y: number; bioma: string; /** La hoja más baja que tiene encima, si hay. */ hoja: number | null } | null {
  if (!m.dentro(x, 0, z)) return null;
  let y = m.techo[m.columna(x, z)]!, hoja: number | null = null;
  for (let k = 0; k < COPA && y > 0; k++, y--) {
    const b = m.get(x, y, z);
    if (!b) continue;
    if (s.hojas[b]) { hoja = y; continue; }
    const bioma = s.de[b];
    return bioma !== undefined && !m.get(x, y + 1, z) ? { y, bioma, hoja } : null;
  }
  return null;
}
/** Sin escalones a los costados. */
const llano = (m: Mundo, s: Suelos, x: number, y: number, z: number): boolean => ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).every(([a, b]) => suelo(m, s, x + a, z + b)?.y === y);
/** Un lugar abierto y parejo, sin nada hecho por nadie cerca. */
function despejado(m: Mundo, s: Suelos, x: number, y: number, z: number): boolean {
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = suelo(m, s, x + a, z + b); if (!q || q.y !== y || (q.hoja !== null && q.hoja < y + 4)) return false; }
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, q = suelo(m, s, Math.round(x + Math.cos(a) * RUEDO), Math.round(z + Math.sin(a) * RUEDO)); if (!q || Math.abs(q.y - y) > 2) return false; }
  return true;
}
const manchones = new Map<number, Ruido>();
/** De 0 a 1: cuánto abunda ahí. Donde no llega a `ralea`, nada. */
function abunda(x: number, z: number, semilla: number, ralea: number): number {
  let r = manchones.get(semilla);
  if (!r) { if (manchones.size > 200) manchones.clear(); manchones.set(semilla, (r = new Ruido(semilla))); }
  const v = r.en(x * 0.075, z * 0.075) * 0.7 + r.en(x * 0.19 + 40, z * 0.19) * 0.3;
  return Math.max(0, Math.min(1, (v - ralea * 0.75 - 0.06) / 0.18));
}
/** Lo que crece en un trozo. Con la misma semilla y el mismo suelo da siempre lo mismo. `lejos`: si ahí puede ir algo grande. `claro`: si ahí no va nada. */
export function sembrar(m: Mundo, s: Suelos, k: number, semilla: number, lejos: (x: number, z: number) => boolean, claro?: (x: number, z: number) => boolean): Sembrado {
  const [x0, z0] = esquina(k), l: Sembrado = new Map();
  const poner = ({ cosa, tam }: Siembra, [x, y, z]: Vec3, a: number, b: number): void => { const q = l.get(cosa) ?? []; l.set(cosa, q); q.push(x, y, z, a * Math.PI * 2, tam[0] + (tam[1] - tam[0]) * b); };
  for (let z = z0; z < z0 + TROZO; z++) for (let x = x0; x < x0 + TROZO; x++) {
    const q = suelo(m, s, x, z), sector = q && SECTORES[q.bioma];
    if (!sector || claro?.(x, z)) continue;
    let puesta = false;
    for (const [i, c] of sector.siembra.entries()) {
      if (puesta && !c.cuelga) continue;
      const t = semilla + i * 131, azar = hash2(x, z, t) * 1000;
      if (azar >= c.por || (c.ralea !== undefined && azar >= c.por * abunda(x, z, t, c.ralea))) continue;
      const a = hash2(x, z, t + 1), b = hash2(x, z, t + 2);
      if (c.cuelga) { if (q.hoja !== null && q.hoja - q.y > CUELGA) poner(c, [x + 0.5, q.hoja, z + 0.5], a, Math.min(b, (q.hoja - q.y - CUELGA) / 3)); continue; }
      if (c.llana && !llano(m, s, x, q.y, z)) continue;
      if (c.grande) { if (!lejos(x, z) || !despejado(m, s, x, q.y, z)) continue; poner(c, [x + 0.5, q.y + 1, z + 0.5], a, b); } else poner(c, [x + 0.2 + a * 0.6, q.y + 1, z + 0.2 + b * 0.6], hash2(x, z, t + 3), hash2(x, z, t + 4));
      puesta = true;
    }
  }
  return l;
}
