import type { Eventos } from './eventos';
import type { Registro } from './registro';
import type { DefReceta } from './tipos';

export const LUGARES = 9;
/** Lo que hay de cada cosa en modo creativo. */
const DE_SOBRA = 999;

export class Inventario {
  readonly cantidades = new Map<number, number>();
  /** Números de bloque en la barra rápida; 0 es un lugar vacío. */
  readonly barra: number[] = Array(LUGARES).fill(0);
  elegido = 0;
  /** En modo creativo nada se gasta. */
  sinFin = false;

  constructor(private registro: Registro, private eventos: Eventos) {}

  get actual(): number { return this.barra[this.elegido]!; }
  cuenta(n: number): number { return this.cantidades.get(n) ?? 0; }
  cuentaDe(id: string): number { return this.cuenta(this.registro.num(id)); }

  /** Modo creativo: hay de todo lo que se puede llevar. Lo que sólo existe puesto en el mundo (brotes, faros) queda afuera. */
  llenar(): void {
    const { bloques, recetas } = this.registro, materiales = new Set(recetas.flatMap((r) => [r.da, ...Object.keys(r.pide)]));
    this.sinFin = true;
    for (const b of bloques) if (b && (b.colocable || materiales.has(b.id))) this.cantidades.set(b.num, DE_SOBRA);
    this.eventos.emitir('inventario', undefined);
  }

  sumar(n: number, k = 1): void {
    this.cantidades.set(n, this.sinFin ? DE_SOBRA : this.cuenta(n) + k);
    if (this.registro.def(n).colocable && !this.barra.includes(n)) {
      const libre = this.barra.indexOf(0);
      if (libre >= 0) this.barra[libre] = n;
    }
    this.eventos.emitir('inventario', undefined);
  }
  /** Devuelve false, sin gastar nada, si no alcanza. */
  gastar(n: number, k = 1): boolean {
    if (this.sinFin && this.cuenta(n)) return true;
    if (this.cuenta(n) < k) return false;
    this.cantidades.set(n, this.cuenta(n) - k);
    this.eventos.emitir('inventario', undefined);
    return true;
  }
  elegir(i: number): void { this.elegido = ((i % LUGARES) + LUGARES) % LUGARES; this.eventos.emitir('inventario', undefined); }
  /** Pone un bloque en el lugar elegido; si ya estaba en otro, los intercambia. */
  asignar(n: number): void { this.poner(this.elegido, n); }
  poner(lugar: number, n: number): void {
    const antes = this.barra.indexOf(n);
    if (antes >= 0) this.barra[antes] = this.barra[lugar]!;
    this.barra[lugar] = n;
    this.eventos.emitir('inventario', undefined);
  }
  /** Saca algo de la barra; sigue en la mochila. */
  despejar(lugar: number): void { this.barra[lugar] = 0; this.eventos.emitir('inventario', undefined); }

  /** Las herramientas no se gastan: alcanza con una. */
  yaTiene(r: DefReceta): boolean { return !!this.registro.def(this.registro.num(r.da)).herramienta && this.cuentaDe(r.da) > 0; }
  alcanza(r: DefReceta): boolean { return !this.yaTiene(r) && Object.entries(r.pide).every(([id, k]) => this.cuentaDe(id) >= k); }
  fabricar(r: DefReceta): boolean {
    if (!this.alcanza(r)) return false;
    for (const [id, k] of Object.entries(r.pide)) this.gastar(this.registro.num(id), k);
    this.sumar(this.registro.num(r.da), r.cantidad);
    return true;
  }
}
