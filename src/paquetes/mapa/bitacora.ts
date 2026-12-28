import { ANCHO, DESDE } from '../../motor/mundo';
import type { Color, Lugar, Vec3 } from '../../motor/tipos';

/** Bloques por lado de cada cuadrito que se descubre, cuadritos por lado, y metros que se descubren alrededor. */
export const CELDA = 4, ALCANCE = 28;
export const MAX_MARCAS = 40, LARGO_NOMBRE = 24;
export const COLORES: readonly Color[] = ['#ff7d61', '#ffc65c', '#8fd06a', '#6fc3ff', '#d59bff'];

/** Los dibujos que puede llevar una marca, con su nombre. */
export const DIBUJOS: Readonly<Record<string, string>> = { marca: 'Marca', maravilla: 'Estrella', casa: 'Casa', cofre: 'Cofre', cueva: 'Cueva', pueblo: 'Bandera', corral: 'Corral', barco: 'Barco', mision: 'Atención' };

export interface Marca { id: number; nombre: string; x: number; z: number; color: Color; dibujo?: string }
export interface Guardado { desde: number; lado: number; explorado: string; vistos: string[]; fichas: string[]; marcas: Marca[]; meta: string | null; /** Lugares menores que se eligió ver en el mapa principal. */ fijados?: string[] }

/** Lo que quien juega ya conoce: por dónde anduvo, qué encontró y qué anotó. No sabe nada de dibujo. */
export class Bitacora {
  /** Cuadritos por lado, según el mundo en el que se está. */
  readonly lado = ANCHO / CELDA;
  readonly explorado = new Uint8Array(this.lado * this.lado);
  /** Lugares y páginas del cuaderno ya descubiertos. */
  readonly vistos: Set<string>;
  readonly fichas: Set<string>;
  readonly fijados: Set<string>;
  marcas: Marca[];
  /** Id del lugar que señala la brújula. */
  meta: string | null;

  constructor(g?: Partial<Guardado>) {
    this.vistos = new Set(g?.vistos);
    this.fichas = new Set(g?.fichas);
    this.fijados = new Set(g?.fijados);
    this.marcas = (g?.marcas ?? []).map((m) => ({ ...m }));
    this.meta = g?.meta ?? null;
    if (!g?.explorado || !g.lado) return;
    // Si el mundo cambió de tamaño, cada cuadrito vuelve a su lugar.
    const bits = Uint8Array.from(atob(g.explorado), (c) => c.charCodeAt(0)), corre = ((g.desde ?? DESDE) - DESDE) / CELDA;
    for (let i = 0; i < g.lado * g.lado; i++) {
      if (!((bits[i >> 3] ?? 0) & (1 << (i & 7)))) continue;
      const a = (i % g.lado) + corre, b = Math.floor(i / g.lado) + corre;
      if (a >= 0 && b >= 0 && a < this.lado && b < this.lado) this.explorado[a + this.lado * b] = 1;
    }
  }
  guardar(): Guardado {
    const bits = new Uint8Array(Math.ceil(this.explorado.length / 8));
    this.explorado.forEach((v, i) => { if (v) bits[i >> 3]! |= 1 << (i & 7); });
    return { desde: DESDE, lado: this.lado, explorado: btoa(String.fromCharCode(...bits)), vistos: [...this.vistos], fichas: [...this.fichas], marcas: this.marcas.map((m) => ({ ...m })), meta: this.meta, fijados: [...this.fijados] };
  }

  /** Descubre lo que hay alrededor de un punto. */
  explorar(x: number, z: number, alcance = ALCANCE): void {
    const c = (v: number) => (v - DESDE) / CELDA - 0.5, r = alcance / CELDA, cx = c(x), cz = c(z);
    for (let b = Math.max(0, Math.ceil(cz - r)); b <= Math.min(this.lado - 1, cz + r); b++)
      for (let a = Math.max(0, Math.ceil(cx - r)); a <= Math.min(this.lado - 1, cx + r); a++)
        if ((a - cx) ** 2 + (b - cz) ** 2 <= r * r) this.explorado[a + this.lado * b] = 1;
  }
  conoce(x: number, z: number): boolean {
    const a = Math.floor((x - DESDE) / CELDA), b = Math.floor((z - DESDE) / CELDA);
    return a >= 0 && b >= 0 && a < this.lado && b < this.lado && this.explorado[a + this.lado * b] === 1;
  }

  /** Anota los lugares que hay que ver de cerca. */
  acercarse(lugares: readonly Lugar[], [x, y, z]: Readonly<Vec3>): void {
    for (const l of lugares) if (l.cerca && Math.hypot(l.pos[0] - x, l.pos[1] - y, l.pos[2] - z) < l.cerca) this.vistos.add(l.id);
  }
  /** Los que ya se pueden mostrar en el mapa. */
  conocidos(lugares: readonly Lugar[]): Lugar[] {
    return lugares.filter((l) => l.propio || (l.cerca ? this.vistos.has(l.id) : this.conoce(l.pos[0], l.pos[2])));
  }

  marcar(x: number, z: number): Marca | null {
    if (this.marcas.length >= MAX_MARCAS) return null;
    const id = this.marcas.reduce((n, m) => Math.max(n, m.id), 0) + 1, m: Marca = { id, nombre: `Marca ${id}`, x: Math.round(x), z: Math.round(z), color: COLORES[(id - 1) % COLORES.length]! };
    this.marcas.push(m);
    return m;
  }
  borrar(m: Marca): void {
    this.marcas = this.marcas.filter((o) => o !== m);
    if (this.meta === idMarca(m)) this.meta = null;
  }
}
export const idMarca = (m: Marca): string => `marca:${m.id}`;
export const lugarDe = (m: Marca): Lugar => ({ id: idMarca(m), nombre: m.nombre || 'Marca sin nombre', pos: [m.x, 0, m.z], signo: m.dibujo ?? 'marca', color: m.color, propio: true, importante: true });

const vuelta = Math.PI * 2;
/** Hacia dónde queda algo, con 0 al norte (−z) y creciendo hacia el este, igual que la vista. */
export const rumboA = (de: readonly number[], a: readonly number[]): number => Math.atan2(a[0]! - de[0]!, de[2]! - a[2]!);
/** Cuánto hay que girar para mirar hacia ese rumbo: de −π (izquierda) a π (derecha). */
export const desvio = (rumbo: number, yaw: number): number => ((((rumbo - yaw + Math.PI) % vuelta) + vuelta) % vuelta) - Math.PI;
export const metros = (de: readonly number[], a: readonly number[]): number => Math.round(Math.hypot(a[0]! - de[0]!, a[2]! - de[2]!));
const PUNTOS = ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'] as const;
export const punto = (rumbo: number): string => PUNTOS[((Math.round((rumbo / vuelta) * 8) % 8) + 8) % 8]!;
