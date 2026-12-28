import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Golpeable, Vec3 } from '../../motor/tipos';
import { FAENAS } from '../maquinas/faenas';

/* ---- Hongos ---- */
/** Los cofres que todavía no se abrieron: al abrirlos se vuelven otro bloque. */
const COFRES = ['cofres:cofre', 'cofres:antiguo', 'cuevas:cofre', 'estructuras:cofre', 'estructuras:cofre-bueno', 'estructuras:cofre-tesoro', 'mar:cofre'] as const;
export interface Oido { cofres: Vec3[]; vivos: Golpeable[] }
/** Los cofres cerrados y las criaturas a menos de `lejos`, aunque haya paredes en el medio. */
export function oir(m: Mundo, r: Registro, de: Readonly<Vec3>, vivos: Iterable<Golpeable>, lejos: number): Oido {
  const nums = new Set<number>(COFRES.filter((id) => r.existe(id)).map((id) => r.num(id))), a = (p: Readonly<Vec3>) => Math.hypot(p[0] - de[0], p[1] - de[1], p[2] - de[2]);
  const cofres: Vec3[] = [];
  for (const [i, num] of m.sueltos) {
    if (!nums.has(num)) continue;
    const [x, y, z] = m.posicion(i), c: Vec3 = [x + 0.5, y + 0.4, z + 0.5];
    if (a(c) <= lejos) cofres.push(c);
  }
  return { cofres, vivos: [...vivos].filter((g) => !g.cosa && g.radio > 0 && a(g.centro()) <= lejos) };
}

/* ---- Prisma ---- */
/** Hasta dónde se llega de un salto: derecho, sin atravesar nada, subiendo como mucho un escalón. null si no hay lugar ni para un metro. */
export function paso(desde: Readonly<Vec3>, mirada: Readonly<Vec3>, lejos: number, cabe: (p: Vec3) => boolean): Vec3 | null {
  const TRECHO = 0.25;
  let p: Vec3 = [...desde];
  for (let l = TRECHO; l <= lejos; l += TRECHO) {
    const x = p[0] + mirada[0] * TRECHO, y = p[1] + mirada[1] * TRECHO, z = p[2] + mirada[2] * TRECHO;
    // Mirando para abajo se sigue por el piso.
    const q = [y, p[1], p[1] + 1.01].map((b): Vec3 => [x, b, z]).find((c, i) => cabe(c) && (i < 2 || cabe([p[0], c[1], p[2]])));
    if (!q) break;
    p = q;
  }
  return Math.hypot(p[0] - desde[0], p[1] - desde[1], p[2] - desde[2]) >= 1 ? p : null;
}
/** Una luz que recibe los golpes en lugar de quien juega, hasta que se gasta o se apaga. */
export class Escudo {
  /** Medios corazones que todavía aguanta. */
  resta = 0;
  private queda = 0;
  poner(aguanta: number, dura: number): void { this.resta = Math.max(this.resta, aguanta); this.queda = dura; }
  quitar(): void { this.resta = this.queda = 0; }
  /** Devuelve el daño que pasa. */
  recibir(dano: number): number { const para = Math.min(this.resta, dano); this.resta -= para; return dano - para; }
  /** Devuelve true cuando se apaga solo. */
  pasar(dt: number): boolean {
    if (!this.resta || (this.queda -= dt) > 0) return false;
    this.quitar();
    return true;
  }
}

/* ---- Volcanes ---- */
/** Lo que el horno vuelve lingote de a uno: el mineral, y en qué se convierte. */
export function metales(r: Registro): Map<number, number> {
  const l = new Map<number, number>();
  for (const { pide, da } of FAENAS.horno ?? []) {
    const [de, ...mas] = Object.entries(pide), [a] = Object.entries(da);
    if (de && a && !mas.length && de[1] === 1 && a[1] === 1 && a[0].includes(':lingote-') && r.existe(de[0]) && r.existe(a[0])) l.set(r.num(de[0]), r.num(a[0]));
  }
  return l;
}
/** Los monstruos que alcanza una explosión. Los animales y los vecinos no cuentan. */
export const alcanza = (centro: Readonly<Vec3>, vivos: Iterable<Golpeable>, radio: number, tapa: (hasta: Vec3) => boolean): Golpeable[] =>
  [...vivos].filter((g) => { const c = g.centro(); return !!g.hostil && g.radio > 0 && Math.hypot(...c.map((v, i) => v - centro[i]!)) - g.radio <= radio && !tapa(c); });
