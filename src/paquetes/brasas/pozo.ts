import type { DefLiquido } from '../../motor/liquidos';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/* Un pozo de brasas es un brocal de 12 piedras apoyado en el piso (5 × 5 sin las esquinas) con 3 × 3 celdas adentro. */
export interface Pozo { /** La celda de adentro del lado del cero. */ base: Vec3 }
/** Los números de bloque con los que se arma. */
export interface Partes { brocal: number; pozo: number; /** Con qué se llena antes de encenderlo; si no se aclara, con lo que quema. */ sirve?(l: DefLiquido): boolean }
export type Poner = (x: number, y: number, z: number, num: number) => void;

/** Hasta dónde sube la columna de aire, y a qué altura ya te lleva. */
const COLUMNA = 13, LLEGA = 9;
/** Lo que tiene que haber libre arriba para levantar uno: en todo el ancho, y en el medio. */
const LIBRE = 4, LIBRE_MEDIO = 7;
/** Celdas de piso que pueden faltar: al levantarlo se rellenan. */
const FALTAN = 8;
const LADOS = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
export const clave = (p: Readonly<Vec3>): string => p.join();
export const interior = ({ base: [x, y, z] }: Pozo): Vec3[] => Array.from({ length: 9 }, (_, k) => [x + (k % 3), y, z + Math.floor(k / 3)]);
export const brocal = ({ base: [x, y, z] }: Pozo): Vec3[] => [0, 1, 2].flatMap((k): Vec3[] => [[x + k, y, z - 1], [x + k, y, z + 3], [x - 1, y, z + k], [x + 3, y, z + k]]);
export const medio = ({ base: [x, y, z] }: Pozo): Vec3 => [x + 1.5, y + 0.01, z + 1.5];

/** El pozo que tiene esta celda adentro, encendido o listo para encender. */
export function hallar(m: Mundo, p: Partes, celda: Readonly<Vec3>): Pozo | null {
  const f = mirar(m, p, celda);
  return f && !f.piedras && !f.tapado ? { base: f.base } : null;
}
/** Lo más parecido a un pozo alrededor de una celda de adentro, y lo que le falta. */
export function mirar(m: Mundo, p: Partes, [x, y, z]: Readonly<Vec3>): { base: Vec3; piedras: number; tapado: boolean; lava: boolean } | null {
  let mejor: ReturnType<typeof mirar> = null;
  for (let k = 0; k < 9; k++) {
    const a: Pozo = { base: [x - (k % 3), y, z - Math.floor(k / 3)] }, dentro = interior(a), piedras = brocal(a).filter((q) => m.get(...q) !== p.brocal).length;
    if (piedras >= (mejor?.piedras ?? 12)) continue;
    const caliente = (q: Vec3) => { const l = m.liquido(...q); return !!l && (p.sirve ? p.sirve(l.def) : !!l.def.quema); };
    mejor = { base: a.base, piedras, tapado: !dentro.every((q) => !m.get(...q) || m.get(...q) === p.pozo || caliente(q)), lava: dentro.some((q) => caliente(q) && m.liquido(...q)!.clase === 'fuente') };
  }
  return mejor;
}
export const encender = (a: Pozo, p: Partes, poner: Poner): void => { for (const q of interior(a)) poner(...q, p.pozo); };

/** La altura del primer techo que hay encima, sin pasar de lo que sube la columna. */
export function techo(m: Mundo, a: Pozo): number {
  const y = a.base[1];
  for (let t = y + 1; t < y + COLUMNA; t++) if (interior(a).some(([x, , z]) => m.solido(x, t, z))) return t;
  return y + COLUMNA;
}
/** A qué altura de los pies ya se cruza. */
export const cruza = (a: Pozo, tope: number): number => Math.max(a.base[1] + 0.4, Math.min(a.base[1] + LLEGA, tope - 2.1));
export const dentro = (a: Pozo, [x, y, z]: Readonly<Vec3>, tope: number): boolean => x >= a.base[0] && x < a.base[0] + 3 && z >= a.base[2] && z < a.base[2] + 3 && y >= a.base[1] - 0.1 && y < tope;

/** Dónde queda parado quien sale: afuera, en el piso, y si no hay piso, sobre el brocal. `lado` es hacia dónde se sale. */
export function afuera(m: Mundo, a: Pozo): { pos: Vec3; lado: Vec3 } {
  const [cx, y, cz] = medio(a), by = a.base[1], libre = (x: number, z: number, h: number) => !m.solido(x, h, z) && !m.solido(x, h + 1, z) && !m.liquido(x, h, z);
  for (const [dx, dz] of LADOS) {
    const x = Math.floor(cx + dx * 3), z = Math.floor(cz + dz * 3);
    if (libre(x, z, by) && m.solido(x, by - 1, z)) return { pos: [x + 0.5, y, z + 0.5], lado: [dx, 0, dz] };
  }
  const [dx, dz] = LADOS.find(([a1, c1]) => libre(Math.floor(cx + a1 * 2), Math.floor(cz + c1 * 2), by + 1)) ?? LADOS[0];
  return { pos: [cx + dx * 2, y + 1, cz + dz * 2], lado: [0, 0, 0] };
}

/** El lugar más cercano donde entra uno sin romper nada. `estorba` marca dónde no va. */
export function sitio(m: Mundo, [px, py, pz]: Readonly<Vec3>, radio: number, bajo: number, alto: number, estorba?: (x: number, z: number) => boolean): Vec3 | null {
  const libre = (x: number, y: number, z: number) => m.dentro(x, y, z) && !m.get(x, y, z);
  const entra = (x: number, y: number, z: number) => {
    let faltan = 0;
    for (let a = -1; a <= 3; a++) for (let c = -1; c <= 3; c++) {
      const orilla = Number(a < 0 || a > 2) + Number(c < 0 || c > 2);
      if (orilla > 1) continue;
      if (!m.solido(x + a, y - 1, z + c) && (!libre(x + a, y - 1, z + c) || ++faltan > FALTAN)) return false;
      for (let b = 0; b < (orilla ? LIBRE : LIBRE_MEDIO); b++) if (!libre(x + a, y + b, z + c)) return false;
    }
    return true;
  };
  const columnas: [x: number, z: number, d: number][] = [], cx = Math.floor(px), cz = Math.floor(pz);
  for (let z = -radio; z <= radio; z++) for (let x = -radio; x <= radio; x++) { const d = Math.hypot(x, z); if (d <= radio) columnas.push([cx + x, cz + z, d]); }
  columnas.sort((a, b) => a[2] - b[2]);
  for (const [x, z] of columnas) {
    if (estorba?.(x, z)) continue;
    let mejor: Vec3 | null = null;
    for (let y = bajo; y <= alto; y++) if (libre(x, y, z) && entra(x, y, z) && (!mejor || Math.abs(y - py) < Math.abs(mejor[1] - py))) mejor = [x, y, z];
    if (mejor) return mejor;
  }
  return null;
}
/** Levanta uno encendido. Con `abrir` despeja y pone piso: es para cuando no se encontró dónde. */
export function levantar(m: Mundo, p: Partes, base: Vec3, poner: Poner, abrir = false): Pozo {
  const [x, y, z] = base, a: Pozo = { base };
  if (abrir) for (let i = -1; i <= 3; i++) for (let c = -1; c <= 3; c++) { poner(x + i, y - 1, z + c, p.brocal); for (let b = 0; b < LIBRE_MEDIO; b++) poner(x + i, y + b, z + c, 0); }
  for (const [i, , k] of [...brocal(a), ...interior(a)]) if (!m.get(i, y - 1, k)) poner(i, y - 1, k, p.brocal);
  for (const q of brocal(a)) poner(...q, p.brocal);
  encender(a, p, poner);
  return a;
}
