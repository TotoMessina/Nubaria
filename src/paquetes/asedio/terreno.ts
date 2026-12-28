import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';
import { alcanzar, parable } from '../pueblo/caminos';
import type { Columna } from '../reino/castillo';

const RUMBOS = 72;
/** Radio del castillo donde no hay muralla, metros más allá de la muralla donde baja la hueste, y celdas que necesita. */
const SIN_MURO = 11, LEJOS = 12, HOLGURA = 60;
/** Lo más alto y lo más bajo que se trepa con una escalera. */
const ESCALA = [3, 11] as const;
export const HOJA = 'asedio:hoja';

/** Un lugar para apoyar una escalera: de `base`, por arriba de `cima`, hasta `adentro`. */
export interface Subida { base: Vec3; cima: Vec3; adentro: Vec3 }
/** Dónde golpea el ariete, y los bloques que va sacando, en orden. */
export interface Brecha { base: Vec3; mira: Vec3; bloques: Vec3[][] }

const plano = (a: Readonly<Vec3>, b: Readonly<Vec3>) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Por arriba de una baranda no se camina. */
export const baranda = (m: Mundo) => (x: number, y: number, z: number): boolean => m.cerca(x, y - 1, z);

/** De todo lo alto que hay cerca, el grupo que da la vuelta al trono por afuera. Las columnas a 3 bloques o menos son del mismo grupo: así un portón no lo corta. */
function cerco(muro: readonly Columna[], gajo: (c: Columna) => number, trono: Vec3): readonly Columna[] {
  const queda = new Map(muro.map((c) => [`${c.x},${c.z}`, c]));
  let mejor: Columna[] | null = null, lejos = 0;
  for (const primera of muro) {
    if (!queda.delete(`${primera.x},${primera.z}`)) continue;
    const l = [primera];
    for (let i = 0; i < l.length; i++) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const k = `${l[i]!.x + a},${l[i]!.z + b}`, c = queda.get(k); if (c) { queda.delete(k); l.push(c); } }
    if (new Set(l.map(gajo)).size < RUMBOS * 0.4) continue;
    const d = l.reduce((s, c) => s + Math.hypot(c.x - trono[0], c.z - trono[2]), 0) / l.length;
    if (d > lejos) { mejor = l; lejos = d; }
  }
  return mejor ?? muro;
}

/** El castillo visto por quien lo ataca. */
export class Terreno {
  private radios = new Array<number>(RUMBOS).fill(0);
  /** Dónde baja la hueste: celdas a cielo abierto, afuera. */
  zona: Vec3[] = [];
  /** Hacia dónde queda la zona desde el trono, en radianes. */
  lado = 0;
  /** Lo que rodea al trono: una casa de afuera no cuenta. */
  readonly muro: readonly Columna[];
  constructor(private m: Mundo, private r: Registro, readonly trono: Vec3, muro: readonly Columna[], private salon: ReadonlySet<number>, azar: () => number) {
    this.muro = muro = cerco(muro, (c) => ((this.gajo(c.x, c.z) % RUMBOS) + RUMBOS) % RUMBOS, trono);
    const pone = (i: number, d: number) => { const k = ((i % RUMBOS) + RUMBOS) % RUMBOS; this.radios[k] = Math.max(this.radios[k]!, d); };
    for (const c of muro) { const d = Math.hypot(c.x - trono[0], c.z - trono[2]), i = this.gajo(c.x, c.z); for (const k of [-1, 0, 1]) pone(i + k, d); }
    const desde = Math.floor(azar() * 16);
    for (let k = 0; k < 16 && !this.zona.length; k++) {
      const a = ((desde + k * 7) % 16) * (Math.PI / 8), d = (this.radios[Math.round((a / (Math.PI * 2)) * RUMBOS) % RUMBOS] || SIN_MURO) + LEJOS, p = this.suelo(Math.round(trono[0] + Math.cos(a) * d), Math.round(trono[2] + Math.sin(a) * d));
      if (!p || Math.abs(p[1] - trono[1]) > 12) continue;
      const l = alcanzar(m, p, 3500, undefined, (x, y, z) => m.cerca(x, y - 1, z) || !this.afuera(x, z, 0)).lugares;
      // Tiene que haber lugar para todos, y desde ahí poder llegar al pie de la muralla.
      if (l.length < HOLGURA || (muro.length && !l.some((q) => !this.afuera(q[0], q[2], 3)))) continue;
      this.zona = l.filter((q) => plano(q, p) < 9 && this.afuera(q[0], q[2], 5) && m.techo[m.columna(q[0], q[2])]! < q[1]);
      this.lado = a;
      if (this.zona.length < 20) this.zona = [];
    }
  }
  private gajo(x: number, z: number): number { return Math.round((Math.atan2(z - this.trono[2], x - this.trono[0]) / (Math.PI * 2)) * RUMBOS); }
  /** Más allá de la muralla, por lo menos a `margen` metros. */
  afuera(x: number, z: number, margen: number): boolean { return Math.hypot(x - this.trono[0], z - this.trono[2]) > (this.radios[((this.gajo(x, z) % RUMBOS) + RUMBOS) % RUMBOS]! || SIN_MURO) + margen; }
  private suelo(x: number, z: number): Vec3 | null { if (!this.m.dentro(x, 1, z)) return null; const y = this.m.techo[this.m.columna(x, z)]! + 1; return y > 1 && parable(this.m, x, y, z) ? [x, y, z] : null; }

  /** Si un golpe puede sacar ese bloque: piedra, madera y puentes, nunca algo que guarda cosas ni las paredes del salón. */
  rompible(x: number, y: number, z: number): boolean {
    const { m, r } = this;
    if (!m.dentro(x, y, z)) return false;
    const num = m.get(x, y, z), d = r.bloques[num], i = m.indice(x, y, z);
    if (!num || !d || !r.solidos[num] || !m.cambios.has(i)) return false;
    if (d.id !== HOJA && ((!r.cubos[num] && !r.formas[num]) || d.alUsar || d.luz || !Number.isFinite(d.dureza ?? 0))) return false;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) if (this.salon.has(m.indice(x + a, y + b, z + c))) return false;
    return true;
  }
  /** Las columnas que miran hacia la hueste, de la más cercana a la más lejana. */
  frente(): Columna[] {
    const c = this.centro;
    return this.muro.filter((q) => { const a = Math.atan2(q.z - this.trono[2], q.x - this.trono[0]) - this.lado; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1; }).sort((a, b) => Math.hypot(a.x - c[0], a.z - c[2]) - Math.hypot(b.x - c[0], b.z - c[2]));
  }
  get centro(): Vec3 { return this.zona[0] ?? this.trono; }
  private hacia(c: Columna): [number, number][] {
    const dx = c.x - this.trono[0], dz = c.z - this.trono[2], x: [number, number] = [Math.sign(dx), 0], z: [number, number] = [0, Math.sign(dz)];
    return (Math.abs(dx) > Math.abs(dz) ? [x, z] : [z, x]).filter(([a, b]) => a || b);
  }
  /** Para subir por una columna y bajar del otro lado. `dentro` dice desde qué celdas se llega al trono. */
  subida(c: Columna, dentro: (p: Vec3) => boolean): Subida | null {
    const { m } = this, cima: Vec3 = [c.x, c.cima + 1, c.z];
    if (m.solido(c.x, c.cima + 1, c.z) || m.solido(c.x, c.cima + 2, c.z) || m.cerca(c.x, c.cima, c.z)) return null;
    for (const [dx, dz] of this.hacia(c)) {
      const x = c.x + dx, z = c.z + dz;
      let base: Vec3 | null = null;
      for (let y = c.cima + 1; y > c.cima - ESCALA[1] && !m.solido(x, y, z); y--) if (parable(m, x, y, z)) { base = [x, y, z]; break; }
      if (!base || cima[1] - base[1] < ESCALA[0] || !this.afuera(x, z, -4)) continue;
      for (let k = 1; k <= 4; k++) {
        const a = c.x - dx * k, b = c.z - dz * k;
        for (let y = c.cima + 1; y > c.cima - ESCALA[1] && !m.solido(a, y, b); y--) if (parable(m, a, y, b) && dentro([a, y, b])) return { base, cima, adentro: [a, y, b] };
      }
    }
    return null;
  }
  /** Dónde pegarle a una columna desde afuera, a ras del piso. */
  brecha(c: Columna): Brecha | null {
    const { m } = this;
    for (const [dx, dz] of this.hacia(c)) {
      const x = c.x + dx, z = c.z + dz;
      let y = c.cima;
      while (y > c.cima - 14 && !parable(m, x, y, z)) y--;
      if (!parable(m, x, y, z)) continue;
      const bloques: Vec3[][] = [];
      for (let k = 0; k < 4; k++) {
        const capa: Vec3[] = [];
        for (const w of [0, 1]) for (const h of [0, 1]) { const p: Vec3 = [c.x - dx * k + (dz ? w : 0), y + h, c.z - dz * k + (dx ? w : 0)]; if (this.rompible(...p)) capa.push(p); }
        if (!capa.length) break;
        bloques.push(capa);
      }
      if (bloques.length) return { base: [x, y, z], mira: [c.x, y, c.z], bloques };
    }
    return null;
  }
}
