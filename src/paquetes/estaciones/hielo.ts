import { type Mundo, trozoEn } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Hasta dónde se mira si alguien construyó algo, y a qué distancia de un bote o de quien juega no hay hielo. */
export const LEJOS_DE_OBRAS = 3, LEJOS_DE_BOTES = 3;
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** El hielo de las lagunas. Sólo toca el agua quieta que ya venía en el mundo, y al derretirse deja todo como estaba. */
export class Hielo {
  readonly celdas = new Set<number>();
  private cola: number[][] = [];

  constructor(private m: Mundo, private agua: number, private hielo: number) {}

  /** Lo que estaba congelado al guardar. */
  recordar(celdas: Iterable<number>): void { for (const i of celdas) if (this.m.celdas[i] === this.hielo) this.celdas.add(i); }

  /** ¿Se puede congelar? A cielo abierto, sin corriente, y sin nada hecho por quien juega alrededor. */
  puede(i: number): boolean {
    const { m, agua, hielo } = this;
    if (m.celdas[i] !== agua || m.cambios.has(i)) return false;
    const [x, y, z] = m.posicion(i);
    // Donde es hondo no se congela.
    if (m.liquido(x, y - 1, z) && m.liquido(x, y - 2, z)) return false;
    if (m.get(x, y + 1, z) || m.techo[m.columna(x, z)]! >= y) return false;
    if (!LADOS.every(([a, c]) => { const n = m.get(x + a, y, z + c); return n === agua || n === hielo || m.solido(x + a, y, z + c); })) return false;
    const r = LEJOS_DE_OBRAS;
    for (let b = y - 1; b <= y + 2; b++) for (let c = z - r; c <= z + r; c++) for (let a = x - r; a <= x + r; a++) {
      if (!m.dentro(a, b, c)) continue;
      const k = m.indice(a, b, c), n = m.cambios.get(k);
      if ((n && n !== hielo) || m.canal(a, b, c)) return false;
    }
    return true;
  }
  /** Vuelve a buscar qué agua hay. Se congela de a un trozo de mapa por vez, así no se nota el trabajo. */
  buscar(): void {
    const por = new Map<number, number[]>();
    for (const [i, num] of this.m.liquidos) {
      if (num !== this.agua) continue;
      const [x, , z] = this.m.posicion(i), k = trozoEn(x, z), l = por.get(k);
      if (l) l.push(i); else por.set(k, [i]);
    }
    this.cola = [...por.values()];
  }
  /** Congela el próximo trozo, lejos de esos lugares. Devuelve cuántas celdas. */
  congelar(lejos: readonly Readonly<Vec3>[]): number {
    const l = this.cola.pop()?.filter((i) => !this.cerca(i, lejos) && this.puede(i)) ?? [];
    for (const i of l) { this.m.cambiar(...this.m.posicion(i), this.hielo); this.celdas.add(i); }
    return l.length;
  }
  /** Derrite un trozo entero. */
  derretir(): void {
    const [uno] = this.celdas;
    if (uno === undefined) return;
    this.cola = [];
    const de = (i: number) => { const [x, , z] = this.m.posicion(i); return trozoEn(x, z); }, k = de(uno);
    for (const i of [...this.celdas]) if (de(i) === k) this.soltar(i);
  }
  /** Un bote rompe el hielo que tiene alrededor. */
  abrir(botes: readonly Readonly<Vec3>[]): void { if (botes.length) for (const i of [...this.celdas]) if (this.cerca(i, botes)) this.soltar(i); }
  /** Se rompió ese hielo: abajo había agua. Devuelve false si no era de una laguna. */
  romper(pos: Readonly<Vec3>): boolean {
    const i = this.m.indice(...pos);
    if (!this.celdas.has(i)) return false;
    this.soltar(i, true);
    return true;
  }
  private soltar(i: number, roto = false): void {
    this.celdas.delete(i);
    // Si alguien puso otra cosa en su lugar, queda.
    if (!roto && this.m.celdas[i] !== this.hielo) return;
    this.m.cambiar(...this.m.posicion(i), this.agua);
    // Es el agua con la que se generó el mundo: no cuenta como un cambio.
    this.m.cambios.delete(i);
  }
  private cerca(i: number, lugares: readonly Readonly<Vec3>[]): boolean {
    const [x, y, z] = this.m.posicion(i);
    return lugares.some((p) => Math.abs(p[1] - y) < 3 && Math.hypot(p[0] - x - 0.5, p[2] - z - 0.5) < LEJOS_DE_BOTES);
  }
}
