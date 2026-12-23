import type { Juego } from '../../motor/juego';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';
import { personajes, type Meta, type Mision, type Personaje } from './personajes';

/** Lo que las misiones necesitan del juego. */
export type Entorno = Pick<Juego, 'registro' | 'inventario' | 'mundo' | 'datos'>;
export interface Avance { hechas: string[]; aceptada: string | null; /** Lo que se contó desde que se aceptó: jirones o hazañas. */ vencidos: number }

const ENCENDIDO = 'faros:encendido';

/** Sólo quedan los personajes y misiones cuyo contenido está instalado. */
export function disponibles(r: Registro): Personaje[] {
  const existen = (cosas: Record<string, number> = {}) => Object.keys(cosas).every((id) => r.existe(id));
  const posible = ({ meta, premio }: Mision) => existen(premio.cosas) && (
    meta.tipo === 'traer' ? existen(meta.pide) : meta.tipo === 'faros' ? r.existe(ENCENDIDO) : r.sistemas.some((s) => s.id === (meta.tipo === 'hazana' ? meta.sistema : 'jirones')));
  return personajes.filter((p) => r.biomas.some((b) => b.id === p.bioma) && r.existe(p.techo)).map((p) => ({ ...p, misiones: p.misiones.filter(posible) }));
}

/** Qué se pidió, cuánto falta y qué se cumplió. No sabe de diálogos ni de dibujo. */
export class Misiones {
  private avances = new Map<string, Avance>();
  readonly gente: Personaje[];

  constructor(registro: Registro, guardado: Record<string, Partial<Avance>> = {}) {
    this.gente = disponibles(registro);
    for (const p of this.gente) this.avances.set(p.id, { hechas: [], aceptada: null, vencidos: 0, ...guardado[p.id] });
  }
  datos(): Record<string, Avance> { return Object.fromEntries(this.avances); }
  hecha(id: string): boolean { return [...this.avances.values()].some((a) => a.hechas.includes(id)); }

  actual(p: Personaje): Mision | undefined { return p.misiones.find((m) => !this.avances.get(p.id)!.hechas.includes(m.id)); }
  aceptada(p: Personaje): boolean { const m = this.actual(p); return !!m && this.avances.get(p.id)!.aceptada === m.id; }
  aceptar(p: Personaje): void {
    const a = this.avances.get(p.id)!;
    a.aceptada = this.actual(p)?.id ?? null;
    a.vencidos = 0;
  }
  /** Suma a todas las misiones aceptadas que piden vencer jirones. */
  vencer(): void { this.contar((m) => m.tipo === 'vencer'); }
  /** Suma a las que esperan esa hazaña. */
  lograr(hazana: string): void { this.contar((m) => m.tipo === 'hazana' && m.hazana === hazana); }
  private contar(cual: (m: Meta) => boolean): void { for (const p of this.gente) if (this.aceptada(p) && cual(this.actual(p)!.meta)) this.avances.get(p.id)!.vencidos++; }

  /** Cada parte del pedido, con lo que hay y lo que hace falta. */
  progreso(e: Entorno, p: Personaje): { que: string; hay: number; pide: number }[] {
    const m = this.actual(p);
    if (!m) return [];
    switch (m.meta.tipo) {
      case 'traer': return Object.entries(m.meta.pide).map(([id, k]) => ({ que: e.registro.def(e.registro.num(id)).nombre.toLowerCase(), hay: Math.min(k, e.inventario.cuentaDe(id)), pide: k }));
      case 'vencer': return [{ que: 'murciélagos', hay: Math.min(m.meta.cuantos, this.avances.get(p.id)!.vencidos), pide: m.meta.cuantos }];
      case 'hazana': return [{ que: m.meta.que, hay: Math.min(m.meta.cuantos, this.avances.get(p.id)!.vencidos), pide: m.meta.cuantos }];
      case 'faros': {
        const on = ((e.datos.faros as Vec3[] | undefined) ?? []).filter((f) => e.mundo.get(...f) === e.registro.num(ENCENDIDO)).length;
        return [{ que: 'faros', hay: Math.min(m.meta.cuantos, on), pide: m.meta.cuantos }];
      }
    }
  }
  lista(e: Entorno, p: Personaje): boolean { return this.aceptada(p) && this.progreso(e, p).every((x) => x.hay >= x.pide); }

  /** Cobra lo pedido, da los objetos y devuelve la misión cumplida; null si todavía no se puede. */
  entregar(e: Entorno, p: Personaje): Mision | null {
    if (!this.lista(e, p)) return null;
    const m = this.actual(p)!, a = this.avances.get(p.id)!;
    if (m.meta.tipo === 'traer') for (const [id, k] of Object.entries(m.meta.pide)) e.inventario.gastar(e.registro.num(id), k);
    for (const [id, k] of Object.entries(m.premio.cosas ?? {})) e.inventario.sumar(e.registro.num(id), k);
    a.hechas.push(m.id);
    a.aceptada = null;
    return m;
  }
}
