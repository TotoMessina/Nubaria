import { LADOS } from '../../motor/canales';
import type { DefLiquido } from '../../motor/liquidos';
import type { Mundo } from '../../motor/mundo';
import type { Registro } from '../../motor/registro';
import type { Vec3 } from '../../motor/tipos';

export const POZO = 'liquidos:pozo', CANO = 'liquidos:cano', BOMBA = 'liquidos:bomba', MOLINO = 'liquidos:molino';
/** Bloques de tierra o piedra que un pozo necesita debajo. */
export const HONDO = 4;
/** Caños que puede tener una bomba. */
export const CANOS = 24;
/** Segundos de agua por cada bombeada a mano, y hasta cuántos se juntan. */
export const BOMBEO = 60, TOPE = 600;
/** Bloques libres que necesita un molino por encima. */
export const TORRE = 3;
const PASO = 0.5;

export type Guardado = { pos: Vec3; resta: number }[];
export interface Puesta { pos: Vec3; molino: boolean; /** Segundos que le quedan a la de mano. */ resta: number; anda: boolean }

/** La tierra de las islas guarda la lluvia: un pozo da agua en cualquier lado que tenga suelo hondo. */
export const conAgua = (m: Mundo, r: Registro, [x, y, z]: Readonly<Vec3>): boolean =>
  Array.from({ length: HONDO }, (_, k) => y - 1 - k).every((b) => m.cubo(x, b, z) && r.bloques[m.get(x, b, z)]?.pisada !== 'madera');

/** El último caño de una bomba, o ella misma si no tiene. */
export function pie(m: Mundo, r: Registro, [x, y, z]: Readonly<Vec3>): { pos: Vec3; canos: number } {
  const cano = r.num(CANO);
  let canos = 0;
  while (canos < CANOS && y - canos > 0 && m.get(x, y - canos - 1, z) === cano) canos++;
  return { pos: [x, y - canos, z], canos };
}
/** De dónde chupa: un pozo justo debajo, o agua quieta debajo, al lado o en la orilla. La de los canales no, para que el agua no salga de sí misma. */
export function toma(m: Mundo, r: Registro, desde: Readonly<Vec3>): DefLiquido | null {
  const [x, y, z] = pie(m, r, desde).pos;
  if (m.get(x, y - 1, z) === r.num(POZO)) return conAgua(m, r, [x, y - 1, z]) ? r.liquidos.find((l) => l.def.riega)?.def ?? null : null;
  for (const [a, b, c] of [[0, -1, 0], ...LADOS.flatMap(([a, c]) => [[a, 0, c], [a, -1, c]])] as Vec3[]) {
    const l = m.liquido(x + a, y + b, z + c);
    if (l?.clase === 'fuente' && l.def.riega) return l.def;
  }
  return null;
}
/** ¿Tiene lugar la torre, y giran las aspas? */
export const despejado = (m: Mundo, [x, y, z]: Readonly<Vec3>): boolean =>
  [1, 2, 3].every((k) => !m.solido(x, y + k, z)) && LADOS.every(([a, c]) => !m.solido(x + a, y + TORRE, z + c));
/** Lado por el que sale el agua: el del primer canal que tenga pegado, o -1. */
export const salida = (m: Mundo, [x, y, z]: Readonly<Vec3>): number => LADOS.findIndex(([a, c]) => m.canal(x + a, y, z + c));

/** Las bombas de un mundo. Las que andan quedan en `mundo.surtidores`, y de ahí toman los canales. */
export class Bombas {
  readonly puestas = new Map<number, Puesta>();
  private version = -1;
  private espera = 0;
  private pozos = new Map<number, boolean>();

  constructor(private m: Mundo, private r: Registro, private guardado: Guardado = []) { this.revisar(); }

  en(pos: Readonly<Vec3>): Puesta | undefined { if (this.m.versionSueltos !== this.version) this.leer(); return this.puestas.get(this.m.indice(...pos)); }
  /** Da agua por un rato más. Devuelve los segundos que quedan. */
  bombear(p: Puesta): number { p.resta = Math.min(TOPE, p.resta + BOMBEO); this.probar(p); return p.resta; }
  guardar(): Guardado { return [...this.puestas.values()].filter((p) => p.resta > 0).map((p) => ({ pos: p.pos, resta: Math.round(p.resta) })); }

  actualizar(dt: number): void {
    for (const p of this.puestas.values()) if (p.anda && !p.molino) p.resta = Math.max(0, p.resta - dt);
    if (this.m.versionSueltos === this.version && (this.espera -= dt) > 0) return;
    this.revisar();
  }
  private revisar(): void {
    this.espera = PASO;
    if (this.m.versionSueltos !== this.version) this.leer();
    for (const p of this.puestas.values()) this.probar(p);
    let cambia = false;
    for (const [i, habia] of this.pozos) { const hay = conAgua(this.m, this.r, this.m.posicion(i)); if (hay !== habia) { this.pozos.set(i, hay); cambia = true; } }
    // Se secó o se llenó alguno: hay que dibujarlo de nuevo.
    if (cambia) this.version = ++this.m.versionSueltos;
  }
  private leer(): void {
    const { m, r } = this, bomba = r.num(BOMBA), molino = r.num(MOLINO), pozo = r.num(POZO), pozos = new Map<number, boolean>();
    this.version = m.versionSueltos;
    for (const [i, p] of this.puestas) if (m.sueltos.get(i) !== (p.molino ? molino : bomba)) { this.puestas.delete(i); this.surtir(i, null); }
    for (const [i, num] of m.sueltos) {
      if (num === pozo) pozos.set(i, this.pozos.get(i) ?? conAgua(m, r, m.posicion(i)));
      if ((num !== bomba && num !== molino) || this.puestas.has(i)) continue;
      const pos = m.posicion(i), resta = num === bomba ? this.guardado.find((g) => g.pos.join() === pos.join())?.resta ?? 0 : 0;
      this.puestas.set(i, { pos, molino: num === molino, resta, anda: false });
    }
    this.pozos = pozos;
    this.guardado = [];
  }
  private probar(p: Puesta): void {
    const { m, r } = this, def = (p.molino ? despejado(m, p.pos) : p.resta > 0) ? toma(m, r, p.pos) : null;
    p.anda = !!def;
    this.surtir(m.indice(...p.pos), def);
  }
  private surtir(i: number, def: DefLiquido | null): void {
    const { surtidores, alterados } = this.m;
    if ((surtidores.get(i) ?? null) === def) return;
    if (def) surtidores.set(i, def); else surtidores.delete(i);
    alterados.add(i);
  }
}
