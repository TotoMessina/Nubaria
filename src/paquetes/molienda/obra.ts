import { LADOS } from '../../motor/canales';
import type { Mundo } from '../../motor/mundo';
import type { Vec3 } from '../../motor/tipos';

export type Cosas = Record<string, number>;
export type Oficio = 'lavadora' | 'molino';
export interface Faena { pide: Cosas; da: Cosas; /** Segundos. */ tarda: number }
/** Para sumar una alcanza con un renglón. Las que nombran algo que no está se ignoran. */
export const FAENAS: Record<Oficio, readonly Faena[]> = {
  lavadora: [
    { pide: { 'maquinas:hierro': 1 }, da: { 'molienda:hierro-lavado': 2 }, tarda: 6 },
    { pide: { 'maquinas:cobre': 1 }, da: { 'molienda:cobre-lavado': 2 }, tarda: 6 },
    { pide: { 'prisma:arena': 4 }, da: { 'prisma:cristal': 1 }, tarda: 8 },
  ],
  molino: [{ pide: { 'jardin:trigo': 1 }, da: { 'molienda:harina': 2 }, tarda: 4 }],
};
/** Cosas de cada una que entran para trabajar, y hechas antes de que se trabe. */
export const BOCA = 64, TRABA = 64;
export interface Guardado { pos: Vec3; entra: Cosas; sale: Cosas; avance: number }

export const total = (c: Cosas): number => Object.values(c).reduce((s, k) => s + k, 0);
export const sumar = (c: Cosas, id: string, k: number): void => { const n = (c[id] ?? 0) + k; if (n > 0) c[id] = n; else delete c[id]; };
export const faenasDe = (oficio: Oficio, existe: (id: string) => boolean): Faena[] => FAENAS[oficio].filter((f) => [...Object.keys(f.pide), ...Object.keys(f.da)].every(existe));

/** El agua que mueve la rueda: de qué lado está, si va un bloque más abajo y hacia dónde corre. */
export interface Corre { lado: number; hondo: boolean; hacia: Vec3 }
/** Sirve un canal con agua, o agua que corre o cae, a la misma altura o a ras del suelo. La quieta no empuja. */
export function corriente(m: Mundo, [x, y, z]: Readonly<Vec3>): Corre | null {
  for (const hondo of [false, true]) for (const [lado, [a, c]] of LADOS.entries()) {
    const p: Vec3 = [x + a, y - (hondo ? 1 : 0), z + c];
    if (!m.dentro(...p) || (hondo && m.solido(x + a, y, z + c))) continue;
    const hacia = m.cauces.get(m.indice(...p))?.corre;
    if (hacia?.some((v) => v)) return { lado, hondo, hacia };
    const l = m.liquido(...p);
    if (l?.def.riega && l.clase !== 'fuente') return { lado, hondo, hacia: [c, 0, a] };
  }
  return null;
}

/** Una máquina movida por agua. No sabe nada de dibujo ni de bloques. */
export class Obra {
  entra: Cosas = {};
  sale: Cosas = {};
  /** De 0 a 1. */
  avance = 0;
  /** Trabajó en este cuadro. */
  anda = false;

  constructor(readonly pos: Vec3, readonly oficio: Oficio, readonly faenas: readonly Faena[], g?: Guardado) { if (g) { this.entra = { ...g.entra }; this.sale = { ...g.sale }; this.avance = g.avance; } }

  /** Cuántas de esas entran. */
  caben(id: string): number { return this.faenas.some((f) => f.pide[id]) ? Math.max(0, BOCA - (this.entra[id] ?? 0)) : 0; }
  meter(id: string, k: number): number { const n = Math.max(0, Math.min(k, this.caben(id))); if (n) sumar(this.entra, id, n); return n; }
  get trabada(): boolean { return total(this.sale) >= TRABA; }
  get puede(): Faena | undefined { return this.faenas.find((f) => Object.entries(f.pide).every(([id, k]) => (this.entra[id] ?? 0) >= k)); }
  get guardado(): Guardado | null { return total(this.entra) + total(this.sale) ? { pos: this.pos, entra: { ...this.entra }, sale: { ...this.sale }, avance: this.avance } : null; }

  /** Devuelve true cuando termina algo. */
  actualizar(dt: number, conAgua: boolean): boolean {
    const f = this.puede;
    if (!f) this.avance = 0;
    this.anda = !!f && conAgua && !this.trabada;
    if (!this.anda || (this.avance += dt / f!.tarda) < 1) return false;
    this.avance = 0;
    for (const [id, k] of Object.entries(f!.pide)) sumar(this.entra, id, -k);
    for (const [id, k] of Object.entries(f!.da)) sumar(this.sale, id, k);
    return true;
  }
}
