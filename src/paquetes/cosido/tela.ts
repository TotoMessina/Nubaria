import { crearAzar, hashTexto, ruido } from '../../motor/azar';
import { CENTRO, ZONA_COSIDA } from '../../motor/mundo';
import { DOMINIOS, LADO, type Dominio } from './dominios';

/** Metros libres entre la tela y el fin del mundo, y lo que mide cada dominio. */
const MARGEN = 32, ORILLA = ZONA_COSIDA.desde + MARGEN;
export const PAÑO = (ZONA_COSIDA.hasta - ZONA_COSIDA.desde - 2 * MARGEN) / LADO;
/** Media costura: metros de aire a cada lado de la frontera. */
export const MEDIA = 2.6;
/** Radio de los rasgones, donde entran la mina, los templos y el Gran Faro, y del que rodea a la casa. */
const RASGON = 37, CASA = 33;
/** A qué altura está el llano en todo el mundo. */
export const LLANO = 26;

export interface Punto { dominio: Dominio; /** Metros hasta la costura, el rasgón o la orilla más cercana. Negativo: ahí no hay suelo. */ borde: number }
export interface Agujero { x: number; z: number; r: number }

/** Dónde está cada dominio. Sale sólo de la semilla: se puede preguntar por cualquier punto, sin el mundo hecho. */
export class Tela {
  readonly rasgones: Agujero[] = [];
  readonly casa: Agujero = { x: CENTRO, z: CENTRO, r: CASA };
  private readonly s: number;
  private readonly grilla: Dominio[] = [];
  constructor(semilla: number) {
    this.s = (semilla ^ hashTexto('tela')) | 0;
    for (const d of DOMINIOS) this.grilla[d.en[0] + LADO * d.en[1]] = d;
    const azar = crearAzar(this.s), corre = () => (azar() - 0.5) * 16;
    // Donde se juntan cuatro paños, y donde una costura llega a la orilla.
    for (let b = 0; b <= LADO; b++) for (let a = 0; a <= LADO; a++) {
      const enX = a % LADO !== 0, enZ = b % LADO !== 0;
      if (!enX && !enZ) continue;
      const adentro = (k: number) => (k === 0 ? 22 : k === LADO ? -22 : 0);
      this.rasgones.push({ x: Math.round(ORILLA + a * PAÑO + adentro(a) + corre()), z: Math.round(ORILLA + b * PAÑO + adentro(b) + corre()), r: RASGON });
    }
  }
  /** La frontera ondula: se corre el punto y se mira en una grilla derecha. */
  private corrido(x: number, z: number): [u: number, v: number] {
    const { s } = this, o = (k: number) => (ruido(x * 0.017, z * 0.017, s + k) - 0.5) * 46 + (ruido(x * 0.08, z * 0.08, s + k + 1) - 0.5) * 9;
    return [x + o(1) - ORILLA, z + o(5) - ORILLA];
  }
  en(x: number, z: number): Punto {
    const [u, v] = this.corrido(x, z), en = (k: number) => Math.max(0, Math.min(LADO - 1, Math.floor(k / PAÑO)));
    let borde = Math.min(u, v, LADO * PAÑO - u, LADO * PAÑO - v);
    for (let k = 1; k < LADO; k++) borde = Math.min(borde, Math.abs(u - k * PAÑO) - MEDIA, Math.abs(v - k * PAÑO) - MEDIA);
    const mella = 0.92 + 0.16 * ruido(x * 0.12, z * 0.12, this.s + 9);
    for (const h of this.rasgones) borde = Math.min(borde, Math.hypot(x - h.x, z - h.z) - h.r * mella);
    return { dominio: this.grilla[en(u) + LADO * en(v)]!, borde: Math.min(borde, Math.hypot(x - this.casa.x, z - this.casa.z) - this.casa.r * mella) };
  }
  /** El medio de un dominio, sin contar las ondas. */
  medio({ en: [a, b] }: Dominio): [x: number, z: number] { return [Math.round(ORILLA + (a + 0.5) * PAÑO), Math.round(ORILLA + (b + 0.5) * PAÑO)]; }
  /** Puntos sobre cada costura, cada tantos metros, con los dominios que une. `dx, dz` es la dirección que la cruza. */
  costuras(cada: number): { x: number; z: number; dx: number; dz: number }[] {
    const lista: { x: number; z: number; dx: number; dz: number }[] = [];
    for (let k = 1; k < LADO; k++) for (let t = cada / 2; t < LADO * PAÑO; t += cada) for (const e of [0, 1] as const) {
      const largo = Math.round(ORILLA + t), cruza = (c: number) => this.corrido(e ? largo : c, e ? c : largo)[e] - k * PAÑO;
      let c = Math.round(ORILLA + k * PAÑO) - 32;
      while (cruza(c) < 0) c++;
      lista.push(e ? { x: largo, z: c, dx: 0, dz: 1 } : { x: c, z: largo, dx: 1, dz: 0 });
    }
    return lista;
  }
}
