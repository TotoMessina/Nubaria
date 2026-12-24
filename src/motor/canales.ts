import type { DefLiquido } from './liquidos';
import { trozoEn, type Mundo } from './mundo';
import type { Vec3 } from './tipos';

/** Un bloque por el que corre agua sin perder alto. Con `compuerta` va derecho; cerrada (`abre: false`) no deja pasar. */
export interface DefCanal { abre: boolean; compuerta?: boolean }
/** El agua que hay adentro de un canal. No es un bloque: sale de dónde está conectado, y por eso no se guarda. */
export interface Cauce { def: DefLiquido; /** Lados abiertos, un bit por cada uno de `LADOS`. */ lados: number; /** De esos, por cuáles se vuelca afuera. */ vierte: number; /** Hacia dónde corre. */ corre: Vec3 }

/** Van de a pares: el contrario de `k` es `k ^ 1`. */
export const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Alto del agua adentro del canal. */
export const ALTO_CAUCE = 0.76;
/** Bloques a los que llega el agua desde donde entra, y segundos que tarda en avanzar cada uno. */
export const LARGO = 96;
const PASO = 0.09;

/** Agua que llena un canal desde el costado: la quieta, la que cae o la de un surtidor. La que corre por el piso no, porque puede haber salido de él mismo. */
const entra = (m: Mundo, x: number, y: number, z: number): DefLiquido | undefined => { const l = m.liquido(x, y, z); if (!l) return m.surtidores.size && m.dentro(x, y, z) ? m.surtidores.get(m.indice(x, y, z)) : undefined; return l.def.riega && l.clase !== 'corre' ? l.def : undefined; };

/** Hacia qué lado va una compuerta: 0 sobre x, 1 sobre z. Sigue la línea de lo que tiene a los costados. */
export function ejeDe(m: Mundo, x: number, y: number, z: number): 0 | 1 {
  const n = (k: number) => { const [a, c] = LADOS[k]!; return m.canal(x + a, y, z + c) || entra(m, x + a, y, z + c) ? 1 : 0; };
  return n(0) + n(1) > n(2) + n(3) ? 0 : 1;
}
/** A qué se une un canal. Si tiene una sola unión es una punta, y se vuelca por el lado de enfrente si nada lo tapa. */
export function ladosDe(m: Mundo, x: number, y: number, z: number): { lados: number; vierte: number } {
  const yo = m.canal(x, y, z)!, eje = yo.compuerta ? ejeDe(m, x, y, z) : -1;
  let lados = 0, n = 0, unico = 0;
  LADOS.forEach(([a, c], k) => {
    if (eje >= 0 && k >> 1 !== eje) return;
    const otro = m.canal(x + a, y, z + c);
    if (otro ? otro.compuerta && ejeDe(m, x + a, y, z + c) !== k >> 1 : !entra(m, x + a, y, z + c)) return;
    lados |= 1 << k; n++; unico = k;
  });
  // Si le cae agua encima, esa punta es el comienzo.
  if (n !== 1 || entra(m, x, y + 1, z)) return { lados, vierte: 0 };
  const k = unico ^ 1, [a, c] = LADOS[k]!, vierte = m.dentro(x + a, y, z + c) && (!m.get(x + a, y, z + c) || m.liquido(x + a, y, z + c)) ? 1 << k : 0;
  return { lados: lados | vierte, vierte };
}

/** Lleva el agua por los canales de un mundo. Va antes que `Corriente`, que es la que hace correr lo que se vuelca. */
export class Canales {
  private celdas = new Set<number>();
  private formas = new Map<number, number>();
  /** Bloques desde la entrada de agua hasta cada canal al que tiene que llegar. */
  private lejos = new Map<number, { d: number; def: DefLiquido }>();
  private sucio = true;
  private falta = false;
  private espera = 0;

  constructor(private m: Mundo) {
    m.cauces.clear();
    for (const i of m.sueltos.keys()) if (m.canal(...m.posicion(i))) this.celdas.add(i);
  }
  actualizar(dt: number): void {
    const { m } = this;
    for (const i of m.alterados) {
      const [x, y, z] = m.posicion(i);
      if (m.canal(x, y, z)) { this.celdas.add(i); this.sucio = true; } else if (this.celdas.delete(i) || this.toca(x, y, z)) this.sucio = true;
    }
    if (this.sucio) { this.sucio = false; this.medir(); }
    if (!this.falta || (this.espera -= dt) > 0) return;
    this.espera = PASO;
    this.avanzar();
  }
  /** Llena todo de una vez, para abrir una partida. */
  asentar(): void { this.sucio = false; this.medir(); while (this.falta) this.avanzar(); }

  private toca(x: number, y: number, z: number): boolean {
    return this.celdas.size > 0 && (m => LADOS.some(([a, c]) => m.dentro(x + a, y, z + c) && this.celdas.has(m.indice(x + a, y, z + c))) || (y > 0 && this.celdas.has(m.indice(x, y - 1, z))))(this.m);
  }
  /** Las celdas a las que se pasa desde una. */
  private *siguientes(i: number): Generator<[celda: number, lado: number]> {
    const { m } = this, [x, y, z] = m.posicion(i), f = this.formas.get(i)!;
    for (let k = 0; k < 4; k++) {
      if (!(f & (1 << k))) continue;
      const [a, c] = LADOS[k]!;
      if (m.canal(x + a, y, z + c)?.abre) yield [m.indice(x + a, y, z + c), k];
    }
  }
  private medir(): void {
    const { m } = this, cola: number[] = [];
    let cambia = false;
    for (const i of this.formas.keys()) if (!this.celdas.has(i)) this.formas.delete(i);
    for (const i of this.celdas) {
      const { lados, vierte } = ladosDe(m, ...m.posicion(i)), f = lados | (vierte << 4);
      if (this.formas.get(i) !== f) { this.formas.set(i, f); cambia = true; }
    }
    // Cambió a qué se une alguno: hay que dibujarlo de nuevo.
    if (cambia) m.versionSueltos++;
    this.lejos.clear();
    for (const i of this.celdas) {
      const [x, y, z] = m.posicion(i), f = this.formas.get(i)!;
      if (!m.canal(x, y, z)!.abre) continue;
      const arriba = m.liquido(x, y + 1, z)?.def;
      const def = arriba?.riega ? arriba : LADOS.map(([a, c], k) => (f & (1 << k) && !(f & (16 << k)) ? entra(m, x + a, y, z + c) : undefined)).find((v) => v);
      if (def) { this.lejos.set(i, { d: 0, def }); cola.push(i); }
    }
    for (const i of cola) {
      const { d, def } = this.lejos.get(i)!;
      if (d < LARGO) for (const [q] of this.siguientes(i)) if (!this.lejos.has(q)) { this.lejos.set(q, { d: d + 1, def }); cola.push(q); }
    }
    for (const i of [...m.cauces.keys()]) if (!this.lejos.has(i)) { m.cauces.delete(i); this.marcar(i); } else this.llenar(i);
    this.falta = m.cauces.size < this.lejos.size;
  }
  /** El agua avanza un bloque por cada camino. */
  private avanzar(): void {
    const { m } = this, nuevas = [...this.lejos].filter(([i, { d }]) => !m.cauces.has(i) && (!d || [...this.siguientes(i)].some(([q]) => m.cauces.has(q) && this.lejos.get(q)!.d < d)));
    for (const [i] of nuevas) this.llenar(i);
    this.falta = nuevas.length > 0 && m.cauces.size < this.lejos.size;
  }
  private llenar(i: number): void {
    const { m } = this, { d, def } = this.lejos.get(i)!, f = this.formas.get(i)!, lados = f & 15, vierte = f >> 4;
    let vx = 0, vz = 0;
    for (let k = 0; k < 4; k++) if (vierte & (1 << k)) { vx += LADOS[k]![0]; vz += LADOS[k]![1]; }
    for (const [q, k] of this.siguientes(i)) { const o = this.lejos.get(q), s = o ? Math.sign(o.d - d) : 0; vx += LADOS[k]![0] * s; vz += LADOS[k]![1] * s; }
    const largo = Math.hypot(vx, vz) || 1, corre: Vec3 = [vx / largo, 0, vz / largo], antes = m.cauces.get(i);
    if (antes && antes.def === def && antes.lados === lados && antes.vierte === vierte && antes.corre.every((v, e) => v === corre[e])) return;
    m.cauces.set(i, { def, lados, vierte, corre });
    this.marcar(i);
  }
  private marcar(i: number): void { const [x, , z] = this.m.posicion(i); this.m.alterados.add(i); this.m.liquidosSucios.add(trozoEn(x, z)); }
}
