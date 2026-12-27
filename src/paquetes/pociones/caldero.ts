import type { Vec3 } from '../../motor/tipos';
import { buscar, clave, DIAMANTE, idDe, INGREDIENTES } from './mezclas';

export const FRASCO = 'pociones:frasco', LLENO = 'pociones:frasco-agua', TURBIA = 'pociones:turbia';
/** Casillas para mezclar, lo que entra en cada una, frascos por vez y segundos que tarda. */
export const LUGARES = 3, MONTON = 16, TANDA = 3, TARDA = 20;
type Pila = [id: string, k: number] | null;
/** Lo que ya se probó: viaja con quien juega y lo comparten todas las mesas. */
export interface Saber { conocidas: Set<string>; fallidas: Set<string> }
export interface Guardado { pos: Vec3; cosas: Pila[]; frascos: number; sale: Pila; hace: { id: string; k: number; queda: number; mezcla: string } | null }

/** Lo que pasa en una mesa de pociones. No sabe nada de dibujo ni de la mochila. */
export class Caldero implements Guardado {
  cosas: Pila[] = Array.from({ length: LUGARES }, () => null);
  frascos = 0;
  sale: Pila = null;
  hace: Guardado['hace'] = null;
  constructor(readonly pos: Vec3, private saber: Saber, g?: Guardado) {
    if (g) Object.assign(this, { cosas: this.cosas.map((_, i) => g.cosas[i] ?? null), frascos: g.frascos, sale: g.sale, hace: g.hace && { ...g.hace } });
  }
  guardar(): Guardado { const { pos, cosas, frascos, sale, hace } = this; return { pos: [...pos], cosas: cosas.map((c) => c && [...c]), frascos, sale: sale && [...sale], hace: hace && { ...hace } }; }
  get vacio(): boolean { return !this.frascos && !this.sale && !this.hace && this.cosas.every((c) => !c); }
  get avance(): number { return this.hace ? 1 - this.hace.queda / TARDA : 0; }

  poner(i: number, id: string, k: number): number {
    const c = this.cosas[i], n = !INGREDIENTES.has(id) || (c && c[0] !== id) || this.cosas.some((x, y) => y !== i && x?.[0] === id) ? 0 : Math.min(k, MONTON - (c?.[1] ?? 0));
    if (n > 0) this.cosas[i] = [id, (c?.[1] ?? 0) + n];
    return Math.max(0, n);
  }
  sacar(i: number, k: number): number {
    const c = this.cosas[i];
    if (!c) return 0;
    const n = Math.min(k, c[1]);
    this.cosas[i] = n < c[1] ? [c[0], c[1] - n] : null;
    return n;
  }
  embotellar(k: number): number { const n = Math.min(k, MONTON - this.frascos); this.frascos += n; return n; }

  /** Qué hay para mezclar, sin contar el diamante, y si lo hay. */
  private get mezcla(): { ids: string[]; larga: boolean } {
    const ids = this.cosas.flatMap((c) => (c ? [c[0]] : []));
    return { ids: ids.filter((id) => id !== DIAMANTE), larga: ids.includes(DIAMANTE) };
  }
  /** Por qué no se puede empezar, o vacío si se puede. */
  get falta(): string {
    const { ids, larga } = this.mezcla, p = buscar(ids);
    if (this.hace) return 'Se está haciendo.';
    if (this.sale) return 'Sacá lo que ya está listo para hacer otra.';
    if (ids.length < 2) return ids.length ? 'Poné por lo menos una cosa más.' : 'Poné arriba dos o tres cosas distintas, y abajo frascos con agua.';
    if (!this.frascos) return 'Faltan frascos con agua.';
    if (larga && !(p && this.saber.conocidas.has(p.id))) return 'El diamante hace que dure más, pero sólo en una mezcla que ya conozcas. Probala primero sin él.';
    if (larga && p!.unica) return 'A esta mezcla el diamante no le hace nada.';
    return '';
  }
  /** Lo que se sabe de lo que hay puesto. `nombre` es de una cosa. */
  pronostico(nombre: (id: string) => string): string {
    const { ids, larga } = this.mezcla, p = buscar(ids);
    if (this.saber.fallidas.has(clave(ids))) return 'Esta mezcla ya la probaste: sale turbia.';
    if (p && this.saber.conocidas.has(p.id)) return `Sale: ${nombre(idDe(p, larga)).toLowerCase()}${larga ? ', que dura más' : ''}.`;
    return 'Esta mezcla no la probaste nunca.';
  }
  empezar(): boolean {
    if (this.falta) return false;
    const { ids, larga } = this.mezcla, p = buscar(ids), k = Math.min(TANDA, this.frascos);
    this.frascos -= k;
    for (let i = 0; i < LUGARES; i++) this.sacar(i, 1);
    this.hace = { id: p ? idDe(p, larga) : TURBIA, k, queda: TARDA, mezcla: clave(ids) };
    return true;
  }
  /** Devuelve lo que terminó, y si es la primera vez que sale. */
  avanzar(dt: number): { id: string; nueva: boolean; mezcla: string } | null {
    const { hace } = this;
    if (!hace || (hace.queda -= dt) > 0) return null;
    this.hace = null;
    this.sale = [hace.id, hace.k];
    const p = buscar(hace.mezcla.split('+')), nueva = !!p && !this.saber.conocidas.has(p.id);
    if (p) this.saber.conocidas.add(p.id); else this.saber.fallidas.add(hace.mezcla);
    return { id: hace.id, nueva, mezcla: hace.mezcla };
  }
  /** Todo lo que tiene adentro. Lo que estaba a medio hacer deja los frascos. */
  get contenido(): [string, number][] {
    const f = this.frascos + (this.hace?.k ?? 0);
    return [...this.cosas, this.sale].flatMap((c) => (c ? [c] : [])).concat(f ? [[LLENO, f]] : []);
  }
}
