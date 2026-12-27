import type { Inventario } from './inventario';

/** Una casilla de afuera de la mochila. `sale` es sólo para sacar. */
export interface Hueco { clase: 'guarda' | 'entra' | 'fuego' | 'sale'; num: number; k: number; /** Qué va ahí, si no es lo común. */ que?: string; /** Mientras está vacía, se ve la sombra de esto. */ pide?: number; /** Cuántas hacen falta en total. */ de?: number }
/** Un botón de la ventana. Con `elegido`, es una solapa. */
export interface Boton { texto: string; puede?: boolean; elegido?: boolean; hacer(): void }
/** Algo del mundo que se abre arriba de la mochila: una caja, una máquina. */
export interface Ventana {
  titulo: string;
  /** El bloque donde se hacen sus trabajos, para mostrar qué se puede hacer ahí. */
  en?: string;
  /** Falso cuando ya no está, por ejemplo si se rompió. */
  vive(): boolean;
  huecos(): Hueco[];
  /** Cómo anda, en una frase. */
  estado(): string;
  botones?(): Boton[];
  /** De 0 a 1: lo que falta para terminar, y el fuego que queda. */
  avance?(): number;
  fuego?(): number;
  /** Deja hasta `k` en ese lugar. Devuelve cuántas quedaron. */
  poner(i: number, num: number, k: number): number;
  /** Devuelve cuántas salieron. */
  sacar(i: number, k: number): number;
  /** Deja hasta `k` donde corresponda. */
  recibir(num: number, k: number): number;
  /** Mientras está abierta el mundo espera, menos esto. */
  actualizar(dt: number): void;
}

/** Un clic en una casilla de la ventana, con las mismas reglas que en la mochila. */
export function clicEn(inv: Inventario, v: Ventana, i: number, derecho = false): void {
  const c = v.huecos()[i], m = inv.mano;
  if (!c) return;
  if (!m.num) {
    const k = c.num ? v.sacar(i, Math.min(inv.tope(c.num), derecho ? Math.ceil(c.k / 2) : c.k)) : 0;
    if (k) inv.mano = { num: c.num, k, gasto: inv.recuperar(c.num) };
  } else if (c.clase === 'sale') {
    if (c.num === m.num) m.k += v.sacar(i, Math.max(0, inv.tope(m.num) - m.k));
  } else {
    const n = v.poner(i, m.num, derecho ? 1 : m.k);
    if (n) { inv.apartar(m.num, m.gasto); m.gasto = 0; if (!(m.k -= n)) m.num = 0; }
    else if (c.num && c.num !== m.num && c.k <= inv.tope(c.num)) {
      // Se cambian de lugar, si entra todo.
      v.sacar(i, c.k);
      const van = v.poner(i, m.num, m.k);
      if (van === m.k) { inv.apartar(m.num, m.gasto); inv.mano = { num: c.num, k: c.k, gasto: inv.recuperar(c.num) }; } else { v.sacar(i, van); v.poner(i, c.num, c.k); }
    }
  }
  inv.acomodar();
}
/** Shift + clic en la mochila: lo manda a la ventana. Devuelve false si ahí no sirve o no entra. */
export function mandarA(inv: Inventario, v: Ventana, i: number): boolean {
  const { num, k } = inv.casillas[i]!, n = num ? v.recibir(num, inv.sinFin ? inv.tope(num) : k) : 0;
  if (n && !inv.sinFin) inv.apartar(num, inv.sacar(i, n).gasto);
  return n > 0;
}
/** Shift + clic en la ventana: lo trae a la mochila, hasta donde haya lugar. */
export function traerDe(inv: Inventario, v: Ventana, i: number): void {
  const c = v.huecos()[i], n = c?.num ? v.sacar(i, Math.min(c.k, inv.lugar(c.num))) : 0;
  if (n) inv.sumar(c!.num, n);
}
