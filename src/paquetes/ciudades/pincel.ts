import { RUMBOS } from '../../motor/formas';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

/** Todo lo que cambia al construir una ciudad, con lo que había antes. */
export class Obra {
  readonly antes = new Map<number, number>();
  readonly hecho = new Map<number, number>();
  readonly lugares: Record<string, Vec3[]> = {};
  readonly camas: Vec3[] = [];
  constructor(readonly m: Mundo, private numero: (id: string) => number, /** Lo de otros: no se toca. */ private ajenas: ReadonlySet<number>) {}
  num(id: string): number { return id ? this.numero(id) : 0; }
  /** Cambia el terreno: no cuenta como algo que la gente repare. */
  terreno(x: number, y: number, z: number, b: number): void {
    if (!this.m.dentro(x, y, z)) return;
    const i = this.m.indice(x, y, z);
    if (this.m.celdas[i] === b || this.ajenas.has(i)) return;
    if (!this.antes.has(i)) this.antes.set(i, this.m.celdas[i]!);
    this.m.poner(x, y, z, b);
  }
  poner(x: number, y: number, z: number, b: number): void {
    if (!this.m.dentro(x, y, z)) return;
    this.terreno(x, y, z, b);
    if (this.m.get(x, y, z) === b) this.hecho.set(this.m.indice(x, y, z), b);
  }
  marcar(nombre: string, p: Vec3): void { (this.lugares[nombre] ??= []).push(p); }
}

/** Hacia dónde sube un techo o una escalera, visto desde adentro del plano. */
export const FRENTE = 0, DERECHA = 1, FONDO = 2, IZQUIERDA = 3;
type Lado = 0 | 1 | 2 | 3;

/**
 * Dibuja un plano girado. `u` va de costado, con 0 en el medio; `h` hacia arriba, con 0 en el piso;
 * y `v` hacia adentro, con 0 en la pared del frente y −1 en la vereda.
 */
export class Pincel {
  constructor(readonly o: Obra, readonly x: number, readonly y: number, readonly z: number, readonly giro: number) {}
  en(u: number, h: number, v: number): Vec3 {
    const [fx, fz] = RUMBOS[this.giro]!, [rx, rz] = RUMBOS[(this.giro + 1) % 4]!;
    return [this.x + rx * u - fx * v, this.y + h, this.z + rz * u - fz * v];
  }
  hay(u: number, h: number, v: number): number { return this.o.m.get(...this.en(u, h, v)); }
  poner(u: number, h: number, v: number, id: string): void { this.o.poner(...this.en(u, h, v), this.o.num(id)); }
  /** Un techo o una escalera, que sube hacia ese lado. */
  forma(u: number, h: number, v: number, id: string, sube: Lado): void { const k = (this.giro + sube) % 4; this.poner(u, h, v, k ? `${id}-${k}` : id); }
  caja(u0: number, u1: number, h0: number, h1: number, v0: number, v1: number, id: string): void {
    for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) for (let h = h0; h <= h1; h++) this.poner(u, h, v, id);
  }
  marcar(nombre: string, u: number, h: number, v: number): void { this.o.marcar(nombre, this.en(u, h, v)); }
  cama(u: number, h: number, v: number, id: string): void { this.poner(u, h, v, id); this.o.camas.push(this.en(u, h, v)); }
}
