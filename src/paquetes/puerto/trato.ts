import type { Vec3 } from '../../motor/tipos';
import { cuanto, type Bote, type Carga } from '../botes/bote';
import { PRECIOS } from '../pueblo/economia';

/** Lo que el puerto compra además de lo que ya compran los pueblos: tantos soles por cada lote. */
const PROPIOS: Readonly<Record<string, readonly [lote: number, soles: number]>> = {
  'molienda:harina': [2, 1], 'molienda:hierro-lavado': [1, 1], 'molienda:cobre-lavado': [1, 1], 'maquinas:lingote-hierro': [1, 3], 'maquinas:lingote-cobre': [1, 3],
  'cocina:pan-campo': [1, 3], 'cocina:medialunas': [1, 5], 'cocina:empanadas': [1, 6], 'cocina:noquis': [1, 5], 'cocina:pastafrola': [1, 7], 'cocina:torta': [1, 7], 'cocina:fideos': [1, 4], 'cocina:bizcochuelo': [1, 5],
  'cocina:papa-asada': [1, 2], 'cocina:tortilla-papas': [1, 5], 'cocina:guiso-verduras': [1, 5], 'cocina:pescado-asado': [1, 4], 'cocina:pescado-papas': [1, 6], 'cocina:pizza': [1, 9],
};
export const precio = (id: string): readonly [lote: number, soles: number] | undefined => PROPIOS[id] ?? PRECIOS[id];

/** Lo que se encarga: un renglón de cada lista, para que siempre haya pedidos distintos. */
export const LISTAS: readonly (readonly string[])[] = [
  ['molienda:harina', 'molienda:harina', 'jardin:trigo', 'jardin:papa', 'jardin:baya', 'jardin:nabo'],
  ['cocina:pan', 'cocina:pan-campo', 'cocina:medialunas', 'cocina:empanadas', 'cocina:noquis', 'cocina:pastafrola', 'cocina:papa-asada', 'cocina:guiso-verduras', 'cocina:pescado-asado', 'cocina:tortilla-papas'],
  ['maquinas:lingote-hierro', 'maquinas:lingote-cobre', 'maquinas:chapa'],
];
/** Si no hay metales, piden materiales. */
const MATERIALES = ['base:tabla', 'base:tronco', 'base:nubita', 'base:lampara'];
/** Mañanas que espera un encargo sin empezar, lo que vale de más, y lo que se suma por lo que llegó en bote. */
export const PLAZO = 3, PRIMA = 1.6, EN_BOTE = 0.25;
/** Soles por día para comprar fuera de los encargos. */
export const BOLSA = 40;

export interface Encargo { id: string; pide: number; van: number; enBote: number; soles: number; quien: string; dias: number }
export interface Libro { encargos: Encargo[]; bolsa: number }

export const falta = (e: Encargo): number => e.pide - e.van;
export const paga = (e: Encargo): number => e.soles + Math.floor((e.soles * EN_BOTE * e.enBote) / e.pide);

/** Lo de una mañana. Siguen los que esperan y los que ya se empezaron: esos no vencen. */
export function nuevoDia(existe: (id: string) => boolean, quienes: readonly string[], azar: () => number, antes?: Libro): Libro {
  const de = <T>(l: readonly T[]) => l[Math.floor(azar() * l.length)]!;
  const siguen = (antes?.encargos ?? []).filter((e) => e.van > 0 || e.dias > 1).map((e) => ({ ...e, dias: Math.max(1, e.dias - 1) }));
  const encargos = LISTAS.flatMap((l): Encargo[] => {
    let hay = l.filter((id) => existe(id) && precio(id));
    if (!hay.length) hay = MATERIALES.filter(existe);
    const ya = siguen.find((e) => hay.includes(e.id));
    if (ya) return [ya];
    if (!hay.length) return [];
    const id = de(hay), [lote, soles] = precio(id)!, pide = Math.max(1, Math.round((9 + azar() * 9) / soles)) * lote;
    return [{ id, pide, van: 0, enBote: 0, soles: Math.ceil((pide / lote) * soles * PRIMA), quien: de(quienes), dias: PLAZO }];
  });
  return { encargos, bolsa: BOLSA };
}

/** Anota lo entregado en los encargos que lo piden. Devuelve cuánto se tomó; los cumplidos salen del libro y pasan a `listos`. */
export function entregar(l: Libro, id: string, k: number, enBote: boolean, listos: Encargo[]): number {
  let queda = k;
  for (const e of l.encargos) {
    if (e.id !== id || queda <= 0) continue;
    const n = Math.min(queda, falta(e));
    e.van += n; queda -= n;
    if (enBote) e.enBote += n;
    if (!falta(e)) listos.push(e);
  }
  l.encargos = l.encargos.filter((e) => falta(e) > 0);
  return k - queda;
}

/** Metros a los que se alcanza un bote, segundos entre puñado y puñado, y cosas de cada uno. */
export const ALCANCE = 2.6, DESNIVEL = 2.6, VUELTA = 0.8, PUNADO = 8;
/** Cosas que esperan para venderse. */
export const GUARDA = 200;
export interface Guardado { pos: Vec3; compra: boolean; cosas: Carga }

/** Un puesto del puerto. Vacía los botes que llegan; el libro de encargos es el mismo para todos. No sabe nada de dibujo ni de bloques. */
export class Puesto {
  private reloj = 0;
  constructor(readonly pos: Vec3, /** Además de los encargos, vende todo lo que llegue. */ public compra = false, readonly cosas: Carga = {}) {}

  /** Cuánto recibiría de algo. */
  quiere(l: Libro, id: string): number {
    return l.encargos.reduce((s, e) => s + (e.id === id ? falta(e) : 0), 0) + (this.compra && precio(id) ? Math.max(0, GUARDA - cuanto(this.cosas)) : 0);
  }
  recibir(l: Libro, id: string, k: number, enBote: boolean, listos: Encargo[]): number {
    const n = Math.min(k, this.quiere(l, id)), va = n > 0 ? entregar(l, id, n, enBote, listos) : 0;
    if (n > va) this.cosas[id] = (this.cosas[id] ?? 0) + n - va;
    return Math.max(0, n);
  }
  /** Un bote que nadie rema y trae algo que sirve. */
  private bote(l: Libro, botes: Iterable<Bote>): Bote | undefined {
    const [x, y, z] = this.pos;
    for (const b of botes) if (!b.abordo && b.flota && Math.hypot(b.pos[0] - x - 0.5, b.pos[2] - z - 0.5) <= ALCANCE && Math.abs(b.pos[1] - y - 0.5) <= DESNIVEL && Object.keys(b.carga).some((id) => this.quiere(l, id) > 0)) return b;
    return undefined;
  }
  /** Devuelve los soles de lo que vendió suelto. Los encargos cumplidos quedan en `listos`. */
  actualizar(dt: number, l: Libro, botes: Iterable<Bote>, listos: Encargo[]): number {
    const b = this.bote(l, botes);
    if (b) b.amarrado = true;
    if ((this.reloj += dt) < VUELTA) return 0;
    this.reloj = 0;
    if (b) {
      const id = Object.keys(b.carga).find((x) => this.quiere(l, x) > 0)!, n = this.recibir(l, id, Math.min(PUNADO, b.carga[id]!), true, listos);
      if (!(b.carga[id]! -= n)) delete b.carga[id];
      // Vacío, la corriente no se lo lleva: vuelve solo a buscar más.
      if (!cuanto(b.carga)) b.vuelve = b.enCanal;
    }
    return this.compra ? this.vender(l) : 0;
  }
  /** Un lote por vez, mientras quede bolsa. */
  private vender(l: Libro): number {
    for (const [id, k] of Object.entries(this.cosas)) {
      const p = precio(id);
      if (!p || k < p[0] || l.bolsa < p[1]) continue;
      if (k > p[0]) this.cosas[id] = k - p[0]; else delete this.cosas[id];
      l.bolsa -= p[1];
      return p[1];
    }
    return 0;
  }
}
