import { regado } from '../../motor/liquidos';
import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';
import { ambiente } from './ambiente';
import type { DefPlanta } from './plantas';

export const SECA = 'jardin:labrada', MOJADA = 'jardin:labrada-mojada';
export const esLabrada = (id: string | undefined): boolean => id === SECA || id === MOJADA;
/** Segundos que aguanta seca y sin nada plantado antes de volver a ser tierra común. */
export const SE_PIERDE = 240;
/** Las primeras veces no dependen de la suerte: en qué labrada sale seguro cada planta. */
const SEGURAS: Record<number, string> = { 1: 'trigo', 4: 'papa' };

const VECINAS = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((z) => [x, z] as const)).filter(([x, z]) => x || z);

/** La tierra trabajada con la azada: se moja, se seca y se pierde. No dibuja. */
export class Labranza {
  readonly celdas = new Set<number>();
  private seca = new Map<number, number>();

  constructor(private m: Mundo, private r: Registro) {
    for (const [i, num] of m.cambios) if (esLabrada(r.bloques[num]?.id)) this.celdas.add(i);
  }
  /** Se puede labrar el suelo de arriba de cualquier isla, y la tierra suelta, si no tiene nada encima. */
  sePuede([x, y, z]: Vec3): boolean {
    const id = this.r.bloques[this.m.get(x, y, z)]?.id;
    return !!id && !this.m.get(x, y + 1, z) && this.r.tierras.some((b) => b.suelo.cima === id || (b.suelo.relleno === id && this.r.def(this.r.num(id)).pisada === 'blanda'));
  }
  labrar(pos: Vec3): void {
    this.celdas.add(this.m.indice(...pos));
    this.m.cambiar(...pos, this.r.num(this.moja(pos, 0) ? MOJADA : SECA));
  }
  private moja([x, y, z]: Vec3, lluvia: number): boolean {
    return regado(this.m, [x, y + 1, z]) || ambiente.riego([x, y + 1, z]) || (lluvia > 0.2 && this.m.techo[this.m.columna(x, z)]! <= y);
  }
  /** Vuelve a ser como el suelo que tiene alrededor. */
  perder(pos: Vec3): void {
    const [x, y, z] = pos, i = this.m.indice(...pos), cimas = new Set(this.r.tierras.map((b) => b.suelo.cima));
    let id = 'base:arcilla';
    for (const [dx, dz] of VECINAS) { const v = this.r.bloques[this.m.get(x + dx, y, z + dz)]?.id; if (v && cimas.has(v)) { id = v; break; } }
    this.celdas.delete(i);
    this.seca.delete(i);
    this.m.cambiar(...pos, this.r.num(id));
  }
  pasar(lluvia: number, dt: number): void {
    for (const i of [...this.celdas]) {
      const id = this.r.bloques[this.m.celdas[i]!]?.id;
      if (!esLabrada(id)) { this.celdas.delete(i); this.seca.delete(i); continue; }
      const pos = this.m.posicion(i), [x, y, z] = pos, encima = this.m.get(x, y + 1, z);
      if (this.m.cubo(x, y + 1, z)) { this.perder(pos); continue; }
      const moja = this.moja(pos, lluvia), debe = moja ? MOJADA : SECA;
      if (id !== debe) this.m.cambiar(...pos, this.r.num(debe));
      if (moja || encima) { this.seca.delete(i); continue; }
      const t = (this.seca.get(i) ?? 0) + dt;
      if (t >= SE_PIERDE) this.perder(pos); else this.seca.set(i, t);
    }
  }
}

/** Qué semillas aparecen al dar vuelta la tierra. `vez` cuenta las labradas de toda la partida, desde 1. */
export function desentierra(plantas: readonly DefPlanta[], bioma: string | undefined, vez: number, azar: () => number): DefPlanta | null {
  const segura = plantas.find((p) => p.id === SEGURAS[vez]);
  if (segura) return segura;
  for (const p of plantas) if (p.aparece && azar() < (p.aparece[bioma ?? ''] ?? p.aparece['*'] ?? 0)) return p;
  return null;
}
