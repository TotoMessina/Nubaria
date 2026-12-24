import type { DefReceta } from './tipos';

/** Las 9 casillas de la tabla, por filas. Cada una tiene el id de lo que va, o null. En la mochila se usan sólo las 4 de la esquina. */
export type Plano = (string | null)[];
export const TABLA = 9, LADO = 3;
/** Una receta dibujada: tres renglones como mucho, con una letra por cosa y espacio donde no va nada. */
export interface Patron { da: string; filas: readonly string[]; letras: Readonly<Record<string, string>> }

const enDos = (i: number) => i % LADO < 2 && i < LADO * 2;
const EN_DOS = Array.from({ length: TABLA }, (_, i) => i).filter(enDos);

/** Lo mismo corrido de lugar da la misma clave. */
function clave(p: Plano, espejo = false): string {
  const hay = p.flatMap((id, i) => (id ? [[i % LADO, Math.floor(i / LADO)] as const] : []));
  if (!hay.length) return '';
  const xs = hay.map(([x]) => x), ys = hay.map(([, y]) => y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const filas: string[] = [];
  for (let y = y0; y <= y1; y++) filas.push(Array.from({ length: x1 - x0 + 1 }, (_, k) => p[y * LADO + (espejo ? x1 - k : x0 + k)] ?? '').join(','));
  return filas.join('/');
}
const sueltas = (p: Plano) => `*${p.filter(Boolean).sort().join(',')}`;
const cuantas = (p: Plano) => { const c: Record<string, number> = {}; for (const id of p) if (id) c[id] = (c[id] ?? 0) + 1; return c; };

export function planoDe({ filas, letras }: Patron): Plano {
  const p: Plano = Array(TABLA).fill(null);
  filas.forEach((f, y) => [...f].forEach((l, x) => {
    if (l === ' ') return;
    if (!letras[l] || x >= LADO || y >= LADO) throw Error(`No se entiende el dibujo "${filas.join('/')}".`);
    p[y * LADO + x] = letras[l];
  }));
  return p;
}
/** ¿El dibujo lleva justo lo que pide la receta? */
export function coincide(p: Plano, pide: DefReceta['pide']): boolean {
  const c = cuantas(p);
  return Object.keys(c).length === Object.keys(pide).length && Object.entries(pide).every(([id, k]) => c[id] === k);
}

/** Todas las recetas, listas para encontrar la que corresponde a lo que hay en la tabla. */
export class Recetario {
  private porClave = new Map<string, DefReceta>();
  private planos = new Map<DefReceta, Plano>();
  /** Recetas que se taparían entre sí, por si dos paquetes piden lo mismo de la misma forma. */
  readonly choques: [DefReceta, DefReceta][] = [];

  constructor(recetas: readonly DefReceta[], patrones: readonly Patron[]) {
    const dibujos = patrones.map((d) => ({ da: d.da, plano: planoDe(d) }));
    for (const r of recetas) {
      const dibujo = dibujos.find((d) => d.da === r.da && coincide(d.plano, r.pide))?.plano;
      if (dibujo) { this.planos.set(r, dibujo); for (const c of new Set([clave(dibujo), clave(dibujo, true)])) this.anotar(c, r); continue; }
      const cosas = Object.entries(r.pide).flatMap(([id, k]) => Array<string>(k).fill(id)), p: Plano = Array(TABLA).fill(null);
      if (cosas.length > TABLA) throw Error(`La receta de "${r.da}" pide ${cosas.length} cosas y en la tabla entran ${TABLA}.`);
      cosas.forEach((id, i) => { p[cosas.length <= EN_DOS.length ? EN_DOS[i]! : i] = id; });
      this.planos.set(r, p);
      this.anotar(sueltas(p), r);
    }
  }
  private anotar(c: string, r: DefReceta): void { const otra = this.porClave.get(c); if (otra) this.choques.push([otra, r]); else this.porClave.set(c, r); }

  /** Qué se hace con lo que hay en la tabla. */
  buscar(p: Plano): DefReceta | undefined { const c = clave(p); return c ? this.porClave.get(c) ?? this.porClave.get(sueltas(p)) : undefined; }
  /** Dónde va cada cosa. */
  plano(r: DefReceta): Plano { return this.planos.get(r)!; }
  /** ¿Vale en cualquier orden? */
  suelta(r: DefReceta): boolean { return this.porClave.get(sueltas(this.plano(r))) === r; }
  /** ¿Se puede hacer en la mochila, sin la mesa? */
  cabeEnDos(r: DefReceta): boolean { return this.plano(r).every((id, i) => !id || enDos(i)); }
}
