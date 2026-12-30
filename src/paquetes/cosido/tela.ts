import { aMenosDe, crearAzar, hashTexto, Ruido } from '../../motor/azar';
import { CENTRO, type Forma, forma as deAhora } from '../../motor/mundo';
import { type Dominio, dominiosDe } from './dominios';

/**
 * Dónde cae cada costura, contado desde la orilla de la tela; el primero y el último son las dos orillas. En la de trece, los
 * paños de las puntas son más grandes y los del medio más angostos: así la casa no queda tan lejos de los demás.
 */
const CORTES = { cosido: [0, 320, 640, 960], tapiz: [0, 304, 544, 784, 1088] } as const;
/** Media costura: metros de aire a cada lado de la frontera. */
export const MEDIA = 2.6;
/** Radio de los rasgones, donde entran la mina, los templos y el Gran Faro, y del que rodea a la casa. */
const RASGON = 37, CASA = 33;
/** Lo más que se agranda un agujero por lo mellado de su orilla. */
const MELLA = 1.1;
/** A qué altura está el llano en todo el mundo. */
export const LLANO = 26;

export interface Punto { dominio: Dominio; /** Metros hasta la costura, el rasgón o la orilla más cercana. Negativo: ahí no hay suelo. */ borde: number }
export interface Agujero { x: number; z: number; r: number }

/** Dónde está cada dominio. Sale sólo de la semilla: se puede preguntar por cualquier punto, sin el mundo hecho. */
export class Tela {
  readonly rasgones: Agujero[] = [];
  readonly casa: Agujero = { x: CENTRO, z: CENTRO, r: CASA };
  readonly dominios: readonly Dominio[];
  /** Son trece dominios, y La Costura ocupa cuatro paños. */
  readonly trece: boolean;
  /** Dónde empieza la tela, y cuántos paños tiene de lado. */
  private readonly orilla: number;
  private readonly lado: number;
  private readonly cortes: readonly number[];
  private readonly s: number;
  private readonly grilla: Dominio[] = [];
  /** Las ondas de las fronteras, primero la ancha y después la fina, y lo mellado de los agujeros. */
  private readonly ondas: Record<1 | 5, readonly [Ruido, Ruido]>;
  private readonly mellas: Ruido;
  constructor(semilla: number, f: Forma = deAhora) {
    this.s = (semilla ^ hashTexto('tela')) | 0;
    this.trece = f === 'tapiz';
    const ondas = (k: number) => [new Ruido(this.s + k), new Ruido(this.s + k + 1)] as const;
    this.ondas = { 1: ondas(1), 5: ondas(5) };
    this.mellas = new Ruido(this.s + 9);
    this.dominios = dominiosDe(f);
    this.cortes = CORTES[this.trece ? 'tapiz' : 'cosido'];
    this.lado = this.cortes.length - 1;
    this.orilla = CENTRO - this.cortes[this.lado]! / 2;
    const LADO = this.lado, ORILLA = this.orilla;
    if (this.trece) this.grilla = Array.from({ length: LADO * LADO }, () => this.dominios[0]!);
    for (const d of this.dominios) { const [a, b] = this.lugar(d); this.grilla[a + LADO * b] = d; }
    const azar = crearAzar(this.s), corre = () => (azar() - 0.5) * 16;
    // Donde se juntan cuatro paños, y donde una costura llega a la orilla.
    for (let b = 0; b <= LADO; b++) for (let a = 0; a <= LADO; a++) {
      const enX = a % LADO !== 0, enZ = b % LADO !== 0;
      // En la de trece, el medio es todo de La Costura: ahí está la casa.
      if ((!enX && !enZ) || (this.trece && a === 2 && b === 2)) continue;
      const adentro = (k: number) => (k === 0 ? 22 : k === LADO ? -22 : 0);
      this.rasgones.push({ x: Math.round(ORILLA + this.cortes[a]! + adentro(a) + corre()), z: Math.round(ORILLA + this.cortes[b]! + adentro(b) + corre()), r: RASGON });
    }
  }
  /** Su lugar en la grilla de este mundo. */
  lugar(d: Dominio): readonly [col: number, fila: number] { return this.trece ? d.en : d.antes ?? d.en; }
  /** La frontera ondula: se corre el punto y se mira en una grilla derecha. `eje` es 1 de oeste a este y 5 de norte a sur. */
  private corre(x: number, z: number, eje: 1 | 5): number {
    const [ancha, fina] = this.ondas[eje];
    return (eje === 1 ? x : z) + ((ancha.en(x * 0.017, z * 0.017) - 0.5) * 46 + (fina.en(x * 0.08, z * 0.08) - 0.5) * 9) - this.orilla;
  }
  private corrido(x: number, z: number): [u: number, v: number] { return [this.corre(x, z, 1), this.corre(x, z, 5)]; }
  /** En qué paño cae. */
  private pano(q: number): number { const { cortes } = this, fin = this.lado - 1; let k = 0; while (k < fin && q >= cortes[k + 1]!) k++; return k; }
  en(x: number, z: number): Punto {
    const u = this.corre(x, z, 1), v = this.corre(x, z, 5), { cortes, lado, casa } = this, fin = cortes[lado]!, dominio = this.grilla[this.pano(u) + lado * this.pano(v)]!, entera = this.trece && dominio.id === 'costura';
    let borde = Math.min(u, v, fin - u, fin - v);
    // Por adentro de La Costura no pasa ninguna.
    for (let k = 1; k < lado; k++) if (!(entera && k === 2)) borde = Math.min(borde, Math.abs(u - cortes[k]!) - MEDIA, Math.abs(v - cortes[k]!) - MEDIA);
    // Sólo cuentan los agujeros que quedan más cerca que la orilla: `MELLA` es lo más que se agrandan.
    let mella = 0;
    const cuanta = () => mella || (mella = 0.92 + 0.16 * this.mellas.en(x * 0.12, z * 0.12));
    for (let k = 0, { rasgones } = this, n = rasgones.length; k < n; k++) { const h = rasgones[k]!, dx = x - h.x, dz = z - h.z, r = borde + h.r * MELLA; if (r > 0 && dx * dx + dz * dz < r * r * 1.000001) borde = Math.min(borde, Math.hypot(dx, dz) - h.r * cuanta()); }
    if (aMenosDe(x - casa.x, z - casa.z, borde + casa.r * MELLA)) borde = Math.min(borde, Math.hypot(x - casa.x, z - casa.z) - casa.r * cuanta());
    return { dominio, borde };
  }
  /** El medio de un dominio, sin contar las ondas. */
  medio(d: Dominio): [x: number, z: number] { const [a, b] = this.lugar(d), [w, h] = this.mide(d); return [Math.round(this.orilla + this.cortes[a]! + w / 2), Math.round(this.orilla + this.cortes[b]! + h / 2)]; }
  /** Cuánto mide de oeste a este y de norte a sur. */
  mide(d: Dominio): [ancho: number, largo: number] { const n = this.trece && d.id === 'costura' ? 2 : 1, [a, b] = this.lugar(d); return [this.cortes[a + n]! - this.cortes[a]!, this.cortes[b + n]! - this.cortes[b]!]; }
  /** Puntos sobre cada costura, cada tantos metros, con los dominios que une. `dx, dz` es la dirección que la cruza. */
  costuras(cada: number): { x: number; z: number; dx: number; dz: number }[] {
    const lista: { x: number; z: number; dx: number; dz: number }[] = [], { cortes, lado, orilla: ORILLA } = this;
    for (let k = 1; k < lado; k++) for (let t = cada / 2; t < cortes[lado]!; t += cada) for (const e of [0, 1] as const) {
      if (this.trece && k === 2 && t > cortes[1]! && t < cortes[3]!) continue;
      const largo = Math.round(ORILLA + t), cruza = (c: number) => this.corrido(e ? largo : c, e ? c : largo)[e] - cortes[k]!;
      let c = Math.round(ORILLA + cortes[k]!) - 32;
      while (cruza(c) < 0) c++;
      lista.push(e ? { x: largo, z: c, dx: 0, dz: 1 } : { x: c, z: largo, dx: 1, dz: 0 });
    }
    return lista;
  }
}
